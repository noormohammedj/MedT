import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii, spacing, touchTarget } from '@/theme/tokens';
import { AppText } from './AppText';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  error?: string;
  testID?: string;
}

export function Checkbox({ checked, onChange, label, description, error, testID }: CheckboxProps) {
  return (
    <View style={styles.wrap}>
      <Pressable
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        accessibilityHint={description}
        onPress={() => onChange(!checked)}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
      >
        <View style={[styles.box, checked && styles.boxChecked, !!error && !checked && styles.boxError]}>
          {checked ? <Ionicons name="checkmark" size={18} color={colors.inkInverse} importantForAccessibility="no" /> : null}
        </View>
        <View style={styles.text}>
          <AppText variant="bodyStrong">{label}</AppText>
          {description ? (
            <AppText variant="small" tone="muted">
              {description}
            </AppText>
          ) : null}
        </View>
      </Pressable>
      {error ? (
        <AppText variant="small" tone="danger" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md, minHeight: touchTarget, alignItems: 'flex-start', paddingVertical: spacing.xs },
  box: {
    width: 26,
    height: 26,
    marginTop: 1,
    borderRadius: radii.sm,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  boxError: { borderColor: colors.danger },
  text: { flex: 1, gap: spacing.xxs },
  error: { marginLeft: 26 + spacing.md },
});
