import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import { applyKind } from './theme';

// What kind of shop this login is (restaurant, grocery or pharmacy) decides the words and tabs in the app.
export const LABELS = {
  restaurant: { noun: 'Restaurant', info: 'Restaurant info', verify: 'Verify your restaurant', nameL: 'Restaurant name', catL: 'Cuisine (comma separated)', catSub: 'Name, phone, address, cuisine', addCat: 'Add cuisines', tabMenu: 'Menu', tabShop: 'Restaurant', menuIcon: 'restaurant', shopIcon: 'storefront', updated: 'Your restaurant is updated.' },
  grocery: { noun: 'Grocery shop', info: 'Shop info', verify: 'Verify your shop', nameL: 'Shop name', catL: 'Categories (comma separated)', catSub: 'Name, phone, address, categories', addCat: 'Add categories', tabMenu: 'Products', tabShop: 'Shop', menuIcon: 'basket', shopIcon: 'storefront', updated: 'Your shop is updated.' },
  pharmacy: { noun: 'Pharmacy', info: 'Pharmacy info', verify: 'Verify your pharmacy', nameL: 'Pharmacy name', catL: 'Services (comma separated)', catSub: 'Name, phone, address, services', addCat: 'Add services', tabMenu: 'Medicines', tabShop: 'Pharmacy', menuIcon: 'medkit', shopIcon: 'medkit', updated: 'Your pharmacy is updated.' },
};

export const useShop = create((set) => ({
  kind: '',
  loc: null, // {lat,lng} of the shop pin
  load: async () => {
    try {
      const d = await api.get('/restaurants/me/profile');
      const c = d.restaurant?.location?.coordinates;
      const kind = d.restaurant?.kind || 'restaurant';
      applyKind(kind);
      SecureStore.setItemAsync('shopKind', kind).catch(() => {});
      set({ kind, loc: c ? { lat: c[1], lng: c[0] } : null });
      return true;
    } catch { return false; }
  },
  // open the app in the right colours straight away, before the server answers
  hydrate: async () => {
    try {
      const k = await SecureStore.getItemAsync('shopKind');
      if (k && LABELS[k] && !useShop.getState().kind) { applyKind(k); set({ kind: k }); }
    } catch {}
  },
  clear: () => { SecureStore.deleteItemAsync('shopKind').catch(() => {}); applyKind('restaurant'); set({ kind: '', loc: null }); },
}));

export const useLabels = () => {
  const kind = useShop((s) => s.kind);
  return { kind: kind || 'restaurant', loaded: !!kind, ...LABELS[kind || 'restaurant'] };
};
