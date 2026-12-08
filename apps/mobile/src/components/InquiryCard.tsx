import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { InquirySummary } from '@medt/shared';
import { useHospitalNames } from '@/hooks/useHospitalNames';
import { formatDate, specialtyName } from '@/lib/format';
import { colors, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { StatusPill } from './StatusPill';

export function InquiryCard({ item, onPress, showInitials }: { item: InquirySummary; onPress: () => void; showInitials?: boolean }) {
  const names = useHospitalNames(item.hospitalIds);
  const target = item.hospitalIds.length ? names : 'Coordinator to suggest hospitals';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Inquiry ${item.reference}, ${specialtyName(item.specialtyId)}, ${target}. Open details.`}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surfaceSunken }]}
    >
      <View style={styles.row}>
        {showInitials ? (
          <View style={styles.avatar} importantForAccessibility="no-hide-descendants">
            <AppText variant="smallStrong" tone="primary">{item.patientInitials}</AppText>
          </View>
        ) : null}
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="bodyStrong">{specialtyName(item.specialtyId)}</AppText>
          <AppText variant="small" tone="muted" numberOfLines={2}>{target}</AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.inkSubtle} importantForAccessibility="no" />
      </View>
      <StatusPill status={item.status} closedReason={item.closedReason} />
      <AppText variant="caption" tone="subtle">
        {item.reference} · Updated {formatDate(item.updatedAt)}
        {item.hasConfirmedAppointment ? ' · Consultation confirmed' : ''}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
