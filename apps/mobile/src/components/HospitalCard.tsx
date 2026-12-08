import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatRange, lowestPriceInr, type Hospital } from '@medt/shared';
import { cityName } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { HospitalImage } from './ImagePlaceholder';
import { SaveButton } from './SaveButton';
import { VerificationBadge } from './VerificationBadge';

interface Props {
  hospital: Hospital;
  specialtyId?: string;
  onPress: () => void;
}

/**
 * Comparison card. Shows the indicative range for the searched specialty,
 * and always one key exclusion so totals are not over-read.
 */
export function HospitalCard({ hospital, specialtyId, onPress }: Props) {
  const { displayCurrency } = useApp();
  const ranges = hospital.priceRanges.filter((r) => !specialtyId || r.specialtyId === specialtyId);
  const cheapest = ranges.slice().sort((a, b) => a.min - b.min)[0];
  const lowest = lowestPriceInr(hospital, specialtyId);
  const rating = hospital.ratingSummary;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${hospital.name}, ${cityName(hospital.cityId)}. Open hospital profile.`}
        style={({ pressed }) => [styles.press, pressed && { backgroundColor: colors.surfaceSunken }]}
      >
        <HospitalImage asset={hospital.photos[0]} height={120} />
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText variant="heading">{hospital.name}</AppText>
              <AppText variant="small" tone="subtle">
                {cityName(hospital.cityId)} · {hospital.area}
              </AppText>
            </View>
          </View>
          <VerificationBadge status={hospital.verification.status} isDemo={hospital.isDemo} />

          <View style={styles.metaRow}>
            <Meta icon="star-outline" text={rating.average !== null ? `${rating.average.toFixed(1)} from ${rating.count} patient review${rating.count === 1 ? '' : 's'}` : 'No patient reviews yet'} />
            <Meta icon="time-outline" text={`Usually replies in ~${hospital.typicalResponseHours} h (hospital-reported)`} />
            <Meta icon="language-outline" text={hospital.languages.join(', ')} />
          </View>

          {cheapest && lowest !== null ? (
            <View style={styles.price}>
              <AppText variant="caption" tone="subtle">
                INDICATIVE · {cheapest.label.toUpperCase()}
              </AppText>
              <AppText variant="bodyStrong">{formatRange(cheapest.min, cheapest.max, 'INR')}</AppText>
              {displayCurrency !== 'INR' ? (
                <AppText variant="small" tone="muted">
                  ≈ {formatRange(cheapest.min, cheapest.max, displayCurrency)} (estimate)
                </AppText>
              ) : null}
              {cheapest.excludes[0] ? (
                <AppText variant="small" tone="muted">
                  Not included: {cheapest.excludes.slice(0, 2).join(', ')}
                  {cheapest.excludes.length > 2 ? ` +${cheapest.excludes.length - 2} more` : ''}
                </AppText>
              ) : null}
            </View>
          ) : (
            <AppText variant="small" tone="muted">
              No published price range for this specialty. Ask the hospital in your inquiry.
            </AppText>
          )}
        </View>
      </Pressable>
      <View style={styles.save}>
        <SaveButton hospitalId={hospital.id} hospitalName={hospital.name} />
      </View>
    </View>
  );
}

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.meta}>
      <Ionicons name={icon} size={14} color={colors.inkSubtle} importantForAccessibility="no" />
      <AppText variant="small" tone="muted" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, overflow: 'hidden', ...shadow.card },
  press: { padding: spacing.md, gap: spacing.md },
  body: { gap: spacing.sm },
  titleRow: { flexDirection: 'row', gap: spacing.sm, paddingRight: 40 },
  metaRow: { gap: spacing.xs },
  meta: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  price: { backgroundColor: colors.bg, borderRadius: radii.md, padding: spacing.md, gap: spacing.xxs },
  save: { position: 'absolute', right: spacing.xs, top: 120 + spacing.md + spacing.xs },
});
