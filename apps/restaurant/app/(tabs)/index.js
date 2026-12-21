import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Switch, Text, View, Pressable } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useShop } from '../../src/shop';
import { api } from '../../src/api';
import { colors, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText, Pill, RingBanner, Segment, when } from '../../src/ui';
import { BUCKETS, setStatus, useOrders } from '../../src/orders';

const pills = (prep) => ({ pending: ['New', colors.brand, '#FDEBEF'], accepted: ['Accepted', colors.primary, colors.primarySoft], preparing: [prep, colors.primary, colors.primarySoft], ready: ['Ready, waiting for rider', '#1F6F94', '#EAF3F8'], picked_up: ['Picked up', '#1F6F94', '#EAF3F8'], delivered: ['Delivered', '#2F7D16', '#F1F9EC'], rejected: ['Rejected', colors.muted, colors.field], cancelled: ['Cancelled', colors.muted, colors.field] });

const WORDS = {
  restaurant: { seg: 'Kitchen', prep: 'Cooking', start: 'Start cooking', items: 'Food', rej: 'Restaurant could not accept' },
  grocery: { seg: 'Packing', prep: 'Packing', start: 'Start packing', items: 'Items', rej: 'Shop could not accept' },
  pharmacy: { seg: 'Preparing', prep: 'Preparing', start: 'Start preparing', items: 'Items', rej: 'Pharmacy could not accept' },
};

export default function Orders() {
  const kind = useShop((s) => s.kind) || 'restaurant';
  const W = WORDS[kind] || WORDS.restaurant;
  const PILL = pills(W.prep);
  const { orders, error, load, silenced, setSilenced } = useOrders();
  const [tab, setTab] = useState('new');
  const [rest, setRest] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  useFocusEffect(useCallback(() => {
    load();
    api.get('/restaurants/me/profile').then((d) => setRest(d.restaurant)).catch(() => {});
  }, []));

  const list = orders || [];
  const count = (k) => list.filter((o) => BUCKETS[k].includes(o.status)).length;
  const shown = list.filter((o) => BUCKETS[tab].includes(o.status));
  const waiting = count('new');

  const toggleOpen = async (v) => {
    setRest((r) => ({ ...r, isOpen: v }));
    try {
      const d = await api.patch('/restaurants/me/open', { isOpen: v });
      setRest(d.restaurant);
    } catch (e) {
      setErr(e.message);
      setRest((r) => ({ ...r, isOpen: !v }));
    }
  };

  const act = async (o, status, extra) => {
    setBusy(o._id);
    setErr('');
    try {
      await setStatus(o._id, status, extra);
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  };

  const doneToday = list.filter((o) => o.status === 'delivered' && new Date(o.createdAt).toDateString() === new Date().toDateString());

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{rest?.name || 'Orders'}</Text>
          <Text style={{ color: rest?.isOpen ? '#2F7D16' : colors.muted, fontWeight: '700' }}>{rest ? (rest.isOpen ? 'Open for orders' : 'Closed. No new orders') : ' '}</Text>
        </View>
        {rest && <Switch value={!!rest.isOpen} onValueChange={toggleOpen} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />}
      </View>
      {waiting > 0 && <RingBanner text={`${waiting} new order${waiting > 1 ? 's' : ''} waiting`} silenced={silenced} onSilence={() => setSilenced(true)} />}
      <ErrorText>{error || err}</ErrorText>
      <Segment value={tab} onChange={setTab} items={[{ key: 'new', label: 'New', count: count('new') }, { key: 'kitchen', label: W.seg, count: count('kitchen') }, { key: 'ready', label: 'Ready', count: count('ready') }, { key: 'done', label: 'Done' }]} />
      <Card style={{ backgroundColor: colors.primarySoft, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>Today</Text><Text style={{ fontWeight: '800', fontSize: 18 }}>{doneToday.length} delivered</Text></View>
        <View style={{ alignItems: 'flex-end' }}><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>Sales</Text><Text style={{ fontWeight: '800', fontSize: 18 }}>{taka(doneToday.reduce((a, o) => a + (o.subtotal || 0), 0))}</Text></View>
      </Card>
      {orders === null && <Empty icon="⏳" text="Loading orders…" />}
      {orders && shown.length === 0 && <Empty icon="🧾" text={tab === 'new' ? 'No new orders. The bell will ring when one comes in.' : 'Nothing here.'} />}
      {shown.map((o) => {
        const [pl, pc, pb] = PILL[o.status] || PILL.accepted;
        return (
          <Card key={o._id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', fontSize: 16 }}>#{o.orderNo}</Text>
              <Pill text={pl} color={pc} bg={pb} />
            </View>
            {o.scheduledFor ? (
              <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFF0E1', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, marginTop: 6 }}>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>Scheduled for {new Date(o.scheduledFor).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })}</Text>
              </View>
            ) : null}
            <Text style={{ color: colors.muted, fontSize: 12 }}>{when(o.createdAt)} · {o.customer?.name || 'Customer'}{o.status === 'accepted' || o.status === 'preparing' ? (o.prepMinutes ? ` · ready in ${o.prepMinutes} min` : '') : ''}</Text>
            <View style={{ marginTop: 2 }}>
              {o.items.map((it, i) => (
                <Text key={i} style={{ color: colors.text, lineHeight: 22 }}>{it.quantity} × {it.name}{it.options?.length ? ` (${it.options.map((x) => x.name).join(', ')})` : ''}</Text>
              ))}
            </View>
            {!!o.note && <Text style={{ color: colors.muted }}>Note: {o.note}</Text>}
            <Text style={{ color: colors.muted, fontSize: 12 }}>{W.items} <Text style={{ color: colors.text, fontWeight: '800' }}>{taka(o.subtotal)}</Text> · {o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'}</Text>
            {o.rider && (o.status === 'ready' || o.status === 'picked_up') && <Text style={{ color: colors.text, fontWeight: '700' }}>Rider: {o.rider.name}</Text>}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              {o.status === 'pending' && (<>
                <Button small title="Accept" style={{ flex: 1 }} loading={busy === o._id} onPress={() => act(o, 'accepted', { prepMinutes: 15 })} />
                <Button small variant="danger" title="Reject" style={{ width: 104 }} onPress={() => act(o, 'rejected', { reason: W.rej })} />
              </>)}
              {o.status === 'accepted' && <Button small title={W.start} style={{ flex: 1 }} loading={busy === o._id} onPress={() => act(o, 'preparing')} />}
              {o.status === 'preparing' && <Button small title="Mark ready for pickup" style={{ flex: 1 }} loading={busy === o._id} onPress={() => act(o, 'ready')} />}
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
