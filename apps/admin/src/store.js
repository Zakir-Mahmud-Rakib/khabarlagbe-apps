import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export const useAuth = create((set) => ({
  token: null,
  user: null,
  ready: false,
  load: async () => {
    // the phone's secure storage can answer late or fail once right after the app starts: try a few times before giving up
    for (let i = 0; i < 4; i++) {
      try {
        const token = await SecureStore.getItemAsync('token');
        const u = await SecureStore.getItemAsync('user');
        if (token || i === 3) { set({ token, user: u ? JSON.parse(u) : null, ready: true }); return; }
      } catch {
        if (i === 3) { set({ ready: true }); return; }
      }
      await new Promise((r) => setTimeout(r, 400));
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
