import { create } from 'zustand';

// Medicines the customer picked from the list, waiting to be sent to the pharmacies.
export const useMed = create((set, get) => ({
  wanted: [],
  add: (m) => {
    const w = get().wanted;
    const at = w.findIndex((x) => x.medicineId === m.id);
    if (at >= 0) return set({ wanted: w.map((x, i) => (i === at ? { ...x, qty: x.qty + 1 } : x)) });
    set({ wanted: [...w, { medicineId: m.id, name: m.brand, generic: m.generic, form: m.form, strength: m.strength, company: m.company, rx: m.rx, qty: 1 }] });
  },
  setQty: (id, qty) => set({ wanted: get().wanted.map((x) => (x.medicineId === id ? { ...x, qty: Math.max(1, Math.min(999, qty)) } : x)) }),
  remove: (id) => set({ wanted: get().wanted.filter((x) => x.medicineId !== id) }),
  clear: () => set({ wanted: [] }),
}));
