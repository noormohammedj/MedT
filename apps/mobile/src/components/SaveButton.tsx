import { Pressable, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, shadow, touchTarget } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

/** Bookmark toggle. `floating` renders a white circle for use over images. */
export function SaveButton({ hospitalId, hospitalName, floating }: { hospitalId: string; hospitalName: string; floating?: boolean }) {
  const { isSaved, toggleSaved } = useApp();
  const saved = isSaved(hospitalId);
  return (
    <Pressable
      onPress={() => void toggleSaved(hospitalId)}
      accessibilityRole="button"
      accessibilityLabel={saved ? `Remove ${hospitalName} from saved` : `Save ${hospitalName}`}
      accessibilityState={{ selected: saved }}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, floating && styles.floating, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={saved ? 'heart' : 'heart-outline'} size={22} color={saved ? colors.cta : floating ? colors.ink : colors.inkMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
  floating: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, ...shadow.card },
});
