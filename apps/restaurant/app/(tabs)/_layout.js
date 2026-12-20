import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { useShop, useLabels } from '../../src/shop';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import useNewOrderRing from '../../src/useNewOrderRing';
import NewOrderAlert from '../../src/NewOrderAlert';

export default function TabsLayout() {
  const { waiting } = useNewOrderRing();
  const L = useLabels();
  // Learn the shop type on start and keep trying until the server answers.
  useEffect(() => {
    const st = useShop.getState();
    st.clear();
    let on = true;
    const go = async () => { if (!(await st.load()) && on) timer = setTimeout(go, 4000); };
    let timer = setTimeout(go, 0);
    return () => { on = false; clearTimeout(timer); };
  }, []);
  const pharmacy = L.kind === 'pharmacy';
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
        <Tabs.Screen name="rx" options={{ title: 'Prescriptions', tabBarIcon: icon('medkit'), href: pharmacy ? undefined : null }} />
        <Tabs.Screen name="menu" options={{ title: L.tabMenu, tabBarIcon: icon(L.menuIcon), href: pharmacy ? null : undefined }} />
        <Tabs.Screen name="ads" options={{ title: 'Ads', tabBarIcon: icon('megaphone') }} />
        <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet') }} />
        <Tabs.Screen name="restaurant" options={{ title: L.tabShop, tabBarIcon: icon(L.shopIcon) }} />
      </Tabs>
      <NewOrderAlert />
    </>
  );
}
