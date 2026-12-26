import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { API } from './config';
import { maxQty } from './units';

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
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('user');
    // the next person on this phone must not see this user's place or cart
    try { await SecureStore.deleteItemAsync('browse_loc'); } catch {}
    try { useLoc.setState({ loc: null }); useCart.getState().clear(); } catch {}
    set({ token: null, user: null });
  },
}));

// Cart holds items from ONE restaurant at a time.
const keyOf = (foodId, options) =>
  foodId + '|' + (options || []).map((o) => `${o.group}:${o.name}`).sort().join(',');

export const useCart = create((set, get) => ({
  restaurant: null, // {_id, name}
  items: [], // {key, foodId, name, image, unitPrice, quantity, options}
  add: (restaurant, food, options = [], quantity = 1) => {
    const cur = get();
    const base = food.discountPrice ?? food.price;
    const unitPrice = base + options.reduce((s, o) => s + (o.price || 0), 0);
    const key = keyOf(food._id, options);
    let items = cur.restaurant && cur.restaurant._id !== restaurant._id ? [] : [...cur.items];
    const i = items.findIndex((x) => x.key === key);
    // never more than the shop has in stock (the server checks again when the order is placed)
    const cap = (n) => Math.min(maxQty(food), n);
    if (i >= 0) items[i] = { ...items[i], quantity: cap(items[i].quantity + quantity), stock: food.stock };
    else items.push({ key, foodId: food._id, name: food.name, image: food.image, unitPrice, quantity: cap(quantity), options, unitType: food.unitType, unitQty: food.unitQty, allowFraction: food.allowFraction, stock: food.stock });
    set({ restaurant: { _id: restaurant._id, name: restaurant.name, kind: restaurant.kind, isOpen: restaurant.isOpen !== false, hours: restaurant.hours || [], minOrder: restaurant.minOrder || 0 }, items });
  },
  setQty: (key, quantity) =>
    set((s) => {
      const items = quantity <= 0 ? s.items.filter((x) => x.key !== key) : s.items.map((x) => (x.key === key ? { ...x, quantity } : x));
      return { items, restaurant: items.length ? s.restaurant : null };
    }),
  clear: () => set({ restaurant: null, items: [] }),
  subtotal: () => get().items.reduce((s, x) => s + x.unitPrice * x.quantity, 0),
  count: () => get().items.reduce((s, x) => s + x.quantity, 0),
  // true when adding from `restaurantId` would wipe the current cart
  conflicts: (restaurantId) => {
    const { restaurant, items } = get();
    return !!restaurant && items.length > 0 && restaurant._id !== restaurantId;
  },
}));

// Place the customer picked to browse/deliver. Remembered; GPS is re-read every visit when nothing is picked.
export const useLoc = create((set) => ({
  loc: null, // {lat,lng,label}
  load: async () => {
    try {
      const v = await SecureStore.getItemAsync('browse_loc');
      if (v) set({ loc: JSON.parse(v) });
    } catch {}
  },
  setLoc: async (loc) => {
    set({ loc });
    try {
      if (loc) await SecureStore.setItemAsync('browse_loc', JSON.stringify(loc));
      else await SecureStore.deleteItemAsync('browse_loc');
    } catch {}
  },
}));

// Which home tab (food | grocery | ride) is open: the bottom bar and some screens follow it.
export const useMode = create((set) => ({ mode: 'food', setMode: (mode) => set({ mode }) }));

// Which sections (tabs) the admin has switched on. Everything is on until the server says otherwise.
const ALL_MODES = ['food', 'grocery', 'ride', 'medicine'];
export const useEnabled = create((set, get) => ({
  enabled: { food: true, grocery: true, ride: true, medicine: true },
  load: async () => {
    try {
      const cached = await SecureStore.getItemAsync('modes_cfg');
      if (cached) set({ enabled: { ...get().enabled, ...JSON.parse(cached) } });
    } catch {}
    try {
      const r = await fetch(API + '/config/modes');
      const j = await r.json();
      if (j && j.modes) {
        set({ enabled: { food: true, grocery: true, ride: true, medicine: true, ...j.modes } });
        try { await SecureStore.setItemAsync('modes_cfg', JSON.stringify(j.modes)); } catch {}
      }
    } catch {}
  },
}));
export const enabledList = (enabled) => {
  const l = ALL_MODES.filter((k) => enabled[k] !== false);
  return l.length ? l : ['food'];
};
