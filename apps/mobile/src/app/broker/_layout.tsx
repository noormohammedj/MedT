import { router, Stack } from 'expo-router';
import { Button } from '@/components/Button';
import { colors, typography } from '@/theme/tokens';

// Leaves the broker workspace and returns to the patient tabs.
function ExitButton() {
  return <Button label="Exit" variant="ghost" onPress={() => router.dismissTo('/account')} style={{ paddingHorizontal: 8 }} />;
}

export default function BrokerLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { ...typography.bodyStrong, color: colors.ink },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Broker leads', headerLeft: ExitButton }} />
      <Stack.Screen name="sign-in" options={{ title: 'Broker sign in', headerLeft: ExitButton }} />
      <Stack.Screen name="new" options={{ title: 'New patient inquiry' }} />
      <Stack.Screen name="[id]" options={{ title: 'Lead' }} />
    </Stack>
  );
}
