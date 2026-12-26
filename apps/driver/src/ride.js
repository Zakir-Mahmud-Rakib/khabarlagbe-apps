import { ensureLocationNotice } from './locationNotice';
import { startBgLocation, stopBgLocation } from './bgLocation';
import { create } from 'zustand';
import * as Location from 'expo-location';
import { api } from './api';
import { getSocket } from './socket';

// Everything the driver sees: profile, online switch, open requests nearby, and the ride in progress.
export const useDrive = create((set, get) => ({
  profile: null, // { driver, name, phone, vehicleTypes }
  online: false,
  requests: [],
  settings: { driverResponseSeconds: 60, bidValidSeconds: 90 },
  active: null,
  error: '',

  loadProfile: async () => {
    try {
      const p = await api.get('/driver/profile');
      set({ profile: p, online: !!p.driver?.isOnline });
      return p;
    } catch (e) {
      set({ error: e.message });
    }
  },
  loadActive: async () => {
    try {
      const { ride } = await api.get('/driver/active');
      set({ active: ride });
      return ride;
    } catch {}
  },
  loadRequests: async () => {
    const p = get().profile;
    if (p && p.driver?.kyc?.status !== 'approved') return;
    try {
      const d = await api.get('/driver/requests');
      set({ requests: d.requests, settings: d.settings || get().settings, error: '' });
    } catch (e) {
      set({ error: e.message });
    }
  },
  refresh: async () => {
    await get().loadActive();
    if (get().online && !get().active) await get().loadRequests();
    else if (!get().online) set({ requests: [] });
  },
  setOnline: async (on) => {
    let lat, lng;
    if (on) {
      try {
        let perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== 'granted') {
          if (!(await ensureLocationNotice('Khabar Lagbe Driver uses your location while the app is open and you are online, to match you with passengers nearby and to show passengers your live position during a ride. It is not collected when you are offline.'))) throw new Error('Allow location to go online. Passengers are matched by distance.');
          perm = await Location.requestForegroundPermissionsAsync();
        }
        if (perm.status !== 'granted') throw new Error('Allow location to go online. Passengers are matched by distance.');
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = pos.coords.latitude; lng = pos.coords.longitude;
      } catch (e) {
        throw new Error(e.message || 'Could not read your location');
      }
    }
    await api.post('/driver/online', { online: on, lat, lng });
    set({ online: on, requests: on ? get().requests : [] });
    if (on) get().loadRequests();
  },
  bid: async (rideId, fare, etaMin) => {
    await api.post(`/driver/requests/${rideId}/bid`, { fare, etaMin });
    await get().loadRequests();
  },
  withdraw: async (rideId) => {
    await api.del(`/driver/requests/${rideId}/bid`);
    await get().loadRequests();
  },
}));

// Mounted once while logged in: polls, listens for sockets, and streams the position.
export function useDriveLive(token) {
  const React = require('react');
  const online = useDrive((s) => s.online);
  const active = useDrive((s) => s.active);
  React.useEffect(() => {
    if (!token) return;
    const st = useDrive.getState();
    st.loadProfile().then(() => st.refresh());
    const s = getSocket();
    const on = () => useDrive.getState().refresh();
    s?.on('ride:new', on);
    s?.on('ride:update', on);
    s?.on('connect', on);
    const t = setInterval(on, 7000);
    return () => { s?.off('ride:new', on); s?.off('ride:update', on); s?.off('connect', on); clearInterval(t); };
  }, [token]);

  React.useEffect(() => {
    if (!token || !online) stopBgLocation();
  }, [token, online]);

  React.useEffect(() => {
    if (!token || !online) return;
    let stop = false;
    const send = async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== 'granted' || stop) return;
        startBgLocation(active?._id); // keeps sending when the app is in the background
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const { latitude: lat, longitude: lng } = pos.coords;
        getSocket()?.emit('driver:location', { lat, lng, rideId: active?._id });
        if (!active) api.post('/driver/location', { lat, lng }).catch(() => {});
      } catch {}
    };
    send();
    const t = setInterval(send, active ? 6000 : 20000);
    return () => { stop = true; clearInterval(t); };
  }, [token, online, active?._id]);
}
