import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Notice } from '@/components/States';
import { TextField } from '@/components/TextField';
import { messageFor, RepositoryError } from '@/data/errors';
import { useApp } from '@/state/AppProvider';
import { colors, radii, shadow, spacing } from '@/theme/tokens';

/**
 * Patient sign-in. PILOT: email only, no password and no code is sent. The
 * real product needs OIDC or an emailed one-time code before real users.
 */
export default function SignInScreen() {
  const { signInWithEmail, signIn, repo } = useApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState<'patient' | 'admin' | null>(null);

  const continueWithEmail = async () => {
    setError(undefined);
    setBusy('patient');
    try {
      await signInWithEmail(email);
      const profile = await repo.getMyProfile().catch(() => null);
      router.replace(profile ? '/(tabs)/account' : { pathname: '/profile', params: { welcome: '1' } });
    } catch (e) {
      setError(e instanceof RepositoryError && e.fields?.email ? e.fields.email : messageFor(e).body);
    } finally {
      setBusy(null);
    }
  };

  const continueAsAdmin = async () => {
    setBusy('admin');
    try {
      await signIn('admin');
      router.replace('/admin');
    } catch (e) {
      setError(messageFor(e).body);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <View style={styles.card}>
        <View style={styles.icon}>
          <Ionicons name="person" size={28} color={colors.inkInverse} importantForAccessibility="no" />
        </View>
        <AppText variant="title">Sign in or create an account</AppText>
        <AppText tone="muted">Save hospitals, keep your details for next time, and follow every inquiry in one place.</AppText>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          error={error}
          onSubmitEditing={continueWithEmail}
        />
        <Button label="Continue" variant="cta" onPress={continueWithEmail} loading={busy === 'patient'} disabled={busy !== null || email.trim().length < 3} fullWidth />
        <Notice tone="warning" title="Pilot sign-in" body="No password or code is used yet, and nothing is sent to your email. Use a made-up address; please don't enter real health details." />
      </View>

      <View style={styles.team}>
        <AppText variant="smallStrong" tone="muted">
          MedT team
        </AppText>
        <AppText variant="small" tone="subtle">
          The listings team approves, suspends and removes hospitals. In the real product this needs a staff account with two-factor sign-in.
        </AppText>
        <Button label="Sign in as listings team (demo)" variant="ghost" icon="shield-half-outline" onPress={continueAsAdmin} loading={busy === 'admin'} disabled={busy !== null} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.xl, gap: spacing.lg, ...shadow.card },
  icon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  team: { gap: spacing.sm, paddingHorizontal: spacing.xs },
});
