import { create } from 'zustand';
import { api } from './api';

// What this login may open. The owner may open everything; staff only the menus the owner gave them.
export const usePerms = create((set) => ({
  loaded: false,
  isOwner: true,
  roleName: 'Owner',
  perms: {},
  rules: {},
  load: async () => {
    try {
      const m = await api.get('/admin/me');
      set({ loaded: true, isOwner: !!m.isOwner, roleName: m.roleName, perms: m.perms || {}, rules: m.rules || {} });
    } catch {
      set({ loaded: true });
    }
  },
  reset: () => set({ loaded: false, isOwner: true, roleName: 'Owner', perms: {}, rules: {} }),
}));

export const can = (s, menu) => s.isOwner || !!(s.perms || {})[menu];
export const canEdit = (s, menu) => s.isOwner || (s.perms || {})[menu] === 'edit';

const RANK = { none: 0, view: 1, add: 2, edit: 3, full: 3 };
// level check for the Accounts sub menus: lvl(ps, 'acc_entry', 'add')
export const lvl = (s, key, min = 'view') => s.isOwner || RANK[(s.perms || {})[key] || 'none'] >= RANK[min];
export const canPrint = (s) => s.isOwner || !!(s.rules || {}).canPrint;
