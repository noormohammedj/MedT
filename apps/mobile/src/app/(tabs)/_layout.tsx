import { Tabs } from 'expo-router/tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, type ColorValue } from 'react-native';
import { colors, typography } from '@/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;

const icon = (name: IconName, focusedName: IconName) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? focusedName : name} color={typeof color === "string" ? color : undefined} size={size} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarStyle: { backgroundColor: 'rgba(255,255,255,0.94)', borderTopColor: colors.border, ...(Platform.OS === 'web' ? { height: 64, paddingBottom: 8 } : null) },
        tabBarLabelStyle: { fontSize: typography.caption.fontSize, fontWeight: typography.caption.fontWeight },
        headerStyle: { backgroundColor: colors.surface },
        headerShadowVisible: false,
        headerTitleStyle: { ...typography.bodyStrong, color: colors.ink },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explore', headerShown: false, tabBarIcon: icon('compass-outline', 'compass') }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved', tabBarIcon: icon('bookmark-outline', 'bookmark') }} />
      <Tabs.Screen name="journey" options={{ title: 'My journey', tabBarIcon: icon('map-outline', 'map') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('person-circle-outline', 'person-circle') }} />
    </Tabs>
  );
}
