import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { convertFromInr, FACILITY_LABELS, formatMoney, type Review } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipGroup } from '@/components/ChipGroup';
import { DemoBanner } from '@/components/DemoBanner';
import { HospitalImage, initialsOf } from '@/components/ImagePlaceholder';
import { RatingBadge } from '@/components/RatingBadge';
import { Tag } from '@/components/Tag';
import { TripPlanCard } from '@/components/TripPlanCard';
import { FACILITY_ICONS, FACILITY_SHORT, SPECIALTY_ICONS } from '@/lib/icons';
import { PriceRangeCard } from '@/components/PriceRangeCard';
import { SaveButton } from '@/components/SaveButton';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SourceLabel } from '@/components/SourceLabel';
import { ErrorState, LoadingState, Notice } from '@/components/States';
import { VerificationBadge } from '@/components/VerificationBadge';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { cityName, formatDate, formatMonth, specialtyName } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';

export default function HospitalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo, displayCurrency } = useApp();
  const state = useAsync(() => repo.getHospital(id), [repo, id]);
  const width = Math.min(useWindowDimensions().width, 720);

  if (state.status === 'loading' && !state.data) {
    return (
      <Screen>
        <LoadingState label="Loading hospital" rows={4} />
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

  const { hospital: h, reviews } = state.data;
  const providedBy = { medt: 'MedT coordination', hospital: 'Hospital', third_party: 'Third party' } as const;

  const from = h.priceRanges.length ? Math.min(...h.priceRanges.map((r) => r.min)) : null;

  return (
    <Screen
      footer={
        <View style={styles.footer}>
          <View style={{ flex: 1 }}>
            {from !== null ? (
              <>
                <AppText variant="caption" tone="subtle">Indicative from</AppText>
                <AppText variant="price" tone="accent">{formatMoney(from, 'INR')}</AppText>
                {displayCurrency !== 'INR' ? (
                  <AppText variant="caption" tone="muted">≈ {formatMoney(convertFromInr(from, displayCurrency), displayCurrency)} est.</AppText>
                ) : null}
              </>
            ) : (
              <AppText variant="small" tone="muted">Ask for prices</AppText>
            )}
          </View>
          <Button
            label="Ask for a consultation"
            variant="cta"
            onPress={() => router.push({ pathname: '/request', params: { hospitalIds: h.id } })}
            style={{ flex: 1.4 }}
            accessibilityHint="Opens a short inquiry form. This does not book an appointment."
          />
        </View>
      }
    >
      <Stack.Screen options={{ title: '', headerRight: () => <SaveButton hospitalId={h.id} hospitalName={h.name} /> }} />

      <View style={styles.hero}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {h.photos.map((p, i) => (
            <HospitalImage key={i} asset={p} height={260} width={width} seed={i === 0 ? h.id : `${h.id}-${i}`} label={initialsOf(h.name)} rounded={false} noteOnTop />
          ))}
        </ScrollView>
        <View style={styles.photoCount}>
          <Ionicons name="images-outline" size={12} color={colors.inkInverse} importantForAccessibility="no" />
          <AppText variant="caption" tone="inverse">{h.photos.length} photo slot{h.photos.length === 1 ? '' : 's'}</AppText>
        </View>
      </View>

      <Card style={styles.summary}>
        <AppText variant="title">{h.name}</AppText>
        <View style={styles.row}>
          <Ionicons name="location-outline" size={16} color={colors.inkSubtle} importantForAccessibility="no" />
          <AppText tone="muted" style={{ flex: 1 }}>
            {h.area}, {cityName(h.cityId)}
          </AppText>
        </View>
        <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
          <RatingBadge average={h.ratingSummary.average} count={h.ratingSummary.count} size="lg" />
          <VerificationBadge status={h.verification.status} isDemo={h.isDemo} />
        </View>
        <AppText variant="small" tone="subtle">
          {h.verification.note}
          {h.verification.checkedOn ? ` Last checked ${formatDate(h.verification.checkedOn)}.` : ''}
        </AppText>
        <View style={styles.wrap}>
          {h.facilities.slice(0, 4).map((f) => (
            <Tag key={f} label={FACILITY_SHORT[f]} icon={FACILITY_ICONS[f]} />
          ))}
        </View>
      </Card>

      {h.isDemo ? <DemoBanner compact /> : null}

      <Section card title="Overview" right={<SourceLabel source="hospital_provided" />}>
        <AppText>{h.overview}</AppText>
        <View style={styles.wrap}>
          {h.specialtyIds.map((s) => (
            <Tag key={s} label={specialtyName(s)} icon={SPECIALTY_ICONS[s]} tone="primary" />
          ))}
        </View>
      </Section>

      <TripPlanCard
        hospital={h}
        currency={displayCurrency}
        onAsk={() => router.push({ pathname: '/request', params: { hospitalIds: h.id, tripHelp: 'stay_near_hospital,airport_pickup,visa_letter' } })}
      />

      <Section
        title="Indicative prices"
        subtitle="Ranges are not quotes. Your final cost depends on what clinicians recommend after reviewing your case."
      >
        {h.priceRanges.length === 0 ? (
          <AppText tone="muted">No prices published. Ask in your inquiry.</AppText>
        ) : (
          h.priceRanges.map((r) => <PriceRangeCard key={r.id} range={r} currency={displayCurrency} />)
        )}
      </Section>

      <Section card title="Doctors" subtitle="Profiles are provided by the hospital." right={<SourceLabel source="hospital_provided" />}>
        {h.doctors.map((d) => (
          <View key={d.id} style={styles.item}>
            <AppText variant="bodyStrong">{d.name}</AppText>
            <AppText variant="small" tone="muted">
              {specialtyName(d.specialtyId)} · Speaks {d.languages.join(', ')}
            </AppText>
            <AppText variant="small" tone="subtle">
              {d.qualificationsSummary}
            </AppText>
          </View>
        ))}
      </Section>

      <Section card title="Facilities and languages" right={<SourceLabel source="hospital_provided" />}>
        {h.facilities.map((f) => (
          <View key={f} style={styles.row}>
            <Ionicons name={FACILITY_ICONS[f]} size={18} color={colors.primary} importantForAccessibility="no" />
            <AppText>{FACILITY_LABELS[f]}</AppText>
          </View>
        ))}
        <AppText tone="muted">Languages: {h.languages.join(', ')}</AppText>
      </Section>

      <Section card title="Accreditations">
        {h.accreditations.length === 0 ? (
          <AppText tone="muted">None listed.</AppText>
        ) : (
          h.accreditations.map((a) => (
            <View key={a.name} style={{ gap: spacing.xs }}>
              <AppText>{a.name}</AppText>
              <AppText variant="small" tone="subtle">
                {a.checkedByMedtOn ? `Certificate seen by MedT on ${formatDate(a.checkedByMedtOn)}${h.isDemo ? ' (demo illustration)' : ''}.` : 'Reported by the hospital; not checked by MedT.'}
              </AppText>
            </View>
          ))
        )}
      </Section>

      <Section card title="Travel and coordination services">
        {h.services.map((s) => (
          <View key={s.id} style={styles.item}>
            <View style={styles.between}>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>
                {s.name}
              </AppText>
              <AppText variant="caption" tone="subtle">
                {providedBy[s.providedBy].toUpperCase()}
              </AppText>
            </View>
            <AppText variant="small" tone="muted">
              {s.description}
            </AppText>
            <AppText variant="small">Pricing: {s.pricing}</AppText>
          </View>
        ))}
      </Section>

      <ReviewsSection reviews={reviews} average={h.ratingSummary.average} />

      <Card style={{ backgroundColor: colors.surfaceSunken }}>
        <AppText variant="small" tone="muted">
          MedT shares information to help you compare and ask questions. It does not diagnose, recommend treatment or promise outcomes. Always
          discuss medical decisions with a licensed clinician.
        </AppText>
      </Card>
    </Screen>
  );
}

const REPORT_REASONS = [
  { value: 'personal_information' as const, label: 'Shares personal information' },
  { value: 'medical_claim' as const, label: 'Misleading medical claim' },
  { value: 'offensive' as const, label: 'Offensive' },
  { value: 'spam' as const, label: 'Spam' },
];

function ReviewsSection({ reviews, average }: { reviews: Review[]; average: number | null }) {
  return (
    <Section
      title="Patient reviews"
      subtitle={average !== null ? `Average ${average.toFixed(1)} of 5 from ${reviews.length}. Reviews are personal experiences, not medical advice.` : 'No reviews yet.'}
      right={<SourceLabel source="patient_review" />}
    >
      {reviews.map((r) => (
        <ReviewCard key={r.id} review={r} />
      ))}
    </Section>
  );
}

function ReviewCard({ review: r }: { review: Review }) {
  const { repo } = useApp();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<(typeof REPORT_REASONS)[number]['value']>();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const send = async () => {
    if (!reason) return;
    setStatus('sending');
    try {
      await repo.reportReview(r.id, { reason });
      setStatus('sent');
      setReporting(false);
    } catch {
      setStatus('error');
    }
  };

  return (
    <Card>
      <View style={styles.between}>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          {r.title}
        </AppText>
        <AppText variant="smallStrong" accessibilityLabel={`Rated ${r.rating} out of 5`}>
          {'★'.repeat(r.rating)}
          <AppText variant="smallStrong" tone="subtle">
            {'★'.repeat(5 - r.rating)}
          </AppText>
        </AppText>
      </View>
      <AppText variant="small" tone="subtle">
        {r.authorDisplayName} · {r.authorCountry} · {specialtyName(r.specialtyId)} · {formatMonth(r.visitMonth)}
      </AppText>
      <AppText variant="small" tone={r.visitConfirmed ? 'primary' : 'subtle'}>
        {r.visitConfirmed ? 'Visit matched to a MedT inquiry' : 'Visit not confirmed by MedT'}
        {r.isDemo ? ' (fictional review)' : ''}
      </AppText>
      <AppText>{r.body}</AppText>
      {status === 'sent' ? (
        <Notice tone="success" title="Thanks. A moderator will review this." />
      ) : reporting ? (
        <View style={{ gap: spacing.sm }}>
          <ChipGroup label="Why are you reporting this review?" options={REPORT_REASONS} value={reason} onChange={setReason} />
          {status === 'error' ? <Notice tone="danger" title="Couldn't send the report. Please try again." /> : null}
          <View style={styles.footer}>
            <Button label="Cancel" variant="ghost" onPress={() => setReporting(false)} />
            <Button label="Send report" variant="secondary" disabled={!reason} loading={status === 'sending'} onPress={send} />
          </View>
        </View>
      ) : (
        <Button label="Report" variant="ghost" icon="flag-outline" onPress={() => setReporting(true)} style={{ alignSelf: 'flex-start', paddingHorizontal: spacing.sm }} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { marginHorizontal: -spacing.lg, marginTop: -spacing.lg, marginBottom: -48 },
  photoCount: { position: 'absolute', right: spacing.md, bottom: 60, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill },
  summary: { gap: spacing.sm, borderRadius: radii.xl, padding: spacing.xl, ...shadow.raised },
  item: { backgroundColor: colors.bg, borderRadius: radii.md, padding: spacing.md, gap: spacing.xs },
  footer: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  between: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tag: { backgroundColor: colors.surfaceSunken, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
});

