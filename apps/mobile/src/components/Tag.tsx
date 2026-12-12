import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

type Tone = 'neutral' | 'primary' | 'success' | 'accent';
const tones: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceSunken, fg: colors.inkMuted },
  primary: { bg: colors.primarySoft, fg: colors.primaryText },
  success: { bg: colors.successSoft, fg: colors.success },
  accent: { bg: colors.accentSoft, fg: colors.accent },
};

/** Small, non-interactive label for facilities and highlights. */
export function Tag({ label, icon, tone = 'neutral' }: { label: string; icon?: keyof typeof Ionicons.glyphMap; tone?: Tone }) {
  const t = tones[tone];
  return (
    <View style={[styles.tag, { backgroundColor: t.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={t.fg} importantForAccessibility="no" /> : null}
      <AppText variant="caption" style={{ color: t.fg }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radii.pill },
});
