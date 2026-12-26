// Ride design (same blue-teal as the customer Ride tab). Warm cards on a cream page. Deep orange (primary) for buttons and orange text so white text stays readable;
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
  success: '#2DB36B',
  danger: '#C93A3F',
  brand: '#B3261E', // maroon from the logo
  field: '#EFEADC',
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

export const grad = ['#0E2F38', '#13414D'];
