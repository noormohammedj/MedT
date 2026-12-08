import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { ErrorState, LoadingState, Notice } from '@/components/States';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { deviceTimeZone } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, spacing } from '@/theme/tokens';

export default function ConfirmationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo } = useApp();
  const data = useAsync(async () => Promise.all([repo.getInquiry(id), repo.getRequestExpectations()]), [repo, id]);

  if (data.status === 'loading' && !data.data) return <Screen><LoadingState label="Loading confirmation" /></Screen>;
  if (data.status === 'error' || !data.data) return <Screen><ErrorState {...messageFor(data.error)} onAction={data.reload} /></Screen>;

  const [inquiry, expect] = data.data;
  const tz = deviceTimeZone();

  return (
    <Screen
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button label="View in My journey" onPress={() => router.replace({ pathname: '/journey/[id]', params: { id: inquiry.id } })} fullWidth />
          <Button label="Back to Explore" variant="ghost" onPress={() => router.dismissTo('/')} fullWidth />
        </View>
      }
    >
      <View style={styles.hero} accessible accessibilityLabel={`Inquiry sent. Reference ${inquiry.reference}.`}>
        <View style={styles.icon}>
          <Ionicons name="paper-plane-outline" size={28} color={colors.primary} />
        </View>
        <AppText variant="title" style={styles.center}>Your inquiry has been sent</AppText>
        <AppText tone="muted" style={styles.center}>Reference {inquiry.reference}</AppText>
      </View>

      <Notice
        tone="info"
        title="No appointment has been booked"
        body="This is an inquiry. You will be asked to confirm before any consultation or travel is arranged."
      />

      <Section title="What happens next">
        {expect.steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={styles.num}><AppText variant="smallStrong" tone="primary">{i + 1}</AppText></View>
            <AppText style={{ flex: 1 }}>{step}</AppText>
          </View>
        ))}
      </Section>

      <Card>
        <AppText variant="bodyStrong">Expected response</AppText>
        <AppText tone="muted">
          Usually within {expect.responseWindowBusinessDays.min}–{expect.responseWindowBusinessDays.max} business days (India). This is a typical
          range, not a guarantee.
        </AppText>
      </Card>

      <Card>
        <AppText variant="bodyStrong">Contact your coordinator</AppText>
        <AppText tone="muted">{expect.coordinatorHours}, India time (IST). Your time zone: {tz}.</AppText>
        <AppText>Email: {expect.coordinatorEmail}</AppText>
        <AppText>Phone: {expect.coordinatorPhone}</AppText>
        <AppText variant="small" tone="subtle">Quote your reference {inquiry.reference}. Coordinators help with logistics, not medical advice.</AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  icon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
