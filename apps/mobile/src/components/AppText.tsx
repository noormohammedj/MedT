import { Text, type TextProps } from 'react-native';
import { colors, typography, type TypographyVariant } from '@/theme/tokens';

type Tone = 'default' | 'muted' | 'subtle' | 'inverse' | 'primary' | 'danger' | 'accent';

const toneColor: Record<Tone, string> = {
  default: colors.ink,
  muted: colors.inkMuted,
  subtle: colors.inkSubtle,
  inverse: colors.inkInverse,
  primary: colors.primaryText,
  danger: colors.danger,
  accent: colors.accent,
};

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: Tone;
}

/** All app text. Respects the user's font scaling (do not disable it). */
export function AppText({ variant = 'body', tone = 'default', style, ...rest }: AppTextProps) {
  const isHeading = variant === 'display' || variant === 'title' || variant === 'heading';
  return (
    <Text
      accessibilityRole={isHeading ? 'header' : undefined}
      maxFontSizeMultiplier={1.8}
      style={[typography[variant], { color: toneColor[tone] }, style]}
      {...rest}
    />
  );
}
