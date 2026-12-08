import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TIMEFRAME_LABELS } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { DemoBanner } from '@/components/DemoBanner';
import { HospitalCard } from '@/components/HospitalCard';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SelectSheet } from '@/components/SelectSheet';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/States';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { activeFilterCount } from '@/lib/filters';
import { cityName, specialtyName } from '@/lib/format';
import { useApp, type SearchState } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';

type Sort = NonNullable<SearchState['sort']>;
const SORTS: { value: Sort; label: string; description: string; icon: 'sparkles-outline' | 'trending-down-outline' | 'star-outline' | 'flash-outline' }[] = [
  { value: 'recommended', label: 'Recommended', description: 'Verified listings first, then most reviewed. No paid placement.', icon: 'sparkles-outline' },
  { value: 'price_low', label: 'Lowest starting price', description: 'By the low end of the indicative range.', icon: 'trending-down-outline' },
  { value: 'rating', label: 'Patient rating', description: 'Highest average first.', icon: 'star-outline' },
  { value: 'response_time', label: 'Fastest reply', description: 'By hospital-reported response time.', icon: 'flash-outline' },
];

export default function SearchScreen() {
  const { repo, search, setSearch, savedError } = useApp();
  const { timeframe, ...query } = search;
  const results = useAsync(() => repo.searchHospitals(query), [repo, JSON.stringify(query)]);
  const filterCount = activeFilterCount(search);
  const [sortOpen, setSortOpen] = useState(false);
  const sort = SORTS.find((s) => s.value === (search.sort ?? 'recommended'))!;
  const clear = () => setSearch((s) => ({ sort: s.sort, timeframe: s.timeframe }));

  return (
    <SafeAreaView style={styles.root} edges={['left', 'right']}>
      <Stack.Screen options={{ title: 'Hospitals' }} />
      <OfflineBanner />

      {/* Sticky summary + toolbar */}
      <View style={styles.top}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={`Search: ${specialtyName(search.specialtyId)}, ${cityName(search.cityId)}. Edit search`}
          style={styles.summary}
        >
          <Ionicons name="search" size={18} color={colors.primary} importantForAccessibility="no" />
          <View style={{ flex: 1 }}>
            <AppText variant="smallStrong" numberOfLines={1}>
              {specialtyName(search.specialtyId)} · {cityName(search.cityId)}
            </AppText>
            <AppText variant="caption" tone="subtle" numberOfLines={1}>
              {timeframe ? TIMEFRAME_LABELS[timeframe] : 'Flexible dates'}
            </AppText>
          </View>
          <AppText variant="smallStrong" tone="primary">Edit</AppText>
        </Pressable>
        <View style={styles.toolbar}>
          <ToolButton icon="swap-vertical" label={`Sort: ${sort.label}`} onPress={() => setSortOpen(true)} />
          <View style={styles.toolDivider} />
          <ToolButton icon="options" label={filterCount ? `Filters (${filterCount})` : 'Filters'} onPress={() => router.push('/filters')} highlight={filterCount > 0} />
        </View>
      </View>

      <FlatList
        data={results.data ?? []}
        keyExtractor={(h) => h.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <DemoBanner compact />
            {savedError ? <Notice tone="danger" title={savedError} /> : null}
            {results.status === 'success' ? (
              <View style={styles.countRow}>
                <AppText variant="heading" accessibilityLiveRegion="polite">
                  {results.data.length} {results.data.length === 1 ? 'hospital' : 'hospitals'} found
                </AppText>
                {filterCount ? (
                  <Pressable onPress={clear} accessibilityRole="button" hitSlop={10}>
                    <AppText variant="smallStrong" tone="primary">Clear filters</AppText>
                  </Pressable>
                ) : null}
              </View>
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
              onAction={clear}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <HospitalCard hospital={item} specialtyId={search.specialtyId} onPress={() => router.push({ pathname: '/hospital/[id]', params: { id: item.id } })} />
        )}
      />

      <SelectSheet
        visible={sortOpen}
        title="Sort by"
        options={SORTS}
        value={sort.value}
        onSelect={(v) => {
          setSearch((s) => ({ ...s, sort: v ?? 'recommended' }));
          setSortOpen(false);
        }}
        onClose={() => setSortOpen(false)}
      />
    </SafeAreaView>
  );
}

function ToolButton({ icon, label, onPress, highlight }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; highlight?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.tool, pressed && { backgroundColor: colors.primarySoft }]}>
      <Ionicons name={icon} size={18} color={colors.primary} importantForAccessibility="no" />
      <AppText variant="smallStrong" tone={highlight ? 'primary' : 'default'} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm, ...shadow.card, zIndex: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radii.pill, paddingHorizontal: spacing.lg, minHeight: 52 },
  toolbar: { flexDirection: 'row', alignItems: 'center' },
  tool: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, borderRadius: radii.md },
  toolDivider: { width: 1, height: 24, backgroundColor: colors.border },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { gap: spacing.md, marginBottom: spacing.md },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
