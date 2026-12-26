import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export const useAuth = create((set) => ({
  token: null,
  user: null,
  ready: false,
  load: async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      const u = await SecureStore.getItemAsync('user');
      set({ token, user: u ? JSON.parse(u) : null, ready: true });
    } catch {
      set({ ready: true });
    }
  },
  setAuth: async (token, user) => {
    await SecureStore.setItemAsync('token', token);
    await SecureStore.setItemAsync('user', JSON.stringify(user));
    set({ token, user });
  },
  logout: async () => {
    // tell the server to stop sending this phone alerts while we are still logged in
    try { await Promise.race([require('./push').unregisterPush(), new Promise((r) => setTimeout(r, 4000))]); } catch {}
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('user');
    set({ token: null, user: null });
  },
}));
