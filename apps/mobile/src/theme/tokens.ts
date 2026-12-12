import { Platform } from 'react-native';

/**
 * medT design tokens: calm, product-first and quiet.
 * Inspired by the restraint of premium consumer-tech sites (not their brand):
 * - Near-black ink on white and a very light grey canvas.
 * - One blue accent for every action, link and selection. No second brand colour.
 * - Status colours (success / warning / danger) only where they carry meaning.
 * - Depth from surface changes, not heavy shadows.
 * Text/background pairs meet WCAG AA (4.5:1) for body text.
 */
export const colors = {
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  surfaceSunken: '#F5F5F7',
  border: '#E3E3E8',
  borderStrong: '#C7C7CC',

  ink: '#1D1D1F',
  inkMuted: '#424245',
  inkSubtle: '#6E6E73',
  inkInverse: '#FFFFFF',

  /** The single accent. White text on it is 4.6:1; as text on white use primaryText. */
  primary: '#0071E3',
  primaryPressed: '#0062C4',
  primarySoft: '#EAF3FE',
  /** Dark "chapter" surface for feature bands. */
  primaryDeep: '#1D1D1F',
  /** Blue for small text and links on white (5.6:1). */
  primaryText: '#0066CC',

  /** Prices read as ink, not a second accent colour. */
  accent: '#1D1D1F',
  accentBright: '#2997FF',
  cta: '#0071E3',
  ctaPressed: '#0062C4',
  accentSoft: '#F5F5F7',

  success: '#1B7F3B',
  successSoft: '#E8F5EC',
  warning: '#8A5300',
  warningSoft: '#FFF4DB',
  danger: '#C1251B',
  dangerSoft: '#FDECEA',
  info: '#0066CC',
  infoSoft: '#EAF3FE',

  focus: '#0071E3',
  scrim: 'rgba(0, 0, 0, 0.4)',
} as const;

/** Placeholder tones for image slots until licensed photos exist: quiet graphite and silver. */
export const placeholderTints = ['#2C2C2E', '#3A3A3C', '#48484A', '#1C3A5E', '#3D4B57', '#4A4238'] as const;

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
  sm: 8,
  md: 12,
  lg: 18,
  xl: 28,
  pill: 999,
} as const;

/** Minimum touch target (iOS HIG 44pt, Material 48dp). */
export const touchTarget = 48;

/**
 * System font on device (SF on iOS, Roboto on Android); Inter then the system stack on web.
 * Large sizes use semibold and tight tracking; body sizes stay regular and open.
 */
const fontFamily = Platform.select({
  web: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

export const typography = {
  display: { fontFamily, fontSize: 34, lineHeight: 38, fontWeight: '700' as const, letterSpacing: -0.9 },
  title: { fontFamily, fontSize: 24, lineHeight: 29, fontWeight: '600' as const, letterSpacing: -0.5 },
  heading: { fontFamily, fontSize: 19, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.3 },
  body: { fontFamily, fontSize: 17, lineHeight: 24, fontWeight: '400' as const, letterSpacing: -0.2 },
  bodyStrong: { fontFamily, fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.2 },
  small: { fontFamily, fontSize: 15, lineHeight: 20, fontWeight: '400' as const, letterSpacing: -0.1 },
  smallStrong: { fontFamily, fontSize: 15, lineHeight: 20, fontWeight: '600' as const, letterSpacing: -0.1 },
  caption: { fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '500' as const, letterSpacing: 0 },
  price: { fontFamily, fontSize: 22, lineHeight: 26, fontWeight: '600' as const, letterSpacing: -0.4 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Depth comes mostly from surface colour; shadows stay soft and rare. */
export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  raised: {
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;

/** Motion: short, eased, and skipped when the OS asks for reduced motion. */
export const motion = {
  duration: 450,
  pressScale: 0.98,
} as const;
