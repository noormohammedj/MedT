import { Pressable, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityHint?: string;
  /** Use "radio" inside single-choice groups. */
  role?: 'checkbox' | 'radio' | 'button';
}

export function Chip({ label, selected = false, onPress, icon, accessibilityHint, role = 'checkbox' }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={role === 'button' ? undefined : { checked: selected, selected }}
      hitSlop={6}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : styles.unselected,
        pressed && { opacity: 0.85 },
      ]}
    >
      {selected && role !== 'button' ? (
        <Ionicons name="checkmark" size={16} color={colors.inkInverse} importantForAccessibility="no" />
      ) : icon ? (
        <Ionicons name={icon} size={16} color={colors.primary} importantForAccessibility="no" />
      ) : null}
      <AppText variant="smallStrong" style={{ color: selected ? colors.inkInverse : colors.ink }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  unselected: { backgroundColor: colors.surface, borderColor: colors.borderStrong },
});
