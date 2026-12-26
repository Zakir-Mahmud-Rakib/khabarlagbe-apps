import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useMe } from '../../src/me';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import useRiderLive from '../../src/useRiderLive';
import NewJobAlert from '../../src/NewJobAlert';

export default function TabsLayout() {
  useRiderLive();
  const router = useRouter();
  const loadMe = useMe((s) => s.load);
  // A new rider has no vehicle yet: first choose Bike or Cycle, then send documents.
  useEffect(() => { loadMe().then((u) => { if (u && u.role === 'rider' && !u.rider?.vehicleType) router.replace('/setup'); }); }, []);
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontWeight: '700' },
          tabBarItemStyle: { borderRadius: 18, marginHorizontal: 4, marginVertical: 4 },
          tabBarStyle: { height: 70, paddingBottom: 8, paddingTop: 6, backgroundColor: '#fff', borderTopWidth: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 16, shadowColor: '#0E2F38', shadowOpacity: 0.08, shadowRadius: 12 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
        <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('receipt') }} />
        <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet') }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
      </Tabs>
      <NewJobAlert />
    </>
  );
}
