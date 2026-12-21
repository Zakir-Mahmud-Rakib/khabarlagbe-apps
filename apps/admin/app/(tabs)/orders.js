import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '../../src/Icon';
import Screen from '../../src/Screen';
import FilterBar from '../../src/FilterBar';
import OrderActions from '../../src/OrderActions';
import { canEdit, usePerms } from '../../src/perms';
import useLoad from '../../src/useLoad';
import { Card, Empty, ErrorText, Pill } from '../../src/ui';
import { when } from '../../src/ui';
import { colors, taka } from '../../src/theme';

const FILTERS = [['', 'All'], ['pending', 'New'], ['preparing', 'Preparing'], ['ready', 'Ready'], ['picked_up', 'On the way'], ['delivered', 'Done'], ['cancelled', 'Cancelled']];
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

const PREP = { restaurant: 'Cooking', grocery: 'Packing', pharmacy: 'Preparing' };
const KIND_TAG = { grocery: 'Grocery', pharmacy: 'Pharmacy' };
const STEP = { pending: 0, accepted: 1, preparing: 1, ready: 2, picked_up: 3, delivered: 4 };
function Timeline({ status, kind }) {
  const at = STEP[status];
  if (at == null) return null;
  const names = ['Placed', PREP[kind] || 'Cooking', 'Ready', 'Pickup', 'Done'];
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {names.map((n, i) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', flex: i < names.length - 1 ? 1 : 0 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: i <= at ? colors.primary : '#E8DDD2' }} />
            {i < names.length - 1 ? <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i < at ? colors.primary : '#E8DDD2' }} /> : null}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        {names.map((n, i) => <Text key={n} style={{ fontSize: 11, color: i <= at ? colors.primary : colors.muted }}>{n}</Text>)}
      </View>
    </View>
  );
}

export default function Orders() {
  const params = useLocalSearchParams();
  const [f, setF] = useState('');
  useEffect(() => {
    if (params.f) setF(params.f === 'all' ? '' : String(params.f));
  }, [params.f]);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const okDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
  const qs = [f && `status=${f}`, q.trim() && `q=${encodeURIComponent(q.trim())}`, okDate(from) && `from=${from}`, okDate(to) && `to=${to}`].filter(Boolean).join('&');
  const ps = usePerms();
  const { data, error, refreshing, refresh } = useLoad('/admin/orders' + (qs ? `?${qs}` : ''), 15000);
  const orders = data?.orders;
  return (
    <Screen title="Orders" sub={orders ? `${orders.length} shown` : ''} refreshing={refreshing} onRefresh={refresh}>
      <FilterBar q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} placeholder="Order number, customer, phone or shop" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 6 }}>
        {FILTERS.map(([k, l]) => (
          <Pressable key={k} onPress={() => setF(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: f === k ? colors.primary : '#fff', shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: f === k ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ErrorText>{error}</ErrorText>
      {!orders && !error && <Empty icon="⏳" text="Loading…" />}
      {orders && !orders.length && <Empty icon="🧾" text="No orders" />}
      {orders?.map((o) => {
        let [l, fg, bg] = LOOK[o.status] || [o.status, '#444', '#EFEFEF'];
        if (o.status === 'preparing' && PREP[o.restaurant?.kind]) l = PREP[o.restaurant.kind];
        return (
          <Card key={o._id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>{(o.customer?.name || '?').trim().charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{o.customer?.name || 'Customer'}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>#{o.orderNo} · {o.restaurant?.name}{KIND_TAG[o.restaurant?.kind] ? ` · ${KIND_TAG[o.restaurant.kind]}` : ''}</Text>
                {o.scheduledFor ? <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>Scheduled for {new Date(o.scheduledFor).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })}</Text> : null}
              </View>
              <Pill text={l} color={fg} bg={bg} />
            </View>
            <Timeline status={o.status} kind={o.restaurant?.kind} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{taka(o.total)}</Text>
              <Text style={{ flex: 1, fontSize: 12, marginLeft: 12, color: o.rider ? colors.muted : colors.danger, fontWeight: o.rider ? '400' : '700' }}>
                {o.rider ? `Rider: ${o.rider.name}` : ['delivered', 'cancelled', 'rejected'].includes(o.status) ? when(o.createdAt) : 'No rider yet'}
              </Text>
              {o.customer?.phone ? (
                <Pressable onPress={() => Linking.openURL(`tel:${o.customer.phone}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primarySoft, paddingHorizontal: 12, height: 36, borderRadius: 12 }}>
                  <Ionicons name="call" size={16} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontWeight: '800' }}>Call</Text>
                </Pressable>
              ) : null}
            </View>
            {canEdit(ps, 'orders') ? <OrderActions order={o} onChanged={refresh} /> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
