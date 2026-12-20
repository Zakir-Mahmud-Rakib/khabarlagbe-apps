import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, Pressable, Linking } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { setStatus, useOrders } from '../../src/orders';
import { P, PCard, PPill, PBtn, Tabs3, bn, tk } from '../../src/pharma';

export const STEPS = ['বিড গৃহীত', 'প্যাক', 'রাইডার নিল', 'ডেলিভারি'];
export const stepOf = (s) => (s === 'pending' || s === 'accepted' ? 0 : s === 'preparing' ? 1 : s === 'ready' ? 1 : s === 'picked_up' ? 2 : 3);
export const LABEL = { pending: ['নতুন অর্ডার', P.primary, P.soft], accepted: ['প্যাক করুন', P.primary, P.soft], preparing: ['প্যাক হচ্ছে', P.amber, P.amberBg], ready: ['রাইডার আসছে', P.amber, P.amberBg], picked_up: ['রাইডার নিয়েছে', P.green, P.greenBg], delivered: ['ডেলিভারি হয়েছে', P.green, P.greenBg], rejected: ['বাতিল', P.red, P.redBg], cancelled: ['বাতিল', P.red, P.redBg] };

export function Steps({ at }) {
  return (
    <View style={{ flexDirection: 'row', marginTop: 10 }}>
      {STEPS.map((s, i) => (
        <View key={s} style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ height: 3, alignSelf: 'stretch', backgroundColor: i <= at ? P.primary : P.line, marginBottom: 5 }} />
          <Ionicons name={i < at ? 'checkmark-circle' : i === at ? 'ellipse' : 'ellipse-outline'} size={14} color={i <= at ? P.primary : '#B9B7D0'} />
          <Text style={{ fontSize: 10, color: i <= at ? P.primary : P.muted, marginTop: 2, fontWeight: i === at ? '800' : '500' }}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

export default function PharmacyOrders() {
  const router = useRouter();
  const { orders, error, load } = useOrders();
  const [tab, setTab] = useState('live');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  useFocusEffect(useCallback(() => { load(); }, []));
  const list = orders || [];
  const live = list.filter((o) => ['pending', 'accepted', 'preparing', 'ready', 'picked_up'].includes(o.status));
  const done = list.filter((o) => ['delivered', 'rejected', 'cancelled'].includes(o.status));
  const shown = tab === 'live' ? live : done;
  const act = async (o, status, extra) => {
    setBusy(o._id); setErr('');
    try { await setStatus(o._id, status, extra); await load(); } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: P.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 100 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: P.ink, marginBottom: 12 }}>অর্ডার</Text>
      <Tabs3 items={[{ key: 'live', label: 'চলমান', count: live.length }, { key: 'done', label: 'সম্পন্ন' }]} value={tab} onChange={setTab} />
      {error || err ? <Text style={{ color: P.red, marginBottom: 8 }}>{error || err}</Text> : null}
      {orders && shown.length === 0 ? <PCard><Text style={{ color: P.muted, textAlign: 'center', padding: 10 }}>{tab === 'live' ? 'চলমান কোনো অর্ডার নেই। কাস্টমার আপনার বিড বেছে নিলে অর্ডার আসবে।' : 'এখনো কোনো সম্পন্ন অর্ডার নেই'}</Text></PCard> : null}
      {shown.map((o) => {
        const [pl, pc, pb] = LABEL[o.status] || LABEL.accepted;
        return (
          <Pressable key={o._id} onPress={() => router.push(`/porder/${o._id}`)}>
            <PCard>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontWeight: '800', color: P.ink }}>অর্ডার #{bn(o.orderNo)}</Text>
                <PPill text={pl} color={pc} bg={pb} />
              </View>
              <Text style={{ color: P.muted, fontSize: 12, marginTop: 6 }}>{bn(o.items.length)}টি ওষুধ · {tk(o.subtotal)} · {o.paymentMethod === 'cod' ? 'ক্যাশ অন ডেলিভারি' : 'অনলাইন পেমেন্ট (পরিশোধিত)'}</Text>
              {tab === 'live' ? <Steps at={stepOf(o.status)} /> : null}
              {tab === 'live' && ['pending', 'accepted'].includes(o.status) ? (
                <View style={{ backgroundColor: P.amberBg, borderRadius: 10, padding: 8, marginTop: 10, flexDirection: 'row', gap: 6 }}>
                  <Ionicons name="alert-circle" size={16} color={P.amber} />
                  <Text style={{ flex: 1, color: P.amber, fontSize: 12 }}>প্রেসক্রিপশনের ওষুধ রাইডারকে দেওয়ার আগে আসল প্রেসক্রিপশন মিলিয়ে নিন।</Text>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                {o.status === 'pending' && <PBtn title="অর্ডার গ্রহণ" style={{ flex: 1, height: 42 }} loading={busy === o._id} onPress={() => act(o, 'accepted', { prepMinutes: 15 })} />}
                {o.status === 'pending' && <PBtn danger title="বাতিল" style={{ width: 96, height: 42 }} onPress={() => act(o, 'rejected', { reason: 'Pharmacy could not accept' })} />}
                {o.status === 'accepted' && <PBtn title="প্যাক শুরু করুন" style={{ flex: 1, height: 42 }} loading={busy === o._id} onPress={() => act(o, 'preparing')} />}
                {o.status === 'preparing' && <PBtn title="প্যাক হয়েছে" style={{ flex: 1, height: 42 }} loading={busy === o._id} onPress={() => act(o, 'ready')} />}
                {['ready', 'picked_up'].includes(o.status) && o.rider?.phone && o.status === 'ready' ? <PBtn outline icon="call" title="রাইডারকে কল" style={{ flex: 1, height: 42 }} onPress={() => Linking.openURL(`tel:${o.rider.phone}`)} /> : null}
                <PBtn outline title="তালিকা দেখুন" style={{ flex: 1, height: 42 }} onPress={() => router.push(`/porder/${o._id}`)} />
              </View>
            </PCard>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
