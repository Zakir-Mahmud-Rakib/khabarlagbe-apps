import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { useT } from '../../src/i18n';

export default function TabsLayout() {
  const t = useT();
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        tabBarStyle: { height: 72, paddingBottom: 12, paddingTop: 8, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('Home'), tabBarIcon: icon('home') }} />
      <Tabs.Screen name="offers" options={{ title: t('Offers'), tabBarIcon: icon('pricetag') }} />
      <Tabs.Screen name="orders" options={{ title: t('Orders'), tabBarIcon: icon('receipt') }} />
      <Tabs.Screen name="profile" options={{ title: t('Profile'), tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
