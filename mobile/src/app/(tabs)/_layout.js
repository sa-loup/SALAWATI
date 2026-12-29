import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { colors } from '../../lib/theme';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

export default function TabLayout() {
  const { t } = useApp();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.tabBar, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.bgBottom },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabPrayers, tabBarIcon: icon('time-outline') }} />
      <Tabs.Screen name="qibla" options={{ title: t.tabQibla, tabBarIcon: icon('compass-outline') }} />
      <Tabs.Screen name="tasbih" options={{ title: t.tabTasbih, tabBarIcon: icon('ellipse-outline') }} />
      <Tabs.Screen name="calendar" options={{ title: t.tabCalendar, tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="settings" options={{ title: t.tabSettings, tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
