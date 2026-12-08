/**
 * medT design tokens: an original, energetic marketplace palette.
 * - Primary "Orchid" violet for brand, navigation and selection.
 * - Warm "Coral" accent for prices and the main booking-style actions.
 * - Clean white surfaces on a cool grey canvas for dense, scannable lists.
 * Text/background pairs meet WCAG AA (4.5:1) for body text.
 */
export const colors = {
  bg: '#F3F4F8',
  surface: '#FFFFFF',
  surfaceSunken: '#ECEEF4',
  border: '#E1E4EC',
  borderStrong: '#B8BECC',

  ink: '#161A2B',
  inkMuted: '#3E4459',
  inkSubtle: '#5D6378',
  inkInverse: '#FFFFFF',

  primary: '#5A2BD9',
  primaryPressed: '#4720B5',
  primarySoft: '#EFEAFE',
  primaryDeep: '#3A1A96',

  accent: '#C2410C',
  /** Decorative only (not for text): highlights, badges on dark. */
  accentBright: '#FF5A36',
  /** Main booking-style action. White text passes AA (4.8:1). */
  cta: '#D23C0C',
  ctaPressed: '#B3330A',
  accentSoft: '#FFEDE6',

  success: '#147A45',
  successSoft: '#E2F5EA',
  warning: '#8A5300',
  warningSoft: '#FFF3D6',
  danger: '#B42318',
  dangerSoft: '#FDE8E6',
  info: '#1D5FB4',
  infoSoft: '#E5EFFC',

  focus: '#5A2BD9',
  scrim: 'rgba(22, 26, 43, 0.5)',
} as const;

/** Placeholder tints for image slots until licensed photos exist. */
export const placeholderTints = ['#6B46E5', '#0E8A7E', '#D9480F', '#1D6FD8', '#B4237A', '#2F7D32'] as const;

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
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Minimum touch target (iOS HIG 44pt, Material 48dp). */
export const touchTarget = 48;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '800' as const, letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '700' as const },
  small: { fontSize: 14, lineHeight: 19, fontWeight: '400' as const },
  smallStrong: { fontSize: 14, lineHeight: 19, fontWeight: '700' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.2 },
  price: { fontSize: 22, lineHeight: 26, fontWeight: '800' as const, letterSpacing: -0.3 },
} as const;

export type TypographyVariant = keyof typeof typography;

export const shadow = {
  card: {
    shadowColor: '#161A2B',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  raised: {
    shadowColor: '#161A2B',
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
