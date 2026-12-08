import { Pressable, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, touchTarget } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

export function SaveButton({ hospitalId, hospitalName }: { hospitalId: string; hospitalName: string }) {
  const { isSaved, toggleSaved } = useApp();
  const saved = isSaved(hospitalId);
  return (
    <Pressable
      onPress={() => void toggleSaved(hospitalId)}
      accessibilityRole="button"
      accessibilityLabel={saved ? `Remove ${hospitalName} from saved` : `Save ${hospitalName}`}
      accessibilityState={{ selected: saved }}
      hitSlop={8}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={22} color={saved ? colors.primary : colors.inkMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
});
