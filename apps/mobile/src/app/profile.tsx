import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { fieldErrors, patientProfileSchema, type ContactDetails } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/States';
import { messageFor, RepositoryError } from '@/data/errors';
import { ContactFields, type ContactDraft } from '@/features/forms/ContactFields';
import { useAsync } from '@/hooks/useAsync';
import { deviceTimeZone } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { spacing } from '@/theme/tokens';

const prefix = (errors: Record<string, string>) => Object.fromEntries(Object.entries(errors).map(([k, v]) => [`contact.${k}`, v]));

export default function ProfileScreen() {
  const { welcome } = useLocalSearchParams<{ welcome?: string }>();
  const { repo, session } = useApp();
  const isPatient = session?.role === 'patient';
  const state = useAsync(() => (isPatient ? repo.getMyProfile() : Promise.resolve(null)), [repo, session?.userId]);

  if (!isPatient) {
    return (
      <Screen>
        <EmptyState icon="person-circle-outline" title="Sign in to see your profile" body="Your profile keeps your contact details ready for your next inquiry." actionLabel="Sign in" onAction={() => router.push('/sign-in')} />
      </Screen>
    );
  }
  if (state.status === 'loading' && state.data === undefined) {
    return (
      <Screen>
        <LoadingState label="Loading your profile" />
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen>
        <ErrorState {...messageFor(state.error)} onAction={state.reload} />
      </Screen>
    );
  }
  return <ProfileForm initial={state.data ?? null} email={session.displayName.includes('@') ? session.displayName : ''} welcome={welcome === '1'} />;
}

function ProfileForm({ initial, email, welcome }: { initial: ContactDetails | null; email: string; welcome: boolean }) {
  const { repo } = useApp();
  const [value, setValue] = useState<ContactDraft>(
    initial ?? {
      fullName: '',
      email,
      phone: { countryCode: '+65', number: '' },
      countryOfResidence: '',
      preferredLanguage: 'English',
      preferredContactMethod: 'email',
      timeZone: deviceTimeZone(),
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'danger'; title: string; body: string } | null>(null);

  const save = async () => {
    setResult(null);
    const parsed = patientProfileSchema.safeParse(value);
    if (!parsed.success) {
      setErrors(prefix(fieldErrors(parsed.error)));
      setResult({ tone: 'danger', title: 'Please check the highlighted details', body: 'Some answers need attention before saving.' });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await repo.saveMyProfile(value);
      setResult({ tone: 'success', title: 'Profile saved', body: 'We will fill these in for your next inquiry. You can still change them there.' });
      if (welcome) router.replace('/(tabs)');
    } catch (e) {
      if (e instanceof RepositoryError && e.fields) setErrors(prefix(e.fields));
      setResult({ tone: 'danger', ...messageFor(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      {welcome ? <Notice tone="success" title="You're signed in" body="Add your details once and we'll fill them in for every inquiry. You can skip this for now." /> : null}
      <Section title="Your details" subtitle="Shared with a hospital only when you send an inquiry and agree to share.">
        <ContactFields value={value} onChange={setValue} errors={errors} voice="patient" />
      </Section>
      <AppText variant="small" tone="subtle">
        We don't ask for medical history here. Your profile is kept on MedT's servers, not on this phone.
      </AppText>
      {result ? <Notice tone={result.tone} title={result.title} body={result.body} /> : null}
      <View style={{ gap: spacing.sm }}>
        <Button label="Save profile" variant="cta" onPress={save} loading={saving} fullWidth />
        {welcome ? <Button label="Skip for now" variant="ghost" onPress={() => router.replace('/(tabs)')} fullWidth /> : null}
      </View>
    </Screen>
  );
}
