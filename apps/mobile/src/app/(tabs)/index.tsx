import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CITIES, DEMO_HOSPITALS, formatMoney, SPECIALTIES, TIMEFRAME_LABELS, type TravelTimeframe } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DemoBanner } from '@/components/DemoBanner';
import { FadeIn } from '@/components/FadeIn';
import { HospitalImage, initialsOf } from '@/components/ImagePlaceholder';
import { OfflineBanner } from '@/components/OfflineBanner';
import { RatingBadge } from '@/components/RatingBadge';
import { SaveButton } from '@/components/SaveButton';
import { SelectSheet } from '@/components/SelectSheet';
import { ErrorState, LoadingState } from '@/components/States';
import { VerificationBadge } from '@/components/VerificationBadge';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { cityName, specialtyName } from '@/lib/format';
import { SPECIALTY_ICONS } from '@/lib/icons';
import { useApp } from '@/state/AppProvider';
import { colors, radii, spacing } from '@/theme/tokens';

type Sheet = 'specialty' | 'city' | 'when' | null;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { repo, search, setSearch } = useApp();
  const verified = useAsync(() => repo.searchHospitals({ verifiedOnly: true }), [repo]);
  const [sheet, setSheet] = useState<Sheet>(null);

  const goSearch = () => router.push('/search');

  return (
    <View style={styles.root}>
      <OfflineBanner />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }} keyboardShouldPersistTaps="handled">
        {/* Hero: quiet light canvas, one large headline, one action */}
        <View style={[styles.hero, { paddingTop: insets.top + spacing.sm }]}>
          <View style={styles.inner}>
            <View style={styles.brandRow}>
              <AppText variant="heading" accessibilityLabel="medT" style={styles.wordmark}>
                medT
              </AppText>
              <View style={{ flex: 1 }} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Account"
                onPress={() => router.push('/account')}
                hitSlop={8}
                style={styles.heroIcon}
              >
                <Ionicons name="person-circle-outline" size={26} color={colors.ink} />
              </Pressable>
            </View>
            <FadeIn style={styles.heroCopy}>
              <AppText variant="caption" tone="subtle" style={styles.eyebrow}>
                MEDICAL TRAVEL TO INDIA
              </AppText>
              <AppText variant="display" style={styles.heroTitle}>
                Care abroad.{'\n'}Planned with clarity.
              </AppText>
              <AppText tone="muted" style={styles.heroLead}>
                Compare hospitals, prices, stays and travel help in one place. You stay in charge of medical decisions.
              </AppText>
            </FadeIn>
          </View>
        </View>

        <View style={[styles.inner, styles.content]}>
          {/* Search card */}
          <FadeIn delay={120} style={styles.searchCard}>
            <SearchRow icon="medkit-outline" label="Care you need" value={search.specialtyId ? specialtyName(search.specialtyId) : undefined} placeholder="Any specialty" onPress={() => setSheet('specialty')} />
            <View style={styles.rowDivider} />
            <SearchRow icon="location-outline" label="Destination in India" value={search.cityId ? cityName(search.cityId) : undefined} placeholder="Any city" onPress={() => setSheet('city')} />
            <View style={styles.rowDivider} />
            <SearchRow icon="calendar-outline" label="When you might travel" value={search.timeframe ? TIMEFRAME_LABELS[search.timeframe] : undefined} placeholder="I'm flexible" onPress={() => setSheet('when')} />
            <Button label="Search hospitals" variant="cta" onPress={goSearch} fullWidth style={{ marginTop: spacing.md }} />
            <View style={styles.reassure}>
              <AppText variant="caption" tone="subtle">
                Free to ask. Nothing is booked until you confirm.
              </AppText>
            </View>
          </FadeIn>

          <DemoBanner />

          {/* Specialty carousel */}
          <Block title="Explore by specialty">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
              {SPECIALTIES.map((s) => (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.name}. ${s.description}`}
                  onPress={() => {
                    setSearch((prev) => ({ ...prev, specialtyId: s.id }));
                    goSearch();
                  }}
                  style={({ pressed }) => [styles.specialty, pressed && { opacity: 0.8 }]}
                >
                  <View style={styles.specialtyIcon}>
                    <Ionicons name={SPECIALTY_ICONS[s.id] ?? 'medkit'} size={24} color={colors.ink} importantForAccessibility="no" />
                  </View>
                  <AppText variant="small" style={{ textAlign: 'center' }} numberOfLines={2}>
                    {s.name}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
          </Block>

          {/* Verified carousel */}
          <Block title="Verified listings" subtitle="Documents checked by MedT. Not a clinical endorsement." action="See all" onAction={() => { setSearch((s) => ({ ...s, verifiedOnly: true })); goSearch(); }}>
            {verified.status === 'loading' && !verified.data ? <LoadingState label="Loading verified hospitals" rows={1} /> : null}
            {verified.status === 'error' ? <ErrorState {...messageFor(verified.error)} onAction={verified.reload} /> : null}
            {verified.data ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
                {verified.data.map((h) => {
                  const from = Math.min(...h.priceRanges.map((r) => r.min));
                  return (
                    <View key={h.id} style={styles.mini}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/hospital/[id]', params: { id: h.id } })}
                        accessibilityRole="button"
                        accessibilityLabel={`${h.name}, ${cityName(h.cityId)}`}
                        style={({ pressed }) => [pressed && { opacity: 0.9 }]}
                      >
                        <View>
                          <HospitalImage asset={h.photos[0]} height={120} seed={h.id} label={initialsOf(h.name)} rounded={false} />
                          <View style={{ position: 'absolute', left: 8, top: 8 }}>
                            <VerificationBadge status={h.verification.status} isDemo={h.isDemo} solid />
                          </View>
                        </View>
                        <View style={styles.miniBody}>
                          <AppText variant="bodyStrong" numberOfLines={2}>
                            {h.name}
                          </AppText>
                          <AppText variant="small" tone="muted">
                            {cityName(h.cityId)}
                          </AppText>
                          <RatingBadge average={h.ratingSummary.average} count={h.ratingSummary.count} />
                          {Number.isFinite(from) ? (
                            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                              <AppText variant="caption" tone="subtle">From</AppText>
                              <AppText variant="heading" tone="accent">{formatMoney(from, 'INR')}</AppText>
                            </View>
                          ) : null}
                        </View>
                      </Pressable>
                      <View style={{ position: 'absolute', right: 8, top: 8 }}>
                        <SaveButton hospitalId={h.id} hospitalName={h.name} floating />
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ) : null}
          </Block>

          {/* Cities */}
          <Block title="Popular destinations">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
              {CITIES.map((c) => {
                const count = DEMO_HOSPITALS.filter((h) => h.cityId === c.id).length;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${c.name}, ${c.state}. ${count} listing${count === 1 ? '' : 's'}.`}
                    onPress={() => {
                      setSearch((prev) => ({ ...prev, cityId: c.id }));
                      goSearch();
                    }}
                    style={({ pressed }) => [styles.city, pressed && { opacity: 0.85 }]}
                  >
                    <HospitalImage asset={undefined} height={150} width={130} seed={c.id} label=" " />
                    <View style={styles.cityLabel}>
                      <AppText variant="bodyStrong" tone="inverse">{c.name}</AppText>
                      <AppText variant="caption" tone="inverse">{count} listing{count === 1 ? '' : 's'}</AppText>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Block>

          {/* Dark chapter band */}
          <View style={styles.band}>
            <AppText variant="caption" style={styles.bandEyebrow}>HOW IT WORKS</AppText>
            <AppText variant="title" tone="inverse" style={styles.bandTitle}>
              From first question{'\n'}to travelling home.
            </AppText>
            <View style={{ gap: spacing.xl, marginTop: spacing.xl }}>
              <Step n={1} title="Compare hospitals" body="Prices, verification, languages and reviews side by side." />
              <Step n={2} title="Ask for free" body="Send one inquiry for care, stay and airport pickup." />
              <Step n={3} title="Plan with a coordinator" body="Hospitals reply with consultation options. Visa letters come from the hospital." />
              <Step n={4} title="Travel with support" body="Your journey, times and contacts in My journey." />
            </View>
          </View>

          {/* Trust strip */}
          <View style={styles.trust}>
            <Trust icon="shield-checkmark" title="Clear verification" body="See what MedT checked, and when." />
            <Trust icon="pricetags" title="Honest prices" body="Ranges with what's included and what's not." />
            <Trust icon="hand-left" title="You decide" body="An inquiry is not a booking. No pressure." />
          </View>
        </View>
      </ScrollView>

      <SelectSheet
        visible={sheet === 'specialty'}
        title="What care do you need?"
        clearLabel="Any specialty"
        options={SPECIALTIES.map((s) => ({ value: s.id, label: s.name, description: s.description, icon: SPECIALTY_ICONS[s.id] }))}
        value={search.specialtyId}
        onSelect={(specialtyId) => { setSearch((s) => ({ ...s, specialtyId })); setSheet(null); }}
        onClose={() => setSheet(null)}
      />
      <SelectSheet
        visible={sheet === 'city'}
        title="Where in India?"
        clearLabel="Any city"
        options={CITIES.map((c) => ({ value: c.id, label: c.name, description: c.state, icon: 'location-outline' as const }))}
        value={search.cityId}
        onSelect={(cityId) => { setSearch((s) => ({ ...s, cityId })); setSheet(null); }}
        onClose={() => setSheet(null)}
      />
      <SelectSheet<TravelTimeframe>
        visible={sheet === 'when'}
        title="When might you travel?"
        options={(Object.keys(TIMEFRAME_LABELS) as TravelTimeframe[]).map((t) => ({ value: t, label: TIMEFRAME_LABELS[t], icon: 'calendar-outline' as const }))}
        value={search.timeframe}
        onSelect={(timeframe) => { setSearch((s) => ({ ...s, timeframe })); setSheet(null); }}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

function SearchRow({ icon, label, value, placeholder, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string; placeholder: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder}. Change`}
      style={({ pressed }) => [styles.searchRow, pressed && { backgroundColor: colors.bg }]}
    >
      <Ionicons name={icon} size={22} color={colors.inkSubtle} importantForAccessibility="no" />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" tone="subtle">{label}</AppText>
        <AppText variant="bodyStrong" tone={value ? 'default' : 'subtle'}>{value ?? placeholder}</AppText>
      </View>
      <Ionicons name="chevron-down" size={18} color={colors.inkSubtle} importantForAccessibility="no" />
    </Pressable>
  );
}

function Block({ title, subtitle, action, onAction, children }: { title: string; subtitle?: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="title">{title}</AppText>
          {subtitle ? <AppText variant="small" tone="subtle">{subtitle}</AppText> : null}
        </View>
        {action && onAction ? (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10} style={{ minHeight: 32, justifyContent: 'center' }}>
            <AppText variant="smallStrong" tone="primary">{action}</AppText>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <View style={styles.stepItem} accessible accessibilityLabel={`Step ${n}: ${title}. ${body}`}>
      <AppText variant="title" style={styles.stepNum}>{String(n).padStart(2, '0')}</AppText>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" tone="inverse">{title}</AppText>
        <AppText variant="small" style={{ color: '#A1A1A6' }}>{body}</AppText>
      </View>
    </View>
  );
}

function Trust({ icon, title, body }: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }) {
  return (
    <View style={styles.trustItem}>
      <View style={styles.trustIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} importantForAccessibility="no" />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="smallStrong">{title}</AppText>
        <AppText variant="small" tone="muted">{body}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: spacing.xl },
  hero: { backgroundColor: colors.bg, paddingBottom: spacing.xxl },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  wordmark: { letterSpacing: -0.6 },
  heroIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heroCopy: { alignItems: 'center', paddingTop: spacing.xxxl, gap: spacing.sm },
  eyebrow: { letterSpacing: 1.2, fontWeight: '600' },
  heroTitle: { textAlign: 'center', fontSize: 36, lineHeight: 40, letterSpacing: -1.1 },
  heroLead: { textAlign: 'center', maxWidth: 360, marginTop: spacing.xs },
  content: { gap: spacing.xxxl + spacing.sm },
  searchCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 60, paddingHorizontal: spacing.sm, borderRadius: radii.md },
  rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 44 },
  reassure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: spacing.md },
  hList: { gap: spacing.md, paddingRight: spacing.xl },
  specialty: { width: 92, alignItems: 'center', gap: spacing.sm },
  specialtyIcon: { width: 72, height: 72, borderRadius: radii.lg, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  mini: { width: 250, backgroundColor: colors.surface, borderRadius: radii.lg, overflow: 'hidden' },
  miniBody: { padding: spacing.lg, gap: 6 },
  city: { borderRadius: radii.lg, overflow: 'hidden' },
  cityLabel: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.xl + 8 },
  band: { backgroundColor: '#000000', borderRadius: radii.xl, padding: spacing.xxl, paddingVertical: spacing.xxxl },
  bandEyebrow: { color: '#A1A1A6', letterSpacing: 1.2, fontWeight: '600' },
  bandTitle: { marginTop: spacing.sm, fontSize: 28, lineHeight: 32, letterSpacing: -0.8 },
  stepItem: { flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' },
  stepNum: { color: colors.accentBright, width: 34 },
  trust: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.xl, gap: spacing.xl },
  trustItem: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  trustIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
