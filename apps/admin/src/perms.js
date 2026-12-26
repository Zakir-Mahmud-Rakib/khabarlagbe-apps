import { create } from 'zustand';
import { api } from './api';

// What this login may open. The owner may open everything; staff only the menus the owner gave them.
export const usePerms = create((set) => ({
  loaded: false,
  failed: false,
  isOwner: false, // nobody is the owner until the server says so, or a staff login would flash the owner's menus
  roleName: '',
  perms: {},
  rules: {},
  load: async () => {
    try {
      const m = await api.get('/admin/me');
      set({ loaded: true, failed: false, isOwner: !!m.isOwner, roleName: m.roleName, perms: m.perms || {}, rules: m.rules || {} });
    } catch {
      // keep what we already knew; with nothing known, nothing opens until the person taps Try again
      set((st) => (st.loaded ? {} : { failed: true }));
    }
  },
  reset: () => set({ loaded: false, failed: false, isOwner: false, roleName: '', perms: {}, rules: {} }),
}));

export const can = (s, menu) => s.isOwner || !!(s.perms || {})[menu];
// 'full' is the top level the owner can give (the old name was 'edit'): it may assign riders and cancel orders
export const canEdit = (s, menu) => s.isOwner || ['full', 'edit'].includes((s.perms || {})[menu]);

const RANK = { none: 0, view: 1, add: 2, edit: 3, full: 3 };
// level check for the Accounts sub menus: lvl(ps, 'acc_entry', 'add')
export const lvl = (s, key, min = 'view') => s.isOwner || RANK[(s.perms || {})[key] || 'none'] >= RANK[min];
export const canPrint = (s) => s.isOwner || !!(s.rules || {}).canPrint;
