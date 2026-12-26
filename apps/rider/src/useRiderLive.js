import { ensureLocationNotice } from './locationNotice';
import { startBgLocation, stopBgLocation } from './bgLocation';
import { useEffect } from 'react';
import * as Location from 'expo-location';
import { getSocket } from './socket';
import { useAuth } from './store';
import { activeJob, useJobs } from './jobs';

// Mounted once. Keeps the job board fresh, tells the server we are online, and streams our position.
export default function useRiderLive() {
  const token = useAuth((s) => s.token);
  const online = useJobs((s) => s.online);
  const mine = useJobs((s) => s.mine);
  const load = useJobs((s) => s.load);
  const job = activeJob(mine);

  useEffect(() => {
    if (!token) return;
    useJobs.getState().hydrate();
    load();
    const s = getSocket();
    const onBoard = () => load();
    const onConnect = () => {
      // do not tell the server 'offline' before the saved switch has been read
      if (useJobs.getState().hydrated) s?.emit('rider:online', useJobs.getState().online);
      load();
    };
    s?.on('order:ready', onBoard);
    s?.on('order:taken', onBoard);
    s?.on('order:status', onBoard);
    s?.on('connect', onConnect);
    const t = setInterval(load, 10000);
    return () => {
      s?.off('order:ready', onBoard);
      s?.off('order:taken', onBoard);
      s?.off('order:status', onBoard);
      s?.off('connect', onConnect);
      clearInterval(t);
    };
  }, [token]);

  // offline or logged out: stop the background service and its notification
  useEffect(() => {
    if (!token || !online) stopBgLocation();
  }, [token, online]);

  useEffect(() => {
    if (!token || !online) return;
    let stop = false;
    const send = async () => {
      try {
        let p = await Location.getForegroundPermissionsAsync();
        if (p.status !== 'granted') {
          if (!(await ensureLocationNotice('Khabar Lagbe Rider uses your location while the app is open and you are online, to send you nearby orders and to show the shop and customer your live position during a delivery. It is not collected when you are offline.'))) return;
          p = await Location.requestForegroundPermissionsAsync();
        }
        if (p.status !== 'granted' || stop) return;
        startBgLocation(job?._id); // keeps sending when the app is in the background
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        getSocket()?.emit('rider:location', { lat: pos.coords.latitude, lng: pos.coords.longitude, orderId: job?._id });
      } catch {}
    };
    send();
    const t = setInterval(send, job ? 8000 : 30000); // faster while delivering
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [token, online, job?._id]);
}
