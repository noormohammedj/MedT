import { StyleSheet, View } from 'react-native';
import { CLOSED_REASON_LABELS, STATUS_LABELS, STATUS_TONES, type ClosedReason, type InquiryStatus, type StatusTone } from '@medt/shared';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

const toneStyle: Record<StatusTone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceSunken, fg: colors.inkMuted },
  info: { bg: colors.infoSoft, fg: colors.info },
  attention: { bg: colors.warningSoft, fg: colors.warning },
  positive: { bg: colors.successSoft, fg: colors.success },
  muted: { bg: colors.surfaceSunken, fg: colors.inkSubtle },
};

export function StatusPill({ status, closedReason }: { status: InquiryStatus; closedReason?: ClosedReason }) {
  const t = toneStyle[STATUS_TONES[status]];
  const label = status === 'closed' && closedReason ? `Closed · ${CLOSED_REASON_LABELS[closedReason]}` : STATUS_LABELS[status];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]} accessible accessibilityLabel={`Status: ${label}`}>
      <View style={[styles.dot, { backgroundColor: t.fg }]} />
      <AppText variant="caption" style={{ color: t.fg }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
