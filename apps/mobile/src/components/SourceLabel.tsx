import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { InfoSource } from '@medt/shared';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

const SOURCES: Record<InfoSource, { label: string; icon: keyof typeof Ionicons.glyphMap; fg: string; bg: string }> = {
  hospital_provided: { label: 'Hospital-provided', icon: 'business-outline', fg: colors.info, bg: colors.infoSoft },
  medt_coordination: { label: 'MedT coordination', icon: 'people-outline', fg: colors.primary, bg: colors.primarySoft },
  patient_review: { label: 'Patient review', icon: 'chatbubble-ellipses-outline', fg: colors.accent, bg: colors.accentSoft },
  estimate: { label: 'Estimate', icon: 'calculator-outline', fg: colors.warning, bg: colors.warningSoft },
};

export const SOURCE_LABEL_TEXT: Record<InfoSource, string> = Object.fromEntries(
  Object.entries(SOURCES).map(([k, v]) => [k, v.label]),
) as Record<InfoSource, string>;

/** Tells the reader who a piece of information comes from. */
export function SourceLabel({ source }: { source: InfoSource }) {
  const s = SOURCES[source];
  return (
    <View style={[styles.wrap, { backgroundColor: s.bg }]} accessible accessibilityLabel={`Source: ${s.label}`}>
      <Ionicons name={s.icon} size={12} color={s.fg} importantForAccessibility="no" />
      <AppText variant="caption" style={{ color: s.fg }}>
        {s.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radii.sm },
});
