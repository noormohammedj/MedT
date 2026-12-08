import { Image, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ImageAsset } from '@medt/shared';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

/**
 * Renders a licensed image when one exists; otherwise a neutral placeholder.
 * Images must carry licence/credit metadata (see ImageAsset).
 */
export function HospitalImage({ asset, height = 160, width }: { asset: ImageAsset | undefined; height?: number; width?: number }) {
  if (asset?.uri) {
    return <Image source={{ uri: asset.uri }} accessibilityLabel={asset.alt} style={[styles.base, { height, width }]} />;
  }
  return (
    <View style={[styles.base, styles.placeholder, { height, width }]} accessible accessibilityLabel={asset?.alt ?? 'No photo available'}>
      <Ionicons name="image-outline" size={24} color={colors.inkSubtle} importantForAccessibility="no" />
      <AppText variant="caption" tone="subtle">
        Photo coming soon
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radii.md, backgroundColor: colors.surfaceSunken },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
});
