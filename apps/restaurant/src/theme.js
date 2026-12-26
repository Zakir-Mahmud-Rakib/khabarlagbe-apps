// Warm-cards design. Deep orange (primary) for buttons and orange text so white text stays readable;
// the bright logo orange (accent) is for icons and highlights only.
export const colors = {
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
  field: '#F4EEE8',
  deep: '#8A4300', // dark text on soft tinted backgrounds
  tint: '#FFF7EE', // pale card background
  tintBorder: '#F0C9A0',
  banner: '#E8C9A5', // empty cover photo
  disabled: '#E3B58C', // button that cannot be pressed yet
  shade: '#A05010', // tint of shadows
};

// Each kind of shop has its own colours: restaurants orange, grocery shops green, pharmacies indigo.
const PALETTES = {
  restaurant: { ...colors },
  grocery: { primary: '#1E7A3C', primaryDark: '#176230', accent: '#34B35A', primarySoft: '#E6F5EA', text: '#18211B', muted: '#5C6B60', border: '#DDEBE0', page: '#F4F9F5', field: '#EAF3EC', brand: '#1E7A3C', deep: '#14532B', tint: '#F1FAF3', tintBorder: '#BFE0C8', banner: '#BFDCC7', disabled: '#9CCBAA', shade: '#1E7A3C' },
  pharmacy: { primary: '#3A3596', primaryDark: '#2E2A7E', accent: '#5A55C0', primarySoft: '#EDECF8', text: '#1B1A2E', muted: '#6B6A7A', border: '#E2E0F0', page: '#FAF7F2', field: '#F0EEF8', brand: '#3A3596', deep: '#2E2A7E', tint: '#F4F3FC', tintBorder: '#CFCDEB', banner: '#CFCDEB', disabled: '#A9A7D3', shade: '#2E2A7E' },
};
export const applyKind = (kind) => {
  Object.assign(colors, PALETTES[kind] || PALETTES.restaurant);
  shadow.shadowColor = colors.shade;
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
