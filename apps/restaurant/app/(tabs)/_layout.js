import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import useNewOrderRing from '../../src/useNewOrderRing';
import NewOrderAlert from '../../src/NewOrderAlert';

export default function TabsLayout() {
  const { waiting } = useNewOrderRing();
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontWeight: '700' },
          tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, borderTopColor: colors.border },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Orders', tabBarIcon: icon('receipt'), tabBarBadge: waiting > 0 ? waiting : undefined }} />
        <Tabs.Screen name="menu" options={{ title: 'Menu', tabBarIcon: icon('restaurant') }} />
        <Tabs.Screen name="ads" options={{ title: 'Ads', tabBarIcon: icon('megaphone') }} />
        <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet') }} />
        <Tabs.Screen name="restaurant" options={{ title: 'Restaurant', tabBarIcon: icon('storefront') }} />
      </Tabs>
      <NewOrderAlert />
    </>
  );
}
