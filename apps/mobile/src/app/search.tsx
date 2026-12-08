import { router, Stack } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChipGroup } from '@/components/ChipGroup';
import { DemoBanner } from '@/components/DemoBanner';
import { HospitalCard } from '@/components/HospitalCard';
import { OfflineBanner } from '@/components/OfflineBanner';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/States';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { cityName, specialtyName } from '@/lib/format';
import { activeFilterCount } from '@/lib/filters';
import { useApp } from '@/state/AppProvider';
import { colors, spacing } from '@/theme/tokens';

const SORTS = [
  { value: 'recommended' as const, label: 'Recommended' },
  { value: 'price_low' as const, label: 'Lowest price' },
  { value: 'rating' as const, label: 'Rating' },
  { value: 'response_time' as const, label: 'Fastest reply' },
];

export default function SearchScreen() {
  const { repo, search, setSearch, savedError } = useApp();
  const { timeframe: _timeframe, ...query } = search;
  const results = useAsync(() => repo.searchHospitals(query), [repo, JSON.stringify(query)]);
  const filterCount = activeFilterCount(search);

  const summary = `${specialtyName(search.specialtyId)} · ${cityName(search.cityId)}`;

  return (
    <SafeAreaView style={styles.root} edges={['left', 'right']}>
      <Stack.Screen options={{ title: summary }} />
      <OfflineBanner />
      <FlatList
        data={results.data ?? []}
        keyExtractor={(h) => h.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.toolbar}>
              <Button
                label={filterCount ? `Filters (${filterCount})` : 'Filters'}
                variant="secondary"
                icon="options-outline"
                onPress={() => router.push('/filters')}
              />
              {filterCount ? (
                <Button
                  label="Clear"
                  variant="ghost"
                  onPress={() => setSearch((s) => ({ sort: s.sort, timeframe: s.timeframe }))}
                />
              ) : null}
            </View>
            <ChipGroup
              label="Sort by"
              options={SORTS}
              value={search.sort ?? 'recommended'}
              onChange={(sort) => setSearch((s) => ({ ...s, sort: sort ?? 'recommended' }))}
              scroll
            />
            <AppText variant="small" tone="subtle">
              "Recommended" orders verified listings first, then by number of reviews. No hospital pays for placement in this pilot.
            </AppText>
            <DemoBanner compact />
            {savedError ? <Notice tone="danger" title={savedError} /> : null}
            {results.status === 'success' ? (
              <AppText variant="smallStrong" accessibilityLiveRegion="polite">
                {results.data.length} {results.data.length === 1 ? 'hospital' : 'hospitals'}
              </AppText>
            ) : null}
            {results.status === 'loading' ? <LoadingState label="Loading hospitals" /> : null}
            {results.status === 'error' ? <ErrorState {...messageFor(results.error)} onAction={results.reload} /> : null}
          </View>
        }
        ListEmptyComponent={
          results.status === 'success' ? (
            <EmptyState
              icon="search-outline"
              title="No hospitals match"
              body="Try removing a filter or choosing another city. You can also ask a coordinator to help you find options."
              actionLabel="Clear filters"
              onAction={() => setSearch((s) => ({ sort: s.sort, timeframe: s.timeframe }))}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <HospitalCard
            hospital={item}
            specialtyId={search.specialtyId}
            onPress={() => router.push({ pathname: '/hospital/[id]', params: { id: item.id } })}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { gap: spacing.md, marginBottom: spacing.md },
  toolbar: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
});
