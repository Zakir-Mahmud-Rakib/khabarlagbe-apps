import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { useCart } from '../../src/store';

export default function TabsLayout() {
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  const router = useRouter();
  const count = useCart((s) => s.items.reduce((n, x) => n + x.quantity, 0));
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
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="offers" options={{ title: 'Offers', tabBarIcon: icon('pricetag') }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('receipt') }} />
      <Tabs.Screen name="basket" options={{ title: 'Cart', tabBarIcon: icon('cart'), tabBarBadge: count > 0 ? count : undefined }} listeners={{ tabPress: (e) => { e.preventDefault(); router.push('/cart'); } }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
