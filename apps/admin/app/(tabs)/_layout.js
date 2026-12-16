import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';

// Classic bar with an orange line on top of the active tab.
export default function TabsLayout() {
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
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('receipt', 'receipt-outline') }} />
      <Tabs.Screen name="riders" options={{ title: 'Riders', tabBarIcon: icon('bicycle', 'bicycle-outline') }} />
      <Tabs.Screen name="money" options={{ title: 'Money', tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('menu', 'menu-outline') }} />
    </Tabs>
  );
}
