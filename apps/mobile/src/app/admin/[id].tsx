import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  allowedListingActions,
  fieldErrors,
  LISTING_ACTION_LABELS,
  LISTING_REASON_LABELS,
  LISTING_STATUS_LABELS,
  listingChangeSchema,
  type AdminHospitalDetail,
  type ListingAction,
  type ListingReason,
} from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChipGroup } from '@/components/ChipGroup';
import { DemoBanner } from '@/components/DemoBanner';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { ErrorState, LoadingState, Notice } from '@/components/States';
import { Tag } from '@/components/Tag';
import { TextField } from '@/components/TextField';
import { messageFor, RepositoryError } from '@/data/errors';
import { AdminGate } from '@/features/admin/AdminGate';
import { ACTION_CONSEQUENCE, ACTION_REASONS, NEGATIVE, STATUS_TONE } from '@/features/admin/listingUi';
import { useAsync } from '@/hooks/useAsync';
import { cityName, formatDate } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';

export default function AdminHospitalScreen() {
  return (
    <AdminGate>
      <Detail />
    </AdminGate>
  );
}

function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo } = useApp();
  const state = useAsync(() => repo.adminGetHospital(id), [repo, id]);
  const [done, setDone] = useState<string | null>(null);

  if (state.status === 'loading' && !state.data) {
    return (
      <Screen>
        <LoadingState label="Loading listing" rows={4} />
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
  const d = state.data;
  const { hospital, listing, signals } = d;

  return (
    <Screen>
      <View style={styles.card}>
        <View style={styles.between}>
          <AppText variant="title" style={{ flex: 1 }}>
            {hospital.name}
          </AppText>
          <Tag label={LISTING_STATUS_LABELS[listing.status]} tone={STATUS_TONE[listing.status]} />
        </View>
        <AppText tone="muted">
          {cityName(hospital.cityId)} · Last change {formatDate(listing.updatedAt)}
        </AppText>
        {hospital.isDemo ? <DemoBanner compact /> : null}
      </View>

      {done ? <Notice tone="success" title="Listing updated" body={done} /> : null}

      <Section card title="Performance signals" subtitle="Prompts for the team to look closer. They never change a listing on their own.">
        <View style={styles.grid}>
          <Stat label="Average rating" value={signals.averageRating === null ? '—' : `${signals.averageRating} / 5`} />
          <Stat label="Published reviews" value={String(signals.reviewCount)} />
          <Stat label="Rated 2★ or lower" value={String(signals.lowRatingCount)} />
          <Stat label="Review reports" value={String(signals.reportCount)} />
          <Stat label="Typical reply" value={`~${signals.typicalResponseHours} h`} />
          <Stat label="Open inquiries" value={String(signals.openInquiries)} />
        </View>
        {signals.flags.length === 0 ? (
          <View style={styles.flagOk}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} importantForAccessibility="no" />
            <AppText variant="small" style={{ color: colors.success }}>No warnings</AppText>
          </View>
        ) : (
          signals.flags.map((f) => (
            <View key={f} style={styles.flag}>
              <Ionicons name="warning" size={16} color={colors.warning} importantForAccessibility="no" />
              <AppText variant="small" style={{ color: colors.warning, flex: 1 }}>
                {f}
              </AppText>
            </View>
          ))
        )}
      </Section>

      <Section card title="Recent patient reviews" subtitle="Published reviews only. Reviewer contact details are never shown here.">
        {d.reviews.length === 0 ? (
          <AppText tone="muted">No published reviews.</AppText>
        ) : (
          d.reviews.slice(0, 5).map((r) => (
            <View key={r.id} style={styles.review}>
              <AppText variant="bodyStrong">
                {'★'.repeat(r.rating)}
                {'☆'.repeat(5 - r.rating)} {r.title}
              </AppText>
              <AppText variant="small" tone="muted" numberOfLines={3}>
                {r.body}
              </AppText>
              <AppText variant="caption" tone="subtle">
                {r.visitMonth} · {r.visitConfirmed ? 'Visit confirmed' : 'Visit not confirmed'}
              </AppText>
            </View>
          ))
        )}
      </Section>

      <Decision detail={d} onDone={(msg) => { setDone(msg); state.reload(); }} />

      <Section card title="Listing history">
        {[...listing.history].reverse().map((h, i) => (
          <View key={i} style={styles.history}>
            <AppText variant="smallStrong">
              {h.action === 'applied' ? 'Hospital applied' : LISTING_ACTION_LABELS[h.action]} → {LISTING_STATUS_LABELS[h.toStatus]}
            </AppText>
            <AppText variant="caption" tone="subtle">
              {formatDate(h.at)} · {h.actorId === 'system' ? 'System' : 'Listings team'}
              {h.reason ? ` · ${LISTING_REASON_LABELS[h.reason]}` : ''}
            </AppText>
            {h.note ? <AppText variant="small" tone="muted">{h.note}</AppText> : null}
          </View>
        ))}
      </Section>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="heading">{value}</AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function Decision({ detail, onDone }: { detail: AdminHospitalDetail; onDone: (message: string) => void }) {
  const { repo } = useApp();
  const actions = allowedListingActions(detail.listing.status);
  const [action, setAction] = useState<ListingAction | undefined>();
  const [reason, setReason] = useState<ListingReason | undefined>();
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ title: string; body: string } | null>(null);

  if (actions.length === 0) {
    return (
      <Section card title="Decision">
        <AppText tone="muted">This hospital was removed. It must apply again to be listed.</AppText>
      </Section>
    );
  }

  const choose = (a: ListingAction | undefined) => {
    setAction(a);
    setReason(undefined);
    setErrors({});
    setFailure(null);
  };

  const confirm = async () => {
    if (!action) return;
    const input = { action, reason: reason as ListingReason, note };
    const parsed = listingChangeSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      const row = await repo.adminChangeListing(detail.hospital.id, input);
      onDone(`${detail.hospital.name} is now ${LISTING_STATUS_LABELS[row.listing.status].toLowerCase()}.`);
      choose(undefined);
      setNote('');
    } catch (e) {
      if (e instanceof RepositoryError && e.fields) setErrors(e.fields);
      setFailure(messageFor(e));
    } finally {
      setBusy(false);
    }
  };

  const negative = action ? NEGATIVE.includes(action) : false;

  return (
    <Section card title="Decision" subtitle={`Currently ${LISTING_STATUS_LABELS[detail.listing.status].toLowerCase()}.`}>
      <ChipGroup<ListingAction>
        label="What do you want to do?"
        options={actions.map((a) => ({ value: a, label: LISTING_ACTION_LABELS[a] }))}
        value={action}
        onChange={choose}
      />
      {action ? (
        <>
          <View style={[styles.consequence, negative && { backgroundColor: colors.dangerSoft }]}>
            <AppText variant="small" style={{ color: negative ? colors.danger : colors.inkMuted }}>
              {ACTION_CONSEQUENCE[action]}
            </AppText>
          </View>
          <ChipGroup<ListingReason>
            label="Reason"
            options={ACTION_REASONS[action].map((r) => ({ value: r, label: LISTING_REASON_LABELS[r] }))}
            value={reason}
            onChange={setReason}
            error={errors.reason}
          />
          <TextField
            label={negative ? 'Note for the team' : 'Note for the team (optional)'}
            why="Kept in the listing history. Describe what you saw; do not include patient names or health details."
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={500}
            maxLengthCounter={500}
            error={errors.note}
          />
          {failure ? <Notice tone="danger" title={failure.title} body={failure.body} /> : null}
          <Button
            label={`Confirm: ${LISTING_ACTION_LABELS[action]}`}
            variant={negative ? 'danger' : 'primary'}
            onPress={confirm}
            loading={busy}
            disabled={!reason}
            fullWidth
          />
        </>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm, ...shadow.raised },
  between: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: { flexBasis: '30%', flexGrow: 1, backgroundColor: colors.surfaceSunken, borderRadius: radii.md, padding: spacing.md, gap: spacing.xxs },
  flag: { flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start', backgroundColor: colors.warningSoft, padding: spacing.sm, borderRadius: radii.md },
  flagOk: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  review: { gap: spacing.xxs, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  history: { gap: spacing.xxs, paddingVertical: spacing.xs },
  consequence: { backgroundColor: colors.surfaceSunken, padding: spacing.md, borderRadius: radii.md },
});
