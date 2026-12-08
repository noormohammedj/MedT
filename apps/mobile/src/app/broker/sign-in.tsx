import { router } from 'expo-router';
import { useState } from 'react';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Notice } from '@/components/States';
import { messageFor, type DemoPersona } from '@/data';
import { useApp } from '@/state/AppProvider';

export default function BrokerSignIn() {
  const { signIn } = useApp();
  const [busy, setBusy] = useState<DemoPersona | null>(null);
  const [error, setError] = useState<{ title: string; body: string } | null>(null);

  const go = async (persona: DemoPersona) => {
    setBusy(persona);
    setError(null);
    try {
      await signIn(persona);
      router.replace('/broker');
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <AppText variant="title">Broker workspace</AppText>
      <Notice
        tone="warning"
        title="Pilot sign-in"
        body="This pilot uses demo broker accounts. Production sign-in will use a verified partner account with multi-factor authentication."
      />
      <Card>
        <AppText tone="muted">Try both accounts to see that each broker only sees their own leads.</AppText>
        <Button label="Continue as Demo broker A" onPress={() => go('broker_a')} loading={busy === 'broker_a'} />
        <Button label="Continue as Demo broker B" variant="secondary" onPress={() => go('broker_b')} loading={busy === 'broker_b'} />
      </Card>
      {error ? <Notice tone="danger" title={error.title} body={error.body} /> : null}
    </Screen>
  );
}
