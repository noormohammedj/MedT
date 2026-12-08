import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { colors, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export function OfflineBanner() {
  const { isOffline } = useNetworkStatus();
  if (!isOffline) return null;
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={16} color={colors.inkInverse} importantForAccessibility="no" />
      <AppText variant="small" tone="inverse" style={{ flex: 1 }}>
        You're offline. Saved details stay on this phone; nothing will be sent until you're back online.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
});
