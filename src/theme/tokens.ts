export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  bgOuter: string;
  bgApp: string;
  bgCard: string;
  bgInner: string;
  gold: string;
  goldBright: string;
  rose: string;
  emerald: string;
  coral: string;
  textMain: string;
  textMuted: string;
  borderGold: string;
  glassSurface: string;
  accentGlow: string;
}

export const darkTheme: ThemeColors = {
  bgOuter: '#050508',
  bgApp: '#0A0A0F',
  bgCard: 'rgba(20,20,29,0.88)',
  bgInner: 'rgba(29,29,41,0.75)',
  gold: '#D9B978',
  goldBright: '#F3D9A4',
  rose: '#E5A5A5',
  emerald: '#34D399',
  coral: '#FB7185',
  textMain: '#F7F5F0',
  textMuted: '#9A98A6',
  borderGold: 'rgba(217,185,120,0.22)',
  glassSurface: 'rgba(26,26,38,0.7)',
  accentGlow: 'rgba(217,185,120,0.3)',
};

export const lightTheme: ThemeColors = {
  bgOuter: '#F2EDE4',
  bgApp: '#FAF7F2',
  bgCard: '#FFFFFF',
  bgInner: '#F4EEE5',
  gold: '#A67C37',
  goldBright: '#C99D53',
  rose: '#B86B77',
  emerald: '#059669',
  coral: '#E11D48',
  textMain: '#1C1917',
  textMuted: '#78716C',
  borderGold: 'rgba(166,124,55,0.25)',
  glassSurface: 'rgba(255,255,255,0.85)',
  accentGlow: 'rgba(166,124,55,0.25)',
};

export const typography = {
  displaySerif: 'CormorantGaramond_600SemiBold',
  bodySans: 'Inter_400Regular',
  mediumSans: 'Inter_500Medium',
  semiboldSans: 'Inter_600SemiBold',
  boldSans: 'Inter_700Bold',
  tabularNums: {
    fontVariant: ['tabular-nums'] as const,
  },
};

export const formatINR = (value: number, includeDecimals = false): string => {
  const isNegative = value < 0;
  const absValue = Math.abs(value);
  const formatted = absValue.toLocaleString('en-IN', {
    maximumFractionDigits: includeDecimals ? 2 : 0,
    minimumFractionDigits: includeDecimals ? 2 : 0,
  });
  return `${isNegative ? '-' : ''}₹${formatted}`;
};

export const formatCompactINR = (value: number): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}₹${abs}`;
};
