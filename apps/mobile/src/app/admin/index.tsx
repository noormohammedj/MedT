import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LISTING_STATUS_LABELS, type AdminHospitalRow, type ListingStatus } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { ChipGroup } from '@/components/ChipGroup';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/States';
import { Tag } from '@/components/Tag';
import { messageFor } from '@/data/errors';
import { AdminGate } from '@/features/admin/AdminGate';
import { STATUS_TONE } from '@/features/admin/listingUi';
import { useAsync } from '@/hooks/useAsync';
import { cityName } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';

type Filter = 'pending_review' | 'listed' | 'suspended' | 'closed';
const FILTER_STATUSES: Record<Filter, ListingStatus[]> = {
  pending_review: ['pending_review'],
  listed: ['listed'],
  suspended: ['suspended'],
  closed: ['removed', 'rejected'],
};

export default function AdminHome() {
  return (
    <AdminGate>
      <AdminList />
    </AdminGate>
  );
}

function AdminList() {
  const { repo } = useApp();
  const state = useAsync(() => repo.adminListHospitals(), [repo]);
  const [filter, setFilter] = useState<Filter>('pending_review');

  if (state.status === 'loading' && !state.data) {
    return (
      <Screen>
        <LoadingState label="Loading listings" rows={4} />
      </Screen>
    );
  }
  if (state.status === 'error' || !state.data) {
    return (
      <Screen>
        <ErrorState {...messageFor(state.error)} onAction={state.reload} />
      </Screen>
    );
  }

  const rows = state.data;
  const count = (f: Filter) => rows.filter((r) => FILTER_STATUSES[f].includes(r.listing.status)).length;
  const flagged = rows.filter((r) => r.listing.status === 'listed' && r.signals.flags.length >= 2).length;
  const visible = rows
    .filter((r) => FILTER_STATUSES[filter].includes(r.listing.status))
    .sort((a, b) => b.signals.flags.length - a.signals.flags.length);

  return (
    <Screen>
      <View style={styles.summary}>
        <Metric label="Needs review" value={count('pending_review')} />
        <Metric label="Listed" value={count('listed')} />
        <Metric label="Listed with warnings" value={flagged} warn={flagged > 0} />
      </View>
      <Notice tone="info" title="Decisions here change what patients see" body="Every change needs a reason and is recorded with your account and the time. Signals are prompts to look closer, not automatic decisions." />
      <ChipGroup<Filter>
        options={[
          { value: 'pending_review', label: `Needs review (${count('pending_review')})` },
          { value: 'listed', label: `Listed (${count('listed')})` },
          { value: 'suspended', label: `Suspended (${count('suspended')})` },
          { value: 'closed', label: `Removed or not approved (${count('closed')})` },
        ]}
        value={filter}
        onChange={(f) => f && setFilter(f)}
        scroll
      />
      {visible.length === 0 ? (
        <EmptyState icon="checkmark-done-outline" title="Nothing here" body="No hospitals are in this group right now." />
      ) : (
        visible.map((row) => <Row key={row.hospital.id} row={row} />)
      )}
    </Screen>
  );
}

function Metric({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <View style={[styles.metric, warn && { backgroundColor: colors.warningSoft }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="title" style={warn ? { color: colors.warning } : undefined}>
        {value}
      </AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function Row({ row }: { row: AdminHospitalRow }) {
  const { hospital, listing, signals } = row;
  const rating = signals.averageRating === null ? 'No reviews' : `★ ${signals.averageRating} (${signals.reviewCount})`;
  return (
    <Pressable
      onPress={() => router.push(`/admin/${hospital.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${hospital.name}, ${LISTING_STATUS_LABELS[listing.status]}, ${signals.flags.length} warnings. Open listing.`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.between}>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          {hospital.name}
        </AppText>
        <Tag label={LISTING_STATUS_LABELS[listing.status]} tone={STATUS_TONE[listing.status]} />
      </View>
      <AppText variant="small" tone="muted">
        {cityName(hospital.cityId)} · {rating} · replies ~{signals.typicalResponseHours}h · {signals.openInquiries} open inquiries
      </AppText>
      {signals.flags.length ? (
        <View style={styles.flag}>
          <Ionicons name="warning" size={16} color={colors.warning} importantForAccessibility="no" />
          <AppText variant="small" style={{ color: colors.warning, flex: 1 }}>
            {signals.flags.length === 1 ? signals.flags[0] : `${signals.flags.length} warnings: ${signals.flags[0]}`}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', gap: spacing.sm },
  metric: { flex: 1, backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.md, gap: spacing.xxs, ...shadow.card },
  row: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm, ...shadow.card },
  between: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  flag: { flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start', backgroundColor: colors.warningSoft, padding: spacing.sm, borderRadius: radii.md },
});
