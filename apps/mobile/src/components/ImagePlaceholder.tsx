import { Image, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ImageAsset } from '@medt/shared';
import { colors, placeholderTints, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

function tintFor(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return placeholderTints[h % placeholderTints.length]!;
}

interface Props {
  asset: ImageAsset | undefined;
  height?: number;
  width?: number;
  /** Stable seed (e.g. hospital id) so each listing keeps its colour. */
  seed?: string;
  /** Initials or short label shown on the placeholder. */
  label?: string;
  rounded?: boolean;
  /** Put the placeholder note at the top (when the bottom is covered). */
  noteOnTop?: boolean;
}

/**
 * Renders a licensed image when one exists; otherwise an original, quiet
 * graphite placeholder. Real images must carry licence/credit metadata (ImageAsset).
 */
export function HospitalImage({ asset, height = 160, width, seed = 'medt', label, rounded = true, noteOnTop }: Props) {
  const radius = rounded ? radii.md : 0;
  if (asset?.uri) {
    return <Image source={{ uri: asset.uri }} accessibilityLabel={asset.alt} style={{ height, width, borderRadius: radius, backgroundColor: colors.surfaceSunken }} />;
  }
  const tint = tintFor(seed);
  return (
    <View
      style={[styles.placeholder, { height, width, borderRadius: radius, backgroundColor: tint }]}
      accessible
      accessibilityLabel={`${asset?.alt ?? 'Photo'}: no licensed photo yet`}
    >
      {label ? (
        <AppText variant="title" tone="inverse" style={styles.initials}>
          {label}
        </AppText>
      ) : (
        <Ionicons name="business" size={32} color="rgba(255,255,255,0.9)" importantForAccessibility="no" />
      )}
      <View style={[styles.tag, noteOnTop ? styles.tagTop : styles.tagBottom]}>
        <Ionicons name="image-outline" size={11} color={colors.inkInverse} importantForAccessibility="no" />
        <AppText variant="caption" tone="inverse">Photo placeholder</AppText>
      </View>
    </View>
  );
}

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && w !== 'Demo')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { fontSize: 32, lineHeight: 38, fontWeight: '600', letterSpacing: -0.5, opacity: 0.92 },
  tagTop: { top: spacing.sm },
  tagBottom: { bottom: spacing.sm },
  tag: { position: 'absolute', left: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill },
});
