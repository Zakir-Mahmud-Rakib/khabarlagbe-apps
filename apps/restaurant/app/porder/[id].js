import { useCallback, useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOrders, setStatus } from '../../src/orders';
import { P, PCard, PPill, PBtn, PHeader, bn, tk, tk2 } from '../../src/pharma';
import { Steps, LABEL, stepOf } from '../(tabs)/porders';

// One pharmacy order: customer, medicines with prices, what you will get, rider, and the next step.
export default function PharmacyOrder() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { orders, load } = useOrders();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useFocusEffect(useCallback(() => { load(); }, []));
  const o = (orders || []).find((x) => x._id === id);
  if (!o) return <View style={{ flex: 1, backgroundColor: P.page }}><PHeader title="অর্ডার" back={() => router.back()} /><Text style={{ color: P.muted, padding: 16 }}>লোড হচ্ছে…</Text></View>;
  const [pl, pc, pb] = LABEL[o.status] || LABEL.accepted;
  const act = async (status, extra) => { setBusy(true); setErr(''); try { await setStatus(o._id, status, extra); await load(); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  const call = (phone) => phone && Linking.openURL(`tel:${phone}`);
  const riderPicked = ['picked_up', 'delivered'].includes(o.status);
  const phone = o.customer?.phone || o.deliveryAddress?.phone;
  return (
    <View style={{ flex: 1, backgroundColor: P.page }}>
      <PHeader title={`অর্ডার #${bn(o.orderNo)}`} sub={o.paymentMethod === 'cod' ? 'ক্যাশ অন ডেলিভারি' : 'অনলাইন পেমেন্ট (পরিশোধিত)'} back={() => router.back()} right={<PPill text={pl} color={pc} bg={pb} />} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <PCard><Steps at={stepOf(o.status)} /></PCard>
        <PCard>
          <Text style={{ fontWeight: '800', color: P.ink, marginBottom: 8 }}>কাস্টমার</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: P.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: P.primary, fontWeight: '800', fontSize: 17 }}>{(o.customer?.name || 'ক').trim().charAt(0)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: P.ink }}>{o.customer?.name || 'কাস্টমার'}</Text>
              <Text style={{ color: P.muted, fontSize: 12 }} numberOfLines={2}>{o.deliveryAddress?.line}</Text>
            </View>
          </View>
          {!riderPicked && phone ? <PBtn outline icon="call" title="কাস্টমারকে কল করুন" onPress={() => call(phone)} style={{ marginTop: 10 }} /> : null}
          <Text style={{ color: P.muted, fontSize: 12, marginTop: 8 }}>{riderPicked ? 'রাইডার ওষুধ নেওয়ার পর কাস্টমারকে কল করা যায় না। সমস্যা হলে সাপোর্টে মেসেজ করুন।' : 'কোনো জিজ্ঞাসা থাকলে (ওষুধের বিকল্প, ঠিকানা, ডোজ) কল করে জেনে নিন।'}</Text>
        </PCard>
        <PCard>
          <Text style={{ fontWeight: '800', color: P.ink, marginBottom: 6 }}>ওষুধ ({bn(o.items.length)}টি)</Text>
          {o.items.map((it, i) => (
            <View key={i} style={{ flexDirection: 'row', paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: P.line }}>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: P.ink }}>{it.name}</Text><Text style={{ color: P.muted, fontSize: 12 }}>{bn(it.quantity)}টি × {tk(it.unitPrice)}</Text>{it.instruction ? <Text style={{ color: P.primary, fontSize: 12 }}>খাওয়ার নিয়ম: {it.instruction}</Text> : null}</View>
              <Text style={{ fontWeight: '800', color: P.ink }}>{tk(it.unitPrice * it.quantity)}</Text>
            </View>
          ))}
          {o.excludedItems?.length ? (
            <View style={{ marginTop: 6, backgroundColor: P.redBg, borderRadius: 10, padding: 10 }}>
              <Text style={{ color: P.red, fontWeight: '800', marginBottom: 4 }}>কাস্টমার {bn(o.items.length + o.excludedItems.length)}টির মধ্যে {bn(o.items.length)}টি নিয়েছেন। এগুলো দেবেন না:</Text>
              {o.excludedItems.map((x, k) => <Text key={k} style={{ color: P.red }}>• {x.name} {x.strength || ''} × {bn(x.qty)}</Text>)}
            </View>
          ) : null}
          <View style={{ borderTopWidth: 1, borderTopColor: P.line, marginTop: 4, paddingTop: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: P.muted }}>ওষুধের মোট</Text><Text style={{ fontWeight: '800', color: P.ink }}>{tk(o.subtotal)}</Text></View>
            {!!o.note && <Text style={{ color: P.muted, fontSize: 12, marginTop: 6 }}>নোট: {o.note}</Text>}
          </View>
        </PCard>
        {o.rider ? (
          <PCard>
            <Text style={{ fontWeight: '800', color: P.ink, marginBottom: 6 }}>রাইডার</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, fontWeight: '700', color: P.ink }}>{o.rider.name}</Text>
              {o.status === 'ready' && o.rider.phone ? <PBtn outline icon="call" title="কল" style={{ width: 90, height: 40 }} onPress={() => call(o.rider.phone)} /> : null}
            </View>
            <Text style={{ color: P.muted, fontSize: 12, marginTop: 6 }}>{o.status === 'ready' ? 'ওষুধ নিতে আসছে। দেরি বা কোনো সমস্যা হলে কল করুন।' : 'রাইডারকে ওষুধ দেওয়া হয়েছে।'}</Text>
          </PCard>
        ) : o.status === 'ready' ? <PCard><Text style={{ color: P.muted }}>রাইডার এখনো নেই · প্যাক হলে আসবে</Text></PCard> : null}
        {err ? <Text style={{ color: P.red }}>{err}</Text> : null}
      </ScrollView>
      {['pending', 'accepted', 'preparing'].includes(o.status) ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', padding: 14, paddingBottom: 26, borderTopWidth: 1, borderTopColor: P.line }}>
          {o.status === 'pending' ? <PBtn title="অর্ডার গ্রহণ করুন" loading={busy} onPress={() => act('accepted', { prepMinutes: 15 })} /> : null}
          {o.status === 'accepted' ? <PBtn title="প্যাক শুরু করুন" loading={busy} onPress={() => act('preparing')} /> : null}
          {o.status === 'preparing' ? <PBtn title="প্যাক হয়েছে, রাইডার ডাকুন" loading={busy} onPress={() => act('ready')} /> : null}
        </View>
      ) : null}
    </View>
  );
}
