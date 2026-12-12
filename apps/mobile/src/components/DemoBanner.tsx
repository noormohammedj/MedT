import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

/** Shown wherever fictional seed data appears. */
export function DemoBanner({ compact }: { compact?: boolean }) {
  return (
    <View style={styles.wrap} accessible accessibilityLabel="Pilot demo. Hospitals, doctors, prices and reviews shown are fictional and not verified.">
      <Ionicons name="information-circle-outline" size={18} color={colors.inkSubtle} importantForAccessibility="no" />
      <AppText variant="small" tone="muted" style={{ flex: 1 }}>
        {compact
          ? 'Fictional demo listing. Nothing here is verified.'
          : 'Pilot demo: all hospitals, doctors, prices and reviews are fictional and have not been verified.'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
