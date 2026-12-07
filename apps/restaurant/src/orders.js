import { create } from 'zustand';
import { api } from './api';

// Shared list of this restaurant's orders. Loaded on start, on every socket event and every 15 seconds.
export const useOrders = create((set) => ({
  orders: null,
  error: '',
  silenced: false, // true = the owner hushed the bell for the orders waiting right now
  load: async () => {
    try {
      const { orders } = await api.get('/orders/my');
      set({ orders, error: '' });
    } catch (e) {
      set({ error: e.message });
    }
  },
  setSilenced: (silenced) => set({ silenced }),
}));

export const setStatus = (id, status, extra = {}) => api.patch(`/orders/${id}/status`, { status, ...extra });

export const BUCKETS = {
  new: ['pending'],
  kitchen: ['accepted', 'preparing'],
  ready: ['ready', 'picked_up'],
  done: ['delivered', 'rejected', 'cancelled'],
};
