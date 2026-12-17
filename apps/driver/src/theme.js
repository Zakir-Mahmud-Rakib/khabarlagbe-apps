// Ride design (same blue-teal as the customer Ride tab). Warm cards on a cream page. Deep orange (primary) for buttons and orange text so white text stays readable;
// the bright logo orange (accent) is for icons and highlights only.
export const colors = {
  primary: '#1F6F8B',
  primaryDark: '#12305A',
  accent: '#1F7A8C',
  primarySoft: '#E3F1F6',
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

export const taka = (n) => `৳${Math.round(n || 0)}`;

export const grad = ['#12305A', '#1F7A8C'];
