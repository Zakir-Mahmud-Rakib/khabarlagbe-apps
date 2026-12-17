import { create } from 'zustand';
import { api } from './api';

// What this login may open. The owner may open everything; staff only the menus the owner gave them.
export const usePerms = create((set) => ({
  loaded: false,
  isOwner: true,
  roleName: 'Owner',
  perms: {},
  load: async () => {
    try {
      const m = await api.get('/admin/me');
      set({ loaded: true, isOwner: !!m.isOwner, roleName: m.roleName, perms: m.perms || {} });
    } catch {
      set({ loaded: true });
    }
  },
  reset: () => set({ loaded: false, isOwner: true, roleName: 'Owner', perms: {} }),
}));

export const can = (s, menu) => s.isOwner || !!(s.perms || {})[menu];
export const canEdit = (s, menu) => s.isOwner || (s.perms || {})[menu] === 'edit';
