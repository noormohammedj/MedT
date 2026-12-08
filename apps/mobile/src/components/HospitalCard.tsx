import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { convertFromInr, formatMoney, type Hospital } from '@medt/shared';
import { cityName } from '@/lib/format';
import { FACILITY_ICONS, FACILITY_SHORT } from '@/lib/icons';
import { useApp } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { HospitalImage, initialsOf } from './ImagePlaceholder';
import { RatingBadge } from './RatingBadge';
import { SaveButton } from './SaveButton';
import { Tag } from './Tag';
import { VerificationBadge } from './VerificationBadge';

interface Props {
  hospital: Hospital;
  specialtyId?: string;
  onPress: () => void;
}

/**
 * Image-led comparison card. Shows the indicative starting price for the
 * searched specialty and always names what is not included.
 */
export function HospitalCard({ hospital, specialtyId, onPress }: Props) {
  const { displayCurrency } = useApp();
  const ranges = hospital.priceRanges.filter((r) => !specialtyId || r.specialtyId === specialtyId);
  const cheapest = ranges.slice().sort((a, b) => a.min - b.min)[0];

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${hospital.name}, ${cityName(hospital.cityId)}. Open hospital profile.`}
        style={({ pressed }) => [pressed && { opacity: 0.92 }]}
      >
        <View>
          <HospitalImage asset={hospital.photos[0]} height={150} seed={hospital.id} label={initialsOf(hospital.name)} rounded={false} />
          <View style={styles.badgeOverlay}>
            <VerificationBadge status={hospital.verification.status} isDemo={hospital.isDemo} solid />
          </View>
        </View>

        <View style={styles.body}>
          <View style={{ gap: 2, paddingRight: 8 }}>
            <AppText variant="heading" numberOfLines={2}>
              {hospital.name}
            </AppText>
            <View style={styles.loc}>
              <Ionicons name="location" size={13} color={colors.primary} importantForAccessibility="no" />
              <AppText variant="small" tone="muted">
                {hospital.area.replace(' (fictional location)', '')}, {cityName(hospital.cityId)}
              </AppText>
            </View>
          </View>

          <View style={styles.between}>
            <RatingBadge average={hospital.ratingSummary.average} count={hospital.ratingSummary.count} />
            <AppText variant="caption" tone="subtle" style={{ textAlign: 'right' }}>
              Replies in ~{hospital.typicalResponseHours}h{'\n'}(hospital-reported)
            </AppText>
          </View>

          <View style={styles.tags}>
            {hospital.facilities.slice(0, 3).map((f) => (
              <Tag key={f} label={FACILITY_SHORT[f]} icon={FACILITY_ICONS[f]} />
            ))}
            {hospital.facilities.length > 3 ? <Tag label={`+${hospital.facilities.length - 3}`} /> : null}
          </View>

          <View style={styles.divider} />

          {cheapest ? (
            <View style={styles.priceRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" tone="subtle" numberOfLines={2}>
                  {cheapest.label}
                </AppText>
                {cheapest.excludes.length ? (
                  <AppText variant="caption" tone="muted" numberOfLines={2}>
                    Not included: {cheapest.excludes[0]}
                    {cheapest.excludes.length > 1 ? ` +${cheapest.excludes.length - 1} more` : ''}
                  </AppText>
                ) : null}
              </View>
              <View style={styles.price} accessible accessibilityLabel={`Indicative price from ${formatMoney(cheapest.min, 'INR')}`}>
                <AppText variant="caption" tone="subtle">
                  Indicative from
                </AppText>
                <AppText variant="price" tone="accent">
                  {formatMoney(cheapest.min, 'INR')}
                </AppText>
                {displayCurrency !== 'INR' ? (
                  <AppText variant="caption" tone="muted">
                    ≈ {formatMoney(convertFromInr(cheapest.min, displayCurrency), displayCurrency)} est.
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : (
            <AppText variant="small" tone="muted">
              No published price for this specialty. Ask in your inquiry.
            </AppText>
          )}
        </View>
      </Pressable>
      <View style={styles.save}>
        <SaveButton hospitalId={hospital.id} hospitalName={hospital.name} floating />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, overflow: 'hidden', ...shadow.card },
  badgeOverlay: { position: 'absolute', left: spacing.sm, top: spacing.sm },
  body: { padding: spacing.md, gap: spacing.sm },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  price: { alignItems: 'flex-end' },
  save: { position: 'absolute', right: spacing.sm, top: spacing.sm },
});
