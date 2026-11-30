// Colours picked from the AVCA grand opening poster
export const colors = {
  navy: '#0B1F4D',
  navyDeep: '#061433',
  navyCard: '#12285F',
  navyBorder: '#22408A',
  blue: '#1E5BFF',
  sky: '#38B6FF',
  yellow: '#FFD21F',
  yellowDeep: '#F5B800',
  red: '#E31B23',
  green: '#22C55E',
  white: '#FFFFFF',
  text: '#FFFFFF',
  textMuted: '#A9B8E0',
  error: '#FF6B6B',
};

export const gradients = {
  screen: [colors.navyDeep, colors.navy, '#0E2A6B'],
  yellow: [colors.yellow, colors.yellowDeep],
  red: ['#FF3B30', colors.red],
};

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };

// The poster uses heavy, slanted display type
export const display = {
  fontWeight: '900',
  fontStyle: 'italic',
  letterSpacing: 0.3,
  textTransform: 'uppercase',
};
