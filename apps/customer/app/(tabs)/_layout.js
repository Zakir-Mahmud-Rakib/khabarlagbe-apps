import { Pressable, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { useCart } from '../../src/store';
import { useT } from '../../src/i18n';

// Visible order. The Cart sits in the middle as a floating button.
const ORDER = ['home', 'offers', 'basket', 'orders', 'profile'];
const META = {
  home: ['Home', 'home-outline', 'home'],
  offers: ['Offers', 'pricetag-outline', 'pricetag'],
  basket: ['Cart', 'cart-outline', 'cart'],
  orders: ['Orders', 'receipt-outline', 'receipt'],
  profile: ['Profile', 'person-outline', 'person'],
};

function Bar({ state, navigation }) {
  const router = useRouter();
  const t = useT();
  const count = useCart((s) => s.items.reduce((n, x) => n + x.quantity, 0));
  const current = state.routes[state.index]?.name;

  const go = (name) => {
    if (name === 'basket') return router.push('/cart');
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const ev = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (current !== name && !ev.defaultPrevented) navigation.navigate(name);
  };

  return (
    <View style={{ backgroundColor: 'transparent' }}>
      <View
        style={{
          height: 64,
          backgroundColor: '#fff',
          flexDirection: 'row',
          alignItems: 'center',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          shadowColor: '#A05010',
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
          paddingBottom: 4,
        }}
      >
        {ORDER.map((name) => {
          const [rawLabel, off, on] = META[name];
          const label = t(rawLabel);
          if (name === 'basket') {
            return (
              <View key={name} style={{ flex: 1, alignItems: 'center' }}>
                <Pressable
                  onPress={() => go(name)}
                  accessibilityLabel="Cart"
                  style={{
                    position: 'absolute',
                    top: -26,
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: colors.primary,
                    borderWidth: 4,
                    borderColor: colors.page,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: colors.primary,
                    shadowOpacity: 0.35,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 8,
                  }}
                >
                  <Ionicons name="cart" size={24} color="#fff" />
                  {count > 0 ? (
                    <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brand, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{count > 99 ? '99+' : count}</Text>
                    </View>
                  ) : null}
                </Pressable>
                <Text style={{ marginTop: 34, fontSize: 11, fontWeight: '700', color: colors.muted }}>{label}</Text>
              </View>
            );
          }
          const active = current === name;
          return (
            <Pressable key={name} onPress={() => go(name)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 64 }}>
              <Ionicons name={active ? on : off} size={23} color={active ? colors.primary : colors.muted} />
              <Text style={{ fontSize: 11, fontWeight: '700', marginTop: 2, color: active ? colors.primary : colors.muted }}>{label}</Text>
              <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: active ? colors.primary : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <Bar {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="offers" options={{ title: 'Offers' }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="basket" options={{ title: 'Cart' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
