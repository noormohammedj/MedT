import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CITIES, SPECIALTIES, TIMEFRAME_LABELS, type TravelTimeframe } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipGroup } from '@/components/ChipGroup';
import { DemoBanner } from '@/components/DemoBanner';
import { HospitalImage } from '@/components/ImagePlaceholder';
import { OfflineBanner } from '@/components/OfflineBanner';
import { Section } from '@/components/Section';
import { ErrorState, LoadingState } from '@/components/States';
import { VerificationBadge } from '@/components/VerificationBadge';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { cityName } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, radii, spacing } from '@/theme/tokens';

const SPECIALTY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  cardiology: 'heart-outline',
  orthopaedics: 'walk-outline',
  oncology: 'ribbon-outline',
  fertility: 'flower-outline',
  ophthalmology: 'eye-outline',
  dental: 'happy-outline',
  health_checkup: 'clipboard-outline',
};

export default function HomeScreen() {
  const { repo, search, setSearch } = useApp();
  const verified = useAsync(() => repo.searchHospitals({ verifiedOnly: true }), [repo]);

  const goSearch = () => router.push('/search');

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <View style={styles.brand}>
            <View style={styles.logo} importantForAccessibility="no-hide-descendants">
              <AppText variant="heading" tone="inverse">m</AppText>
            </View>
            <AppText variant="title" accessibilityLabel="medT">
              med<AppText variant="title" tone="primary">T</AppText>
            </AppText>
          </View>

          <View style={{ gap: spacing.xs }}>
            <AppText variant="display">Plan care in India with clear information</AppText>
            <AppText tone="muted">
              Compare hospitals, ask questions and coordinate your trip. Medical decisions stay with you and your doctors.
            </AppText>
          </View>

          <DemoBanner />

          <Card style={{ gap: spacing.lg }}>
            <ChipGroup
              label="What care are you looking for?"
              options={SPECIALTIES.map((s) => ({ value: s.id, label: s.name }))}
              value={search.specialtyId}
              onChange={(specialtyId) => setSearch((s) => ({ ...s, specialtyId }))}
              allowClear
              scroll
            />
            <ChipGroup
              label="Which city?"
              options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
              value={search.cityId}
              onChange={(cityId) => setSearch((s) => ({ ...s, cityId }))}
              allowClear
              scroll
            />
            <ChipGroup<TravelTimeframe>
              label="When would you like to travel?"
              options={(Object.keys(TIMEFRAME_LABELS) as TravelTimeframe[]).map((t) => ({ value: t, label: TIMEFRAME_LABELS[t] }))}
              value={search.timeframe}
              onChange={(timeframe) => setSearch((s) => ({ ...s, timeframe }))}
              allowClear
              scroll
            />
            <Button label="Find hospitals" icon="search" onPress={goSearch} fullWidth />
          </Card>

          <Section title="Browse by specialty" subtitle="Consultations and second opinions. MedT does not recommend treatment.">
            <View style={styles.grid}>
              {SPECIALTIES.map((s) => (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.name}. ${s.description}`}
                  onPress={() => {
                    setSearch((prev) => ({ ...prev, specialtyId: s.id }));
                    goSearch();
                  }}
                  style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.primarySoft }]}
                >
                  <Ionicons name={SPECIALTY_ICONS[s.id] ?? 'medkit-outline'} size={22} color={colors.primary} importantForAccessibility="no" />
                  <AppText variant="smallStrong">{s.name}</AppText>
                </Pressable>
              ))}
            </View>
          </Section>

          <Section title="Verified listings" subtitle="Documents checked by MedT's partner team. Verification is not a clinical endorsement.">
            {verified.status === 'loading' && !verified.data ? <LoadingState label="Loading verified hospitals" rows={1} /> : null}
            {verified.status === 'error' ? <ErrorState {...messageFor(verified.error)} onAction={verified.reload} /> : null}
            {verified.data ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
                {verified.data.map((h) => (
                  <Pressable
                    key={h.id}
                    onPress={() => router.push({ pathname: '/hospital/[id]', params: { id: h.id } })}
                    accessibilityRole="button"
                    accessibilityLabel={`${h.name}, ${cityName(h.cityId)}`}
                    style={({ pressed }) => [styles.mini, pressed && { opacity: 0.85 }]}
                  >
                    <HospitalImage asset={h.photos[0]} height={96} />
                    <AppText variant="smallStrong" numberOfLines={2}>
                      {h.name}
                    </AppText>
                    <AppText variant="small" tone="subtle">
                      {cityName(h.cityId)}
                    </AppText>
                    <VerificationBadge status={h.verification.status} isDemo={h.isDemo} />
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
          </Section>

          <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
            <AppText variant="bodyStrong">How MedT works</AppText>
            <AppText variant="small" tone="muted">
              1. Compare hospitals and indicative prices. 2. Send a short inquiry; you choose who sees it. 3. The hospital replies through a
              coordinator. 4. You decide. Nothing is booked until you and the hospital confirm.
            </AppText>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: spacing.xl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: 32, height: 32, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 72,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
    justifyContent: 'center',
  },
  carousel: { gap: spacing.md, paddingRight: spacing.lg },
  mini: { width: 200, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.sm, gap: spacing.xs },
});
