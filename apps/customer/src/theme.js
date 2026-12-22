// Warm-cards design. Deep orange (primary) for buttons and orange text so white text stays readable;
// the bright logo orange (accent) is for icons and highlights only.
export const colors = {
  disabled: '#E3B58C',
  shade: '#A05010',
  primary: '#BF5600',
  primaryDark: '#A34900',
  accent: '#F0801A',
  primarySoft: '#FFF0E1',
  text: '#1F1A17',
  muted: '#6B625B',
  border: '#EFE7DF',
  bg: '#FFFFFF',
  card: '#FFFFFF',
  page: '#FAF6F1',
  success: '#2DB36B',
  danger: '#C93A3F',
  brand: '#B31942', // maroon from the logo
  field: '#FAFAFA',
};

export const gradient = ['#B31942', '#F0801A']; // website hero gradient (changed in place by applyKind)

// One palette per kind of service. Food and Ride share the warm orange, Grocery is green, Medicine is indigo.
// `colors` is changed in place by applyKind(), so every screen that calls useKind() paints in the right family.
const GRADS = { ride: ['#124A5E', '#1F7F91'], food: ['#B31942', '#F0801A'], grocery: ['#14532B', '#34B35A'], medicine: ['#25236B', '#3A3596'] };
const PALETTES = {
  food: { ...colors },
  grocery: { primary: '#1E7A3C', primaryDark: '#176230', accent: '#34B35A', primarySoft: '#E6F5EA', text: '#18211B', muted: '#5C6B60', border: '#DDEBE0', page: '#F4F9F5', brand: '#14532B', field: '#EAF3EC', disabled: '#9CCBAA', shade: '#1E7A3C' },
  medicine: { primary: '#3A3596', primaryDark: '#2E2A7E', accent: '#5A55C0', primarySoft: '#EDECF8', text: '#1B1A2E', muted: '#6B6A7A', border: '#E2E0F0', page: '#FAF7F2', brand: '#2E2A7E', field: '#F0EEF8', disabled: '#A9A7D3', shade: '#2E2A7E' },
};
PALETTES.ride = { ...PALETTES.food, primary: '#1F6F8B', primaryDark: '#124A5E', accent: '#2B8DAA', primarySoft: '#E3F0F5', text: '#16252C', muted: '#5C7280', border: '#D5E0E5', brand: '#124A5E', field: '#E8F0F3', disabled: '#9DB9C4', shade: '#124A5E' };
PALETTES.pharmacy = PALETTES.medicine;
export function applyKind(kind) {
  Object.assign(colors, PALETTES[kind] || PALETTES.food);
  const g = GRADS[kind === 'pharmacy' ? 'medicine' : kind] || GRADS.food;
  gradient[0] = g[0];
  gradient[1] = g[1];
  shadow.shadowColor = colors.shade;
}

// One colour family per tab: Food keeps the warm orange, Grocery turns green, Ride turns deep teal-blue.
export const modes = {
  food: { grad: gradient, accent: colors.primary, soft: colors.primarySoft },
  grocery: { grad: ['#14532B', '#34B35A'], accent: '#1E7A3C', soft: '#E6F5EA' },
  ride: { grad: ['#124A5E', '#1F7F91'], accent: '#1F6F8B', soft: '#E3F0F5' },
  medicine: { grad: ['#25236B', '#3A3596'], accent: '#3A3596', soft: '#EDECF8' },
};

export const radius = { sm: 12, md: 20, lg: 24 };

// Soft, warm-tinted shadow (never pure black)
export const shadow = {
  shadowColor: '#A05010',
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};

export const taka = (n) => `৳${Math.round(n || 0)}`;
