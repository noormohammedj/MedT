import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '@/state/AppProvider';
import { colors, typography } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerShadowVisible: false,
            headerTintColor: colors.primary,
            headerTitleStyle: { ...typography.bodyStrong, color: colors.ink },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="search" options={{ title: 'Hospitals' }} />
          <Stack.Screen name="filters" options={{ title: 'Filters', presentation: 'modal' }} />
          <Stack.Screen name="hospital/[id]" options={{ title: 'Hospital' }} />
          <Stack.Screen name="request/index" options={{ title: 'Ask for a consultation' }} />
          <Stack.Screen name="request/confirmation" options={{ title: 'Inquiry sent', headerBackVisible: false, gestureEnabled: false }} />
          <Stack.Screen name="journey/[id]" options={{ title: 'Inquiry' }} />
          <Stack.Screen name="review/[inquiryId]" options={{ title: 'Share feedback', presentation: 'modal' }} />
          <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
          <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
