import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii, spacing, touchTarget } from '@/theme/tokens';
import { AppText } from './AppText';

export interface SheetOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface Props<T extends string> {
  visible: boolean;
  title: string;
  options: SheetOption<T>[];
  value: T | undefined;
  onSelect: (value: T | undefined) => void;
  onClose: () => void;
  clearLabel?: string;
}

/** Bottom sheet with a single-choice list (native-feeling picker). */
export function SelectSheet<T extends string>({ visible, title, options, value, onSelect, onClose, clearLabel }: Props<T>) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} accessibilityViewIsModal>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <AppText variant="heading" style={{ flex: 1 }}>
            {title}
          </AppText>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} style={styles.close}>
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 460 }} accessibilityRole="radiogroup">
          {clearLabel ? <Row label={clearLabel} selected={value === undefined} onPress={() => onSelect(undefined)} icon="apps-outline" /> : null}
          {options.map((o) => (
            <Row key={o.value} label={o.label} description={o.description} icon={o.icon} selected={value === o.value} onPress={() => onSelect(o.value)} />
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function Row({ label, description, icon, selected, onPress }: { label: string; description?: string; icon?: keyof typeof Ionicons.glyphMap; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.primarySoft }]}
    >
      {icon ? (
        <View style={[styles.icon, selected && { backgroundColor: colors.primary }]}>
          <Ionicons name={icon} size={18} color={selected ? colors.inkInverse : colors.primary} importantForAccessibility="no" />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText variant={selected ? 'bodyStrong' : 'body'}>{label}</AppText>
        {description ? (
          <AppText variant="small" tone="subtle">
            {description}
          </AppText>
        ) : null}
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} importantForAccessibility="no" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, paddingBottom: spacing.md },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginTop: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  close: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center', marginRight: -spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
