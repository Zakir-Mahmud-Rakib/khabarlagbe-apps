import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/api';
import { P, PCard, PPill, PHeader, bn, tk, tk2 } from '../src/pharma';

const RANGES = [['month', 'এই মাস'], ['today', 'আজ'], ['week', '৭ দিন'], ['all', 'সব']];
const since = (k) => {
  const d = new Date();
  if (k === 'today') { d.setHours(0, 0, 0, 0); return d; }
  if (k === 'week') { d.setDate(d.getDate() - 6); d.setHours(0, 0, 0, 0); return d; }
  if (k === 'month') return new Date(d.getFullYear(), d.getMonth(), 1);
  return null;
};
const when = (x) => new Date(x).toLocaleString('bn-BD', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

// Pharmacy money: sales, our commission, what you earn, what the platform owes you now, and every order with its medicines.
export default function PharmacyLedger() {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [r, setR] = useState('month');
  const [open, setOpen] = useState('');
  const [err, setErr] = useState('');
  const load = useCallback(async () => { try { setD(await api.get('/accounts/my')); setErr(''); } catch (e) { setErr(e.message); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const from = since(r);
  const rows = d ? [...d.entries].reverse().filter((e) => !from || new Date(e.createdAt) >= from) : null;
  const orders = (rows || []).filter((e) => e.type === 'order');
  const sales = orders.reduce((t, e) => t + (e.gross || 0), 0);
  const com = orders.reduce((t, e) => t + (e.commission || 0), 0);
  const paid = (rows || []).filter((e) => e.type === 'settlement').reduce((t, e) => t + Math.abs(e.amount), 0);
  return (
    <View style={{ flex: 1, backgroundColor: P.page }}>
      <PHeader title="হিসাব ও লেনদেন" back={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {RANGES.map(([k, l]) => <Pressable key={k} onPress={() => setR(k)} style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: r === k ? P.primary : '#fff', borderWidth: 1, borderColor: r === k ? P.primary : P.line }}><Text style={{ fontWeight: '700', color: r === k ? '#fff' : P.ink }}>{l}</Text></Pressable>)}
        </ScrollView>
        {err ? <Text style={{ color: P.red, marginBottom: 8 }}>{err}</Text> : null}
        {d ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              {[['মোট বিক্রি', tk(sales), P.ink], ['কমিশন কাটা', tk2(com), P.amber], ['নিট প্রাপ্য', tk2(sales - com), P.green]].map(([l, v, c]) => (
                <View key={l} style={{ flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: P.line }}><Text style={{ fontSize: 11, color: P.muted }}>{l}</Text><Text style={{ fontSize: 16, fontWeight: '800', color: c, marginTop: 2 }}>{v}</Text></View>
              ))}
            </View>
            <View style={{ backgroundColor: P.primary, borderRadius: 18, padding: 16, marginBottom: 14 }}>
              <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12 }}>{d.balance < 0 ? 'প্ল্যাটফর্মকে এখন দিতে হবে' : 'প্ল্যাটফর্মের কাছে এখন পাবেন'}</Text>
              <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginVertical: 2 }}>{tk(Math.abs(d.balance))}</Text>
              <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12 }}>এই সময়ে পেয়েছেন {tk(paid)} · পরবর্তী পেআউট: মাস শেষে</Text>
            </View>
            {rows.length === 0 ? <PCard><Text style={{ color: P.muted, textAlign: 'center', padding: 10 }}>এই সময়ে কোনো লেনদেন নেই</Text></PCard> : null}
            {rows.map((e) => {
              const isOrder = e.type === 'order';
              const on = open === e._id;
              return (
                <Pressable key={e._id} onPress={() => setOpen(on ? '' : e._id)}>
                  <PCard>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ flex: 1, color: P.muted, fontSize: 12 }}>{when(e.createdAt)}</Text>
                      {isOrder ? <PPill text="অর্ডার" /> : <PPill text={e.type === 'settlement' ? 'পেআউট' : 'সমন্বয়'} color={P.green} bg={P.greenBg} />}
                    </View>
                    <Text style={{ fontWeight: '800', color: P.ink, marginTop: 4 }}>{isOrder ? `অর্ডার #${bn(e.order?.orderNo || '')}` : e.type === 'settlement' ? 'পেআউট পেয়েছেন' : 'সমন্বয়'}</Text>
                    {isOrder && e.items?.length ? <Text style={{ color: P.muted, fontSize: 12 }} numberOfLines={on ? 0 : 1}>{e.items.map((i) => i.name).join(', ')}</Text> : null}
                    {isOrder ? (
                      <View style={{ flexDirection: 'row', marginTop: 8 }}>
                        {[['ওষুধের দাম', tk(e.gross), P.ink], ['কমিশন কাটা', `-${tk2(e.commission)}`, P.amber], ['নিট প্রাপ্য', tk2(e.amount), P.green]].map(([l, v, c]) => (
                          <View key={l} style={{ flex: 1 }}><Text style={{ fontSize: 11, color: P.muted }}>{l}</Text><Text style={{ fontWeight: '800', color: c }}>{v}</Text></View>
                        ))}
                      </View>
                    ) : <Text style={{ fontWeight: '800', fontSize: 17, color: e.amount < 0 ? P.red : P.green, marginTop: 6 }}>{e.amount < 0 ? '-' : '+'}{tk(Math.abs(e.amount))}{e.note ? <Text style={{ fontWeight: '500', color: P.muted, fontSize: 12 }}>  {e.note}</Text> : null}</Text>}
                    {isOrder && on ? (
                      <View style={{ backgroundColor: P.soft, borderRadius: 12, padding: 10, marginTop: 10 }}>
                        <Text style={{ fontWeight: '800', color: P.ink, marginBottom: 4 }}>কী কী ওষুধ দেওয়া হয়েছে</Text>
                        {(e.items || []).map((i, k) => (
                          <View key={k} style={{ flexDirection: 'row', paddingVertical: 3 }}>
                            <Text style={{ flex: 1, color: P.ink, fontSize: 13 }}>{i.name} <Text style={{ color: P.muted }}>{bn(i.qty)}টি</Text></Text>
                            <Text style={{ color: P.ink, fontSize: 13 }}>{tk(i.price)}{i.commission != null ? <Text style={{ color: P.amber }}>  · কমিশন {tk2(i.commission)}</Text> : null}</Text>
                          </View>
                        ))}
                        <Text style={{ color: P.muted, fontSize: 12, marginTop: 6 }}>{e.gross ? `ওষুধের দাম ${tk(e.gross)} − কমিশন ${tk2(e.commission)} = প্ল্যাটফর্মের কাছে পাবেন ${tk2(e.amount)}। মাস শেষে পেআউটে যাবে।` : ''}</Text>
                      </View>
                    ) : isOrder ? <Text style={{ color: P.primary, fontSize: 12, fontWeight: '700', marginTop: 6 }}>ওষুধের বিবরণ দেখুন ›</Text> : null}
                  </PCard>
                </Pressable>
              );
            })}
          </>
        ) : !err ? <Text style={{ color: P.muted }}>লোড হচ্ছে…</Text> : null}
      </ScrollView>
    </View>
  );
}
