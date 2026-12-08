import { StyleSheet, View } from 'react-native';
import { STATUS_LABELS, type TimelineEvent } from '@medt/shared';
import { formatDateTime } from '@/lib/format';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

function describe(e: TimelineEvent): string {
  switch (e.type) {
    case 'created':
      return 'Inquiry created';
    case 'consent_recorded':
      return 'Consent recorded';
    case 'shared':
      return 'Shared';
    case 'status_changed':
      return `${e.fromStatus ? STATUS_LABELS[e.fromStatus] : ''} → ${e.toStatus ? STATUS_LABELS[e.toStatus] : ''}`;
    case 'note':
      return 'Update';
  }
}

/** Timestamped activity history, newest first, showing who made each change. */
export function Timeline({ events, timeZone }: { events: TimelineEvent[]; timeZone: string }) {
  const sorted = [...events].reverse();
  return (
    <View style={styles.wrap} accessibilityRole="list">
      {sorted.map((e, i) => (
        <View key={e.id} style={styles.item} accessible accessibilityLabel={`${describe(e)}. By ${e.actor.displayLabel}. ${formatDateTime(e.at, timeZone)}. ${e.note ?? ''}`}>
          <View style={styles.rail}>
            <View style={[styles.dot, i === 0 && styles.dotActive]} />
            {i < sorted.length - 1 ? <View style={styles.line} /> : null}
          </View>
          <View style={styles.body}>
            <AppText variant="smallStrong">{describe(e)}</AppText>
            <AppText variant="small" tone="subtle">
              {e.actor.displayLabel} · {formatDateTime(e.at, timeZone)}
            </AppText>
            {e.note ? <AppText variant="small" tone="muted">{e.note}</AppText> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  item: { flexDirection: 'row', gap: spacing.md },
  rail: { alignItems: 'center', width: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.borderStrong, marginTop: 5 },
  dotActive: { backgroundColor: colors.primary },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  body: { flex: 1, gap: 2, paddingBottom: spacing.lg },
});
