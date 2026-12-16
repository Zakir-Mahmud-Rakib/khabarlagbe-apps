import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { Card, Empty, ErrorText, Pill } from '../../src/ui';
import { when } from '../../src/ui';
import { colors, taka } from '../../src/theme';

const FILTERS = [['', 'All'], ['pending', 'New'], ['preparing', 'Cooking'], ['ready', 'Ready'], ['picked_up', 'On the way'], ['delivered', 'Done'], ['cancelled', 'Cancelled']];
const LOOK = {
  pending: ['New', '#7A4100', '#FDE9D4'],
  accepted: ['Accepted', '#7A4100', '#FDE9D4'],
  preparing: ['Cooking', '#7A4100', '#FDE9D4'],
  ready: ['Ready', '#0C447C', '#E6F1FB'],
  picked_up: ['On the way', '#085041', '#E1F5EE'],
  delivered: ['Delivered', '#444', '#EFEFEF'],
  cancelled: ['Cancelled', '#791F1F', '#FCEBEB'],
  rejected: ['Rejected', '#791F1F', '#FCEBEB'],
};

export default function Orders() {
  const [f, setF] = useState('');
  const { data, error, refreshing, refresh } = useLoad('/admin/orders' + (f ? `?status=${f}` : ''), 15000);
  const orders = data?.orders;
  return (
    <Screen title="Orders" sub={orders ? `${orders.length} shown` : ''} refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {FILTERS.map(([k, l]) => (
          <Pressable key={k} onPress={() => setF(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: f === k ? colors.primary : '#fff', borderWidth: 1, borderColor: f === k ? colors.primary : colors.border }}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: f === k ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      {!orders && !error && <Empty icon="⏳" text="Loading…" />}
      {orders && !orders.length && <Empty icon="🧾" text="No orders" />}
      {orders?.map((o) => {
        const [l, fg, bg] = LOOK[o.status] || [o.status, '#444', '#EFEFEF'];
        return (
          <Card key={o._id}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, fontWeight: '800', color: colors.text }}>#{o.orderNo}</Text>
              <Pill text={l} color={fg} bg={bg} />
            </View>
            <Text style={{ color: colors.text, marginTop: 6 }}>{o.restaurant?.name} · {taka(o.total)}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{o.customer?.name} · {when(o.createdAt)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Text style={{ flex: 1, fontSize: 12, color: o.rider ? colors.muted : colors.danger, fontWeight: o.rider ? '400' : '700' }}>
                {o.rider ? `Rider: ${o.rider.name}` : ['delivered', 'cancelled', 'rejected'].includes(o.status) ? '' : 'No rider yet'}
              </Text>
              {o.customer?.phone ? <Text onPress={() => Linking.openURL(`tel:${o.customer.phone}`)} style={{ color: colors.primary, fontWeight: '800' }}>Call customer</Text> : null}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
