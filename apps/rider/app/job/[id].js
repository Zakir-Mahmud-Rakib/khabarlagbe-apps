import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { colors, taka } from '../../src/theme';
import { Card, ErrorText, Pill } from '../../src/ui';
import SlideButton from '../../src/SlideButton';
import JobMap from '../../src/JobMap';
import { activeJobs, useJobs } from '../../src/jobs';

const mapsTo = (c) => c && Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${c[1]},${c[0]}&travelmode=driving`);
const call = (p) => p && Linking.openURL(`tel:${p}`);

// A broken map must never blank the whole job screen.
class SafeMap extends React.Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? null : this.props.children; }
}

function Action({ icon, label, onPress, badge }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: '#C9DCE2', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={{ color: colors.primary, fontWeight: '800' }}>{label}</Text>
      {badge > 0 ? (
        <View style={{ position: 'absolute', top: -6, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function Job() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { mine, load } = useJobs();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const o = (mine || []).find((x) => x._id === id);
    if (o) setOrder(o);
    else if (mine) load();
  }, [mine, id]);

  const loadUnread = useCallback(async () => {
    try {
      const d = await api.get(`/orders/${id}/messages/unread`);
      setUnread(d.unread || 0);
    } catch {}
  }, [id]);
  useFocusEffect(useCallback(() => { loadUnread(); }, [loadUnread]));
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const on = (p) => p.orderId === id && p.message?.senderRole === 'customer' && setUnread((n) => n + 1);
    socket.on('chat:message', on);
    return () => socket.off('chat:message', on);
  }, [id]);

  if (!order) return <View style={{ flex: 1, backgroundColor: colors.page, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.muted }}>Loading the job…</Text></View>;

  const others = activeJobs(mine).filter((x) => x._id !== order._id);
  const items = Array.isArray(order.items) ? order.items : [];
  const resto = !order.restaurant?.kind || order.restaurant.kind === 'restaurant';
  const shopWord = resto ? 'restaurant' : order.restaurant.kind === 'pharmacy' ? 'pharmacy' : 'shop';
  const cooking = order.status === 'preparing';
  const pickup = order.status === 'ready' || cooking;
  const delivered = order.status === 'delivered';
  const dead = ['cancelled', 'rejected'].includes(order.status);
  const cod = order.paymentMethod === 'cod' && !dead;
  const rc = order.restaurant?.location?.coordinates;
  const cc = order.deliveryAddress?.location?.coordinates;

  const advance = async () => {
    setBusy(true);
    setError('');
    try {
      await api.patch(`/orders/${order._id}/status`, { status: pickup ? 'picked_up' : 'delivered' });
      await load();
      if (!pickup) router.replace({ pathname: '/done', params: { id: order._id } });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const Step = ({ on, label }) => (
    <View style={{ flex: 1, gap: 6 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: on ? colors.primary : '#D9D0C7' }} />
      <Text style={{ fontSize: 11, fontWeight: on ? '800' : '500', color: on ? colors.text : colors.muted }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 120 }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 6 }}><Step on label="Pickup" /><Step on={!pickup} label="Deliver" /></View>
        <Text style={{ fontSize: 26, fontWeight: '800', marginTop: 16 }}>{pickup ? `Go to ${order.restaurant?.name}` : delivered ? 'Delivered' : `Deliver to ${order.customer?.name || 'customer'}`}</Text>
        <Text style={{ color: colors.muted, marginTop: 4 }}>{String((pickup ? order.restaurant?.address : order.deliveryAddress?.line) || '')}</Text>
        {order.distanceKm ? <View style={{ marginTop: 10, flexDirection: 'row', gap: 8 }}><Pill text={`Trip ${order.distanceKm} km`} /><Pill text={`You earn ${taka((order.deliveryFee || 0) + (order.tip || 0))}`} color="#2F7D16" bg="#F1F9EC" /></View> : null}
        {others.map((o2, i) => (
          <Pressable key={o2._id} onPress={() => router.replace(`/job/${o2._id}`)} style={{ marginTop: 12, backgroundColor: colors.accent, borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="layers" size={20} color={colors.primary} />
            <Text style={{ flex: 1, marginLeft: 10, color: colors.primary, fontWeight: '800' }}>Your other order: #{o2.orderNo} · {o2.status === 'picked_up' ? `deliver to ${o2.customer?.name || 'customer'}` : `go to ${o2.restaurant?.name}`}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Pressable>
        ))}
        {!!order.note && !pickup && <Card style={{ marginTop: 12, backgroundColor: '#fff' }}><Text><Text style={{ fontWeight: '800' }}>Note: </Text>{order.note}</Text></Card>}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Action icon="navigate" label="Navigate" onPress={() => mapsTo(pickup ? rc : cc)} />
          <Action icon="call" label={pickup ? `Call ${shopWord}` : 'Call customer'} onPress={() => call(pickup ? order.restaurant?.phone : order.deliveryAddress?.phone || order.customer?.phone)} />
        </View>
        {!delivered && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Action icon="chatbubble-ellipses-outline" label="Message customer" badge={unread} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: order._id } })} />
          </View>
        )}

        <SafeMap><JobMap rc={rc} cc={cc} pickup={pickup} shopWord={shopWord} /></SafeMap>

        {cooking && (
          <Card style={{ marginTop: 14, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: '#C9DCE2' }}>
            <Text style={{ fontWeight: '800', color: colors.primary }}>{resto ? 'Food is being cooked' : 'Order is being packed'}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>Head to the {shopWord} now. You get a ring the moment the order is ready, then slide to confirm pickup.</Text>
          </Card>
        )}

        {!pickup && !dead && (
          <View style={{ marginTop: 14, borderRadius: 18, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: '#C9DCE2', padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.primary }}>{cod ? 'Collect cash' : 'Already paid online'}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{resto ? 'Food' : 'Items'} {taka(order.subtotal)} · Delivery {taka(order.deliveryFee)}{order.tip ? ` · Tip ${taka(order.tip)}` : ''}{order.platformFee ? ` · Fee ${taka(order.platformFee)}` : ''}</Text>
            </View>
            <Text style={{ fontSize: 30, fontWeight: '800' }}>{cod ? taka(order.total) : taka(0)}</Text>
          </View>
        )}

        <Card style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontWeight: '800' }}>Order #{order.orderNo}</Text><Text style={{ color: colors.muted, fontWeight: '700' }}>{items.length} item{items.length > 1 ? 's' : ''}</Text></View>
          <View style={{ marginTop: 6 }}>{items.map((it, i) => <Text key={i} style={{ color: colors.muted, lineHeight: 22 }}>{String(it?.quantity ?? '')} × {String(it?.name ?? '')}</Text>)}</View>
        </Card>
        <ErrorText>{error}</ErrorText>
      </ScrollView>
      {!delivered && !cooking && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 28 }}>
          <SlideButton label={pickup ? 'Slide when picked up' : 'Slide when delivered'} onComplete={advance} loading={busy} />
        </View>
      )}
    </View>
  );
}
