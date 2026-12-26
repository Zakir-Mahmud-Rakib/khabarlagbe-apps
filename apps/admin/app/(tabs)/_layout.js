import { Pressable, Text, View } from 'react-native';
import { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { can, usePerms } from '../../src/perms';
import { useAuth } from '../../src/store';
import { Ionicons } from '../../src/Icon';
import { colors } from '../../src/theme';

// Classic bar with an orange line on top of the active tab.
export default function TabsLayout() {
  const token = useAuth((st) => st.token);
  const load = usePerms((st) => st.load);
  const ps = usePerms();
  useEffect(() => { if (token) load(); }, [token]);
  if (token && !ps.loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF7F2', padding: 24 }}>
        <Text style={{ color: '#6B6A7A', marginBottom: 14, textAlign: 'center' }}>{ps.failed ? 'Could not load what you may open. Check the internet.' : 'Loading…'}</Text>
        {ps.failed ? <Pressable onPress={load} style={{ backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 28, paddingVertical: 14 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text></Pressable> : null}
      </View>
    );
  }
  const show = (menus) => (menus.some((m) => can(ps, m)) ? undefined : null);
  const icon = (name, outline) => ({ color, size, focused }) => (
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          position: 'absolute',
          top: -9,
          width: 40,
          height: 3,
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          backgroundColor: focused ? colors.primary : 'transparent',
        }}
      />
      <Ionicons name={focused ? name : outline} size={size + 2} color={color} />
    </View>
  );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#8A7F76',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginTop: 2 },
        tabBarStyle: {
          height: 68,
          paddingBottom: 10,
          paddingTop: 10,
          backgroundColor: '#fff',
          borderTopWidth: 0,
          shadowColor: '#A05010',
          shadowOpacity: 0.14,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ href: show(['dashboard']), title: 'Home', tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tabs.Screen name="orders" options={{ href: show(['orders']), title: 'Orders', tabBarIcon: icon('receipt', 'receipt-outline') }} />
      <Tabs.Screen name="riders" options={{ href: show(['riders']), title: 'Riders', tabBarIcon: icon('bicycle', 'bicycle-outline') }} />
      <Tabs.Screen name="money" options={{ href: show(['accounts', 'ledger', 'pnl', 'acc_overview', 'acc_money', 'acc_cash', 'acc_daily']), title: 'Money', tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('menu', 'menu-outline') }} />
    </Tabs>
  );
}
