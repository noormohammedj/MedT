import { router } from 'expo-router';
import { Switch, View } from 'react-native';
import type { SupportedCurrency } from '@medt/shared';
import { DEMO_RATES } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipGroup } from '@/components/ChipGroup';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { demoControls, useDemoControls } from '@/state/DemoControls';
import { useApp } from '@/state/AppProvider';
import { colors, spacing } from '@/theme/tokens';

const CURRENCIES: { value: SupportedCurrency; label: string }[] = [
  { value: 'SGD', label: 'SGD' },
  { value: 'MYR', label: 'MYR' },
  { value: 'IDR', label: 'IDR' },
  { value: 'USD', label: 'USD' },
  { value: 'INR', label: 'INR only' },
];

export default function AccountScreen() {
  const { session, signOut, displayCurrency, setDisplayCurrency, repo } = useApp();
  const controls = useDemoControls();

  return (
    <Screen>
      <Section title="Account">
        <Card>
          <AppText variant="bodyStrong">{session ? session.displayName : 'Browsing without an account'}</AppText>
          <AppText variant="small" tone="muted">
            {session
              ? `Signed in as ${session.role}. Pilot sign-in uses demo accounts only.`
              : 'You can browse freely. A demo patient account is created when you send your first inquiry.'}
          </AppText>
          {session ? <Button label="Sign out" variant="secondary" onPress={() => void signOut()} /> : null}
        </Card>
        <Card>
          <AppText variant="bodyStrong">Are you a care broker?</AppText>
          <AppText variant="small" tone="muted">Submit consented patient inquiries and track their status.</AppText>
          <Button label="Open broker workspace" variant="secondary" icon="briefcase-outline" onPress={() => router.push('/broker')} />
        </Card>
      </Section>

      <Section title="Display currency" subtitle={`Converted amounts are estimates (${DEMO_RATES.isDemo ? 'demo rates' : 'rates'} as of ${DEMO_RATES.asOf}). Hospitals quote and bill in Indian rupees (INR).`}>
        <ChipGroup options={CURRENCIES} value={displayCurrency} onChange={(c) => c && setDisplayCurrency(c)} />
      </Section>

      <Section title="Your privacy">
        <Card>
          <AppText variant="small" tone="muted">
            • Your inquiry is shared only with hospitals you choose, after you agree.{'\n'}• We don't ask for medical records in this pilot.{'\n'}•
            Sign-in tokens are kept in your phone's secure storage. Inquiry details are not stored on this phone.{'\n'}• We don't send health or
            contact details to analytics.
          </AppText>
        </Card>
      </Section>

      {repo.mode === 'demo' ? (
        <Section title="Demo controls" subtitle="For reviewing the pilot. Not part of the real product.">
          <Card style={{ borderColor: colors.accent, borderStyle: 'dashed', borderWidth: 1 }}>
            <Toggle label="Simulate offline" value={controls.simulateOffline} onChange={(v) => demoControls.set({ simulateOffline: v })} />
            <Toggle label="Fail the next request" value={controls.failNextRequest} onChange={(v) => demoControls.set({ failNextRequest: v })} />
            <AppText variant="small" tone="subtle">Data source: in-app demo service with fictional data.</AppText>
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 }}>
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.primary, false: colors.borderStrong }} />
    </View>
  );
}
