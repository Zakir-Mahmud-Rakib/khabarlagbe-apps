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
    try { require('./perms').usePerms.getState().reset(); } catch {}
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('user');
    set({ token: null, user: null });
  },
}));
