import { useEffect, useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useShop, useLabels } from '../../src/shop';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { P } from '../../src/pharma';
import useNewOrderRing from '../../src/useNewOrderRing';
import NewOrderAlert from '../../src/NewOrderAlert';

export default function TabsLayout() {
  const { waiting } = useNewOrderRing();
  const L = useLabels();
  // Learn the shop type on start and keep trying until the server answers.
  useEffect(() => {
    const st = useShop.getState();
    let on = true;
    const go = async () => { if (!(await st.load()) && on) timer = setTimeout(go, 4000); };
    let timer = setTimeout(go, 0);
    return () => { on = false; clearTimeout(timer); };
  }, []);
  const pharmacy = L.kind === 'pharmacy';
  const router = useRouter();
  // pharmacy logins open on their own Home tab
  useEffect(() => {
    if (!pharmacy) return;
    // wait until the navigator is mounted; navigating on the first render crashes
    const t = setTimeout(() => { try { router.replace('/phome'); } catch (e) {} }, 150);
    return () => clearTimeout(t);
  }, [pharmacy]);
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: pharmacy ? P.primary : colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontWeight: '700' },
          tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, borderTopColor: colors.border },
        }}
      >
        <Tabs.Screen name="phome" options={{ title: 'হোম', tabBarIcon: icon('home'), href: pharmacy ? undefined : null }} />
        <Tabs.Screen name="rx" options={{ title: 'অনুরোধ', tabBarIcon: icon('document-text'), href: pharmacy ? undefined : null }} />
        <Tabs.Screen name="porders" options={{ title: 'অর্ডার', tabBarIcon: icon('receipt'), href: pharmacy ? undefined : null, tabBarBadge: pharmacy && waiting > 0 ? waiting : undefined }} />
        <Tabs.Screen name="paccount" options={{ title: 'অ্যাকাউন্ট', tabBarIcon: icon('person-circle'), href: pharmacy ? undefined : null }} />
        <Tabs.Screen name="index" options={{ title: 'Orders', tabBarIcon: icon('receipt'), tabBarBadge: waiting > 0 ? waiting : undefined, href: pharmacy ? null : undefined }} />
        <Tabs.Screen name="menu" options={{ title: L.tabMenu, tabBarIcon: icon(L.menuIcon), href: pharmacy ? null : undefined }} />
        <Tabs.Screen name="ads" options={{ title: 'Ads', tabBarIcon: icon('megaphone'), href: pharmacy ? null : undefined }} />
        <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet'), href: pharmacy ? null : undefined }} />
        <Tabs.Screen name="restaurant" options={{ title: L.tabShop, tabBarIcon: icon(L.shopIcon), href: pharmacy ? null : undefined }} />
      </Tabs>
      <NewOrderAlert />
    </>
  );
}
