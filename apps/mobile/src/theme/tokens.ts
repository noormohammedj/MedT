/**
 * MedT design tokens. A calm, warm palette (paper, deep teal ink, turmeric
 * accent) chosen for legibility. Text/background pairs meet WCAG AA 4.5:1.
 */
export const colors = {
  bg: '#F6F3EC',
  surface: '#FFFFFF',
  surfaceSunken: '#EFEBE2',
  border: '#E2DDD2',
  borderStrong: '#B9B2A3',

  ink: '#16302B',
  inkMuted: '#3F524D',
  inkSubtle: '#5A6B66',
  inkInverse: '#FFFFFF',

  primary: '#1E6B5C',
  primaryPressed: '#16574A',
  primarySoft: '#E2EFEA',

  accent: '#9A5414',
  accentSoft: '#F7EADB',

  success: '#2D6A38',
  successSoft: '#E4F0E5',
  warning: '#835500',
  warningSoft: '#FAEFD6',
  danger: '#A23B2A',
  dangerSoft: '#F8E3DE',
  info: '#285A87',
  infoSoft: '#E3ECF5',

  focus: '#1E6B5C',
  scrim: 'rgba(22, 48, 43, 0.4)',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

/** Minimum touch target (iOS HIG 44pt, Material 48dp). */
export const touchTarget = 48;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.3 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 23, fontWeight: '600' as const },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  smallStrong: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const, letterSpacing: 0.2 },
} as const;

export type TypographyVariant = keyof typeof typography;

export const shadow = {
  card: {
    shadowColor: '#16302B',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
} as const;
