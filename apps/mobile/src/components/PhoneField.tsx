import { StyleSheet, TextInput, View } from 'react-native';
import { COUNTRIES } from '@medt/shared';
import { colors, radii, spacing, touchTarget, typography } from '@/theme/tokens';
import { AppText } from './AppText';
import { ChipGroup } from './ChipGroup';

interface Props {
  countryCode: string;
  number: string;
  onChangeCountryCode: (code: string) => void;
  onChangeNumber: (n: string) => void;
  error?: string;
  why?: string;
}

const CODES = [...new Map(COUNTRIES.map((c) => [c.dialCode, c])).values()];

/** Country code chooser plus national number, stored as E.164 parts. */
export function PhoneField({ countryCode, number, onChangeCountryCode, onChangeNumber, error, why }: Props) {
  return (
    <View style={styles.wrap}>
      <ChipGroup
        label="Mobile number"
        helper={why}
        options={CODES.map((c) => ({ value: c.dialCode, label: `${c.dialCode} ${c.isoCode === 'XX' ? 'Other' : c.isoCode}` }))}
        value={countryCode}
        onChange={(v) => v && onChangeCountryCode(v)}
        scroll
      />
      <View style={[styles.row, !!error && styles.invalid]}>
        <View style={styles.prefix} importantForAccessibility="no-hide-descendants">
          <AppText variant="bodyStrong">{countryCode}</AppText>
        </View>
        <TextInput
          value={number}
          onChangeText={onChangeNumber}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          accessibilityLabel={`Mobile number without country code. Country code ${countryCode}`}
          placeholder="Number without country code"
          placeholderTextColor={colors.inkSubtle}
          style={styles.input}
        />
      </View>
      {error ? (
        <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md, backgroundColor: colors.surface, overflow: 'hidden' },
  invalid: { borderColor: colors.danger, borderWidth: 2 },
  prefix: { paddingHorizontal: spacing.md, justifyContent: 'center', backgroundColor: colors.surfaceSunken },
  input: { ...typography.body, color: colors.ink, flex: 1, minHeight: touchTarget, paddingHorizontal: spacing.md },
});
