import { ScrollView, StyleSheet, View } from 'react-native';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Chip } from './Chip';

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label?: string;
  helper?: string;
  error?: string;
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
  /** Allow tapping the selected chip again to clear. */
  allowClear?: boolean;
  scroll?: boolean;
  testID?: string;
}

/** Single-choice chip group, announced as a radio group to screen readers. */
export function ChipGroup<T extends string>({ label, helper, error, options, value, onChange, allowClear, scroll, testID }: Props<T>) {
  const chips = options.map((o) => (
    <Chip
      key={o.value}
      role="radio"
      label={o.label}
      selected={value === o.value}
      onPress={() => onChange(value === o.value && allowClear ? undefined : o.value)}
    />
  ));
  return (
    <View style={styles.wrap} testID={testID}>
      {label ? <AppText variant="smallStrong">{label}</AppText> : null}
      {helper ? <AppText variant="small" tone="subtle">{helper}</AppText> : null}
      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="radiogroup">
          {chips}
        </ScrollView>
      ) : (
        <View style={[styles.row, styles.wrapRow]} accessibilityRole="radiogroup">
          {chips}
        </View>
      )}
      {error ? <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xxs },
  wrapRow: { flexWrap: 'wrap' },
});
