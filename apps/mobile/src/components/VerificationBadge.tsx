import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { VerificationStatus } from '@medt/shared';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

const MAP: Record<VerificationStatus, { label: string; icon: keyof typeof Ionicons.glyphMap; fg: string; bg: string }> = {
  verified: { label: 'Verified by MedT', icon: 'shield-checkmark', fg: colors.success, bg: colors.successSoft },
  in_review: { label: 'Verification in review', icon: 'time-outline', fg: colors.warning, bg: colors.warningSoft },
  not_verified: { label: 'Not verified', icon: 'alert-circle-outline', fg: colors.inkMuted, bg: colors.surface },
};

/**
 * Demo listings append "(demo)" so a fictional hospital never appears
 * genuinely verified.
 */
export function VerificationBadge({ status, isDemo, solid }: { status: VerificationStatus; isDemo: boolean; solid?: boolean }) {
  const v = MAP[status];
  const label = isDemo ? `${v.label} (demo)` : v.label;
  return (
    <View style={[styles.wrap, { backgroundColor: v.bg }, solid && styles.solid]} accessible accessibilityLabel={label}>
      <Ionicons name={v.icon} size={14} color={v.fg} importantForAccessibility="no" />
      <AppText variant="caption" style={{ color: v.fg }}>
        {label}
      </AppText>
    </View>
  );
}

export function verificationLabel(status: VerificationStatus): string {
  return MAP[status].label;
}

const styles = StyleSheet.create({
  solid: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill },
});
