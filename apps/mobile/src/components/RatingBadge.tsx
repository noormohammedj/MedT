import { StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export function ratingWord(avg: number): string {
  if (avg >= 4.5) return 'Excellent';
  if (avg >= 4) return 'Very good';
  if (avg >= 3.5) return 'Good';
  return 'Mixed';
}

/** Score box + word + count. Ratings come only from patient reviews. */
export function RatingBadge({ average, count, size = 'md' }: { average: number | null; count: number; size?: 'md' | 'lg' }) {
  if (average === null || count === 0) {
    return (
      <AppText variant="small" tone="subtle">
        No patient reviews yet
      </AppText>
    );
  }
  const big = size === 'lg';
  return (
    <View style={styles.row} accessible accessibilityLabel={`Patient rating ${average.toFixed(1)} out of 5, ${ratingWord(average)}, from ${count} review${count === 1 ? '' : 's'}`}>
      <View style={[styles.score, big && styles.scoreLg]}>
        <AppText variant={big ? 'heading' : 'smallStrong'} tone="inverse">
          {average.toFixed(1)}
        </AppText>
      </View>
      <View>
        <AppText variant={big ? 'bodyStrong' : 'smallStrong'} tone="primary">
          {ratingWord(average)}
        </AppText>
        <AppText variant="caption" tone="subtle">
          {count} patient review{count === 1 ? '' : 's'}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  score: { backgroundColor: colors.primary, borderRadius: radii.sm, borderBottomLeftRadius: 0, paddingHorizontal: 7, paddingVertical: 3, minWidth: 36, alignItems: 'center' },
  scoreLg: { paddingHorizontal: 10, paddingVertical: 6, minWidth: 48 },
});
