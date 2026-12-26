// Warm-cards design. Deep orange (primary) for buttons and orange text so white text stays readable;
// the bright logo orange (accent) is for icons and highlights only.
export const colors = {
  primary: '#0E2F38',
  primaryDark: '#0A222A',
  accent: '#F2B33D',
  primarySoft: '#E3EEF1',
  text: '#1F1A17',
  muted: '#6B625B',
  border: '#E7E0D1',
  bg: '#FFFFFF',
  card: '#FFFFFF',
  page: '#F7F4ED',
  success: '#2E8B57',
  danger: '#B3261E',
  brand: '#1F6F8B', // maroon from the logo
  field: '#EFEADC',
};

export const radius = { sm: 12, md: 20, lg: 24 };

// Soft, warm-tinted shadow (never pure black)
export const shadow = {
  shadowColor: '#0E2F38',
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};

export const taka = (n) => `৳${Math.round(n || 0)}`;
