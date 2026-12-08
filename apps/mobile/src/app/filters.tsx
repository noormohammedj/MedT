import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CITIES, convertFromInr, FACILITY_LABELS, formatMoney, LANGUAGES, SPECIALTIES, type Facility } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Chip } from '@/components/Chip';
import { ChipGroup } from '@/components/ChipGroup';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { useApp, type SearchState } from '@/state/AppProvider';
import { spacing } from '@/theme/tokens';

const BUDGETS_INR = [5000, 20000, 50000, 300000];

export default function FiltersScreen() {
  const { search, setSearch, displayCurrency } = useApp();
  const [draft, setDraft] = useState<SearchState>(search);
  const toggleFacility = (f: Facility) =>
    setDraft((d) => {
      const current = d.facilities ?? [];
      return { ...d, facilities: current.includes(f) ? current.filter((x) => x !== f) : [...current, f] };
    });

  return (
    <Screen
      footer={
        <View style={styles.footer}>
          <Button label="Reset" variant="secondary" onPress={() => setDraft({ sort: draft.sort, timeframe: draft.timeframe })} style={{ flex: 1 }} />
          <Button
            label="Show results"
            onPress={() => {
              setSearch(draft);
              router.back();
            }}
            style={{ flex: 2 }}
          />
        </View>
      }
    >
      <ChipGroup label="Specialty" options={SPECIALTIES.map((s) => ({ value: s.id, label: s.name }))} value={draft.specialtyId} onChange={(specialtyId) => setDraft((d) => ({ ...d, specialtyId }))} allowClear />
      <ChipGroup label="City" options={CITIES.map((c) => ({ value: c.id, label: c.name }))} value={draft.cityId} onChange={(cityId) => setDraft((d) => ({ ...d, cityId }))} allowClear />

      <Section title="Verification">
        <Checkbox
          checked={!!draft.verifiedOnly}
          onChange={(verifiedOnly) => setDraft((d) => ({ ...d, verifiedOnly }))}
          label="Only verified listings"
          description="Listings whose documents MedT has checked. Verification is about the listing, not clinical quality."
        />
      </Section>

      <Section title="Facilities and support">
        <View style={styles.wrap}>
          {(Object.keys(FACILITY_LABELS) as Facility[]).map((f) => (
            <Chip key={f} label={FACILITY_LABELS[f]} selected={draft.facilities?.includes(f) ?? false} onPress={() => toggleFacility(f)} />
          ))}
        </View>
      </Section>

      <ChipGroup
        label="Language support"
        helper="Languages the hospital says its staff or interpreters speak."
        options={LANGUAGES.map((l) => ({ value: l, label: l }))}
        value={draft.language}
        onChange={(language) => setDraft((d) => ({ ...d, language }))}
        allowClear
      />

      <ChipGroup
        label="Indicative budget (starting price up to)"
        helper="Compares against the lowest end of each hospital's published range. Final costs come only from the hospital."
        options={BUDGETS_INR.map((b) => ({
          value: String(b),
          label: displayCurrency === 'INR' ? formatMoney(b, 'INR') : `${formatMoney(b, 'INR')} (≈${formatMoney(convertFromInr(b, displayCurrency), displayCurrency)})`,
        }))}
        value={draft.maxBudgetInr !== undefined ? String(draft.maxBudgetInr) : undefined}
        onChange={(v) => setDraft((d) => ({ ...d, maxBudgetInr: v ? Number(v) : undefined }))}
        allowClear
      />
      <AppText variant="small" tone="subtle">
        Hospitals without a published price for your specialty are hidden when a budget is set.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
