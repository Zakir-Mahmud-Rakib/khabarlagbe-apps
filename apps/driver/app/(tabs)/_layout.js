import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { useAuth } from '../../src/store';
import { useDriveLive, useDrive } from '../../src/ride';
import { startRing, stopRing } from '../../src/sound';

export default function TabsLayout() {
  const token = useAuth((s) => s.token);
  useDriveLive(token);
  const n = useDrive((s) => s.requests.filter((r) => !r.myBid).length);
  const busy = useDrive((s) => !!s.active);
  // A short ring while there are new requests nobody has answered yet.
  useEffect(() => {
    if (n > 0 && !busy) startRing('new_order'); else stopRing('new_order');
    return () => { stopRing('new_order'); };
  }, [n > 0 && !busy]);
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700' },
        tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Rides', tabBarIcon: icon('car'), tabBarBadge: n > 0 && !busy ? n : undefined }} />
      <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
