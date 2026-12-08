import { Stack } from 'expo-router';
import { colors, typography } from '@/theme/tokens';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primaryDeep },
        headerTintColor: colors.inkInverse,
        headerTitleStyle: { ...typography.bodyStrong, color: colors.inkInverse },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Listings admin' }} />
      <Stack.Screen name="[id]" options={{ title: 'Hospital listing' }} />
    </Stack>
  );
}
