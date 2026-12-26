import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { useAuth } from '../../src/store';
import { useT } from '../../src/i18n';
import Header from '../../src/Header';
import { useDriveLive, useDrive } from '../../src/ride';
import { startRing, stopRing } from '../../src/sound';

export default function TabsLayout() {
  const t = useT();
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
        headerShown: true,
        header: () => <Header />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700' },
        tabBarActiveBackgroundColor: 'transparent',
        tabBarItemStyle: { borderRadius: 18, marginHorizontal: 4, marginVertical: 4 },
        tabBarStyle: { height: 70, paddingBottom: 8, paddingTop: 6, backgroundColor: '#fff', borderTopWidth: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 16, shadowColor: '#0E2F38', shadowOpacity: 0.08, shadowRadius: 12 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('home'), tabBarIcon: icon('home'), tabBarBadge: n > 0 && !busy ? n : undefined }} />
      <Tabs.Screen name="leaderboard" options={{ title: t('leaderboard'), tabBarIcon: icon('trophy') }} />
      <Tabs.Screen name="earnings" options={{ title: t('earnings'), tabBarIcon: icon('wallet') }} />
      <Tabs.Screen name="profile" options={{ title: t('account'), tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
