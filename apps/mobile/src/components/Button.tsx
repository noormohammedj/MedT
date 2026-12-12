import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, motion, radii, spacing, touchTarget } from '@/theme/tokens';
import { AppText } from './AppText';

type Variant = 'primary' | 'cta' | 'secondary' | 'ghost' | 'danger' | 'inverse';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const palette: Record<Variant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: colors.inkInverse, border: colors.primary },
  cta: { bg: colors.cta, pressed: colors.ctaPressed, fg: colors.inkInverse, border: colors.cta },
  inverse: { bg: colors.surface, pressed: '#E8E8ED', fg: colors.ink, border: colors.surface },
  secondary: { bg: 'transparent', pressed: colors.primarySoft, fg: colors.primaryText, border: colors.primary },
  ghost: { bg: 'transparent', pressed: colors.primarySoft, fg: colors.primaryText, border: 'transparent' },
  danger: { bg: colors.surface, pressed: colors.dangerSoft, fg: colors.danger, border: colors.danger },
};

export function Button({ label, variant = 'primary', icon, loading, disabled, fullWidth, style, accessibilityHint, ...rest }: ButtonProps) {
  const p = palette[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed ? p.pressed : p.bg, borderColor: p.border },
        pressed && { transform: [{ scale: motion.pressScale }] },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
      {...rest}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={p.fg} accessibilityElementsHidden importantForAccessibility="no" />
        ) : icon ? (
          <Ionicons name={icon} size={18} color={p.fg} accessibilityElementsHidden importantForAccessibility="no" />
        ) : null}
        <AppText variant="bodyStrong" style={{ color: p.fg }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.5 },
});
