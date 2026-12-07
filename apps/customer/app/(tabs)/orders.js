import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { STATUS_COLOR, STATUS_LABEL } from '../../src/status';
import { useAuth } from '../../src/store';
import Guest from '../../src/Guest';
import { colors, radius, shadow, taka } from '../../src/theme';

export default function Orders() {
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const { orders } = await api.get('/orders/my');
      setOrders(orders);
    } catch (e) {
      setError(e.message);
      setOrders((p) => p || []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (token) load();
    }, [load, token])
  );

  if (!token) return <Guest icon="receipt-outline" title="Your orders" text="Log in to see your orders and track deliveries." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Text style={{ fontSize: 24, fontWeight: '800', paddingHorizontal: 18, paddingTop: 60, paddingBottom: 12, color: colors.text }}>My orders</Text>
      {orders === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o._id}
          contentContainerStyle={{ padding: 16, paddingTop: 4 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.primary}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', marginTop: 60, color: error ? colors.danger : colors.muted }}>{error || 'No orders yet'}</Text>
          }
          renderItem={({ item: o }) => (
            <Pressable
              onPress={() => router.push(`/order/${o._id}`)}
              style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 16, marginBottom: 12 }, shadow]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, flex: 1 }} numberOfLines={1}>
                  {o.restaurant?.name || 'Restaurant'}
                </Text>
                <Text style={{ color: STATUS_COLOR[o.status], fontWeight: '700' }}>{STATUS_LABEL[o.status]}</Text>
              </View>
              <Text style={{ color: colors.muted, marginTop: 4 }} numberOfLines={1}>
                {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  #{o.orderNo} · {new Date(o.createdAt).toLocaleDateString()}
                </Text>
                <Text style={{ fontWeight: '800', color: colors.text }}>{taka(o.total)}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
