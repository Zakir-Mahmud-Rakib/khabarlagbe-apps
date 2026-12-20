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
  field: '#FAFAFA',
};

export const gradient = ['#B31942', '#F0801A']; // website hero gradient

// One colour family per tab: Food keeps the warm orange, Grocery turns green, Ride turns deep teal-blue.
export const modes = {
  food: { grad: gradient, accent: colors.primary, soft: colors.primarySoft },
  grocery: { grad: ['#1E5A32', '#4F8F3A'], accent: '#2F6B3A', soft: '#E6F1E4' },
  ride: { grad: ['#12305A', '#1F7A8C'], accent: '#1F6F8B', soft: '#E3F1F6' },
  medicine: { grad: ['#25236B', '#3D3A9E'], accent: '#3D3A9E', soft: '#EEEDF8' },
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
