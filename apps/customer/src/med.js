import { create } from 'zustand';

// Medicines the customer picked (from the list or read from the prescription), waiting to be sent to the pharmacies.
// A line may carry what the doctor wrote: pattern "1+0+1", meal "before" | "after" | "with", days (its own duration, 0 = use the request's days).
export const useMed = create((set, get) => ({
  wanted: [],
  add: (m, meta) => {
    const w = get().wanted;
    const at = w.findIndex((x) => x.medicineId === m.id);
    if (at >= 0) return set({ wanted: w.map((x, i) => (i === at ? (meta ? { ...x, ...meta } : { ...x, qty: x.qty + 1 }) : x)) });
    set({ wanted: [...w, { medicineId: m.id, name: m.brand, generic: m.generic, form: m.form, strength: m.strength, company: m.company, rx: m.rx, qty: 1, pattern: '', meal: '', days: 0, alts: [], ...(meta || {}) }] });
  },
  patch: (id, p) => set({ wanted: get().wanted.map((x) => (x.medicineId === id ? { ...x, ...p } : x)) }),
  // swap a line for another brand (keeps what the doctor wrote)
  swap: (id, m) => set({ wanted: get().wanted.map((x) => (x.medicineId === id ? { ...x, medicineId: m.id, name: m.brand, generic: m.generic, form: m.form, strength: m.strength, company: m.company, rx: m.rx } : x)) }),
  setQty: (id, qty) => set({ wanted: get().wanted.map((x) => (x.medicineId === id ? { ...x, qty: Math.max(1, Math.min(999, qty)) } : x)) }),
  remove: (id) => set({ wanted: get().wanted.filter((x) => x.medicineId !== id) }),
  clear: () => set({ wanted: [] }),
}));
