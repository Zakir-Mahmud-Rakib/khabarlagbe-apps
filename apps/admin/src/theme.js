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

// Whole taka when there are no paise, otherwise two decimals (commission can be 12.5 etc.).
export const taka = (n) => {
  const v = Number(n) || 0;
  const w = Math.abs(v - Math.round(v)) < 0.005;
  return `৳${w ? Math.round(v) : v.toFixed(2)}`;
};
