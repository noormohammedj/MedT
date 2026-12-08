import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DEMO_RATES, formatRange, type PriceRange, type SupportedCurrency } from '@medt/shared';
import { formatDate } from '@/lib/format';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { SourceLabel } from './SourceLabel';

export function PriceRangeCard({ range, currency }: { range: PriceRange; currency: SupportedCurrency }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          {range.label}
        </AppText>
        <SourceLabel source={range.source} />
      </View>
      <AppText variant="title">{formatRange(range.min, range.max, 'INR')}</AppText>
      {currency !== 'INR' ? (
        <AppText variant="small" tone="muted">
          ≈ {formatRange(range.min, range.max, currency)} · estimate using {DEMO_RATES.isDemo ? 'demo' : ''} rate of {DEMO_RATES.asOf}. You will be quoted and billed in INR.
        </AppText>
      ) : null}
      <List icon="checkmark-circle-outline" color={colors.success} title="Included" items={range.includes} />
      <List icon="close-circle-outline" color={colors.danger} title="Not included" items={range.excludes} />
      {range.unknowns.length ? <List icon="help-circle-outline" color={colors.warning} title="Not known until a clinician reviews" items={range.unknowns} /> : null}
      <AppText variant="caption" tone="subtle">
        Indicative only, not a quote. Last updated {formatDate(range.lastUpdated)}.
      </AppText>
    </View>
  );
}

function List({ icon, color, title, items }: { icon: keyof typeof Ionicons.glyphMap; color: string; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.list} accessible accessibilityLabel={`${title}: ${items.join('; ')}`}>
      <AppText variant="smallStrong">{title}</AppText>
      {items.map((item) => (
        <View key={item} style={styles.item}>
          <Ionicons name={icon} size={16} color={color} importantForAccessibility="no" style={{ marginTop: 2 }} />
          <AppText variant="small" tone="muted" style={{ flex: 1 }}>
            {item}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.sm },
  head: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  list: { gap: spacing.xs },
  item: { flexDirection: 'row', gap: spacing.sm },
});
