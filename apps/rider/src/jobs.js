import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import { getSocket } from './socket';

// The rider's orders (mine) and the job board (available = ready orders nobody has claimed yet).
export const useJobs = create((set, get) => ({
  online: false,
  hydrated: false, // the saved Online switch has been read back from the phone
  mine: null,
  available: [],
  carrying: 0,
  full: false,
  rules: null,
  declined: {},
  error: '',
  // The Online switch is remembered on the phone, so closing or restarting the app does not drop the rider offline.
  hydrate: async () => {
    if (get().hydrated) return;
    let v = false;
    try { v = (await SecureStore.getItemAsync('riderOnline')) === '1'; } catch {}
    set({ online: v, hydrated: true });
    getSocket()?.emit('rider:online', v);
    get().load();
  },
  setOnline: (v) => {
    SecureStore.setItemAsync('riderOnline', v ? '1' : '0').catch(() => {});
    set({ online: v, hydrated: true });
    getSocket()?.emit('rider:online', v);
    get().load();
  },
  decline: (id) => set((s) => ({ declined: { ...s.declined, [id]: true } })),
  load: async () => {
    try {
      const { orders } = await api.get('/orders/my');
      let available = [], extra = { carrying: 0, full: false };
      if (get().online) {
        const r = await api.get('/orders/available');
        available = r.orders || [];
        extra = { carrying: r.carrying || 0, full: !!r.full, rules: r.rules || get().rules };
      }
      set({ mine: orders, available, ...extra, error: '' });
    } catch (e) {
      set({ error: e.message });
    }
  },
  claim: async (id) => {
    const { order } = await api.post(`/orders/${id}/claim`);
    await get().load();
    return order;
  },
}));

export const activeJobs = (mine) => (mine || []).filter((o) => o.status === 'preparing' || o.status === 'ready' || o.status === 'picked_up');
export const activeJob = (mine) => (mine || []).find((o) => o.status === 'preparing' || o.status === 'ready' || o.status === 'picked_up');
export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
export const todayStats = (mine) => {
  const done = (mine || []).filter((o) => o.status === 'delivered' && new Date(o.deliveredAt || o.updatedAt) >= startOfToday());
  return { trips: done.length, earned: done.reduce((a, o) => a + (o.deliveryFee || 0) + (o.tip || 0), 0) };
};
