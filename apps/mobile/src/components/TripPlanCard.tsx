import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import { convertFromInr, formatMoney, tripEstimateFor, type Hospital, type SupportedCurrency } from '@medt/shared';
import { colors, radii, shadow, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { Tag } from './Tag';

/**
 * "Plan your trip": care plus stay, pickup and visa help in one place.
 * Every number here is a planning estimate, never a quote or a booking.
 */
export function TripPlanCard({
  hospital,
  currency,
  onAsk,
}: {
  hospital: Hospital;
  currency: SupportedCurrency;
  onAsk: () => void;
}) {
  const est = tripEstimateFor(hospital.cityId);
  const careFrom = hospital.priceRanges.length ? Math.min(...hospital.priceRanges.map((r) => r.min)) : null;
  const offersVisaLetter = hospital.services.some((s) => /visa/i.test(s.name));
  const offersPickup = hospital.facilities.includes('airport_pickup') || hospital.services.some((s) => /airport/i.test(s.name));

  const range = (r: { min: number; max: number }) => {
    const inr = `${formatMoney(r.min, 'INR')} – ${formatMoney(r.max, 'INR')}`;
    if (currency === 'INR') return inr;
    return `${inr} (≈ ${formatMoney(convertFromInr(r.min, currency), currency)} – ${formatMoney(convertFromInr(r.max, currency), currency)})`;
  };

  return (
    <View style={styles.card} accessibilityLabel="Plan your trip">
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="airplane" size={20} color={colors.inkInverse} importantForAccessibility="no" />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="heading">Plan your trip</AppText>
          <AppText variant="small" tone="subtle">
            Care, stay and travel help in one inquiry.
          </AppText>
        </View>
        <Tag label="Estimates" tone="accent" />
      </View>

      <Row
        icon="medkit"
        title="Care"
        value={careFrom !== null ? `From ${formatMoney(careFrom, 'INR')}` : 'Ask for prices'}
        note="Hospital's indicative range. Final cost depends on clinicians' advice."
      />
      {est ? (
        <>
          <Row icon="bed" title="Stay near the hospital" value={`${range(est.stayPerNightInr)} / night`} note="Typical hotel or serviced apartment in the area (demo estimate)." />
          <Row
            icon="car"
            title={`Airport pickup from ${est.nearestAirport}`}
            value={range(est.airportPickupInr)}
            note={offersPickup ? 'The hospital lists airport pickup. Price is quoted by them.' : 'A coordinator can suggest options (demo estimate).'}
          />
        </>
      ) : null}
      <Row
        icon="document-text"
        title="Medical visa letter"
        value={offersVisaLetter ? 'Hospital can issue' : 'Ask the hospital'}
        note="Issued only after a consultation is proposed. MedT does not process visas."
      />

      <AppText variant="caption" tone="subtle">
        Planning estimates for a fictional demo. Not quotes, and nothing is booked or paid through MedT in this pilot.
      </AppText>
      <Button label="Ask about care and travel" variant="secondary" icon="chatbubbles-outline" onPress={onAsk} fullWidth />
    </View>
  );
}

function Row({ icon, title, value, note }: { icon: keyof typeof Ionicons.glyphMap; title: string; value: string; note: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${title}: ${value}. ${note}`}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} importantForAccessibility="no" />
      </View>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="small" style={{ color: colors.accent, fontWeight: '700' }}>
          {value}
        </AppText>
        <AppText variant="caption" tone="subtle">
          {note}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.lg, borderWidth: 2, borderColor: colors.primarySoft, ...shadow.card },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  rowIcon: { width: 36, height: 36, borderRadius: radii.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
