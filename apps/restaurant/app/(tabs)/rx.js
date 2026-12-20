import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { P, PCard, PPill, PBtn, Tabs3, bn, tk, minsLeft } from '../../src/pharma';

// Pharmacy only: prescription requests from customers. Send your price (a bid); the customer picks the best offer.
export default function Rx() {
  const router = useRouter();
  const [tab, setTab] = useState('new');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [now, setNow] = useState(Date.now());
  const load = useCallback(async () => {
    try { setErr(''); setList((await api.get('/pharmacy/requests?tab=' + tab)).requests); } catch (e) { setErr(e.message); setList([]); }
  }, [tab]);
  useFocusEffect(useCallback(() => { setList(null); load(); }, [load]));
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(i); }, []);
  useEffect(() => {
    let off;
    try { const s = getSocket(); const h = () => load(); s?.on?.('rx:new', h); off = () => s?.off?.('rx:new', h); } catch {}
    return () => off && off();
  }, [load]);
  const n = (list || []).length;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: P.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 100 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: P.ink, marginBottom: 12 }}>প্রেসক্রিপশন অনুরোধ</Text>
      <Tabs3 items={[{ key: 'new', label: 'নতুন', count: tab === 'new' ? n : 0 }, { key: 'bid', label: 'আমার বিড', count: tab === 'bid' ? n : 0 }, { key: 'won', label: 'শেষ' }]} value={tab} onChange={setTab} />
      {err ? <Text style={{ color: P.red, marginBottom: 10 }}>{err}</Text> : null}
      {list && list.length === 0 && !err ? <PCard><Text style={{ color: P.muted, textAlign: 'center', padding: 10 }}>{tab === 'new' ? 'কাছাকাছি কোনো নতুন অনুরোধ নেই' : tab === 'bid' ? 'আপনি এখনো কোনো বিড পাঠাননি' : 'এখনো কোনো জেতা অনুরোধ নেই'}</Text></PCard> : null}
      {(list || []).map((r) => {
        const left = new Date(r.biddingEndsAt).getTime() - now;
        return (
          <Pressable key={r._id} onPress={() => router.push(`/rx/${r._id}`)}>
            <PCard>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: P.ink, flex: 1 }}>অনুরোধ #{bn(r.reqNo)}</Text>
                {tab === 'won' ? <PPill text="জিতেছেন" color={P.green} bg={P.greenBg} /> : left > 0 ? <PPill text="নতুন" /> : <PPill text="সময় শেষ" color={P.muted} bg={P.soft} />}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                <PPill text={r.wanted.length ? `${bn(r.wanted.length)}টি ওষুধ` : `${bn(r.imageCount || 0)}টি ছবি`} />
                {r.days ? <PPill text={`${bn(r.days)} দিন`} /> : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Ionicons name="location-outline" size={14} color={P.muted} /><Text style={{ color: P.muted, fontSize: 12 }}>{bn(r.distanceKm)} কিমি</Text></View>
                {left > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Ionicons name="time-outline" size={14} color={P.amber} /><Text style={{ color: P.amber, fontSize: 12, fontWeight: '700' }}>বাকি {minsLeft(left)}</Text></View> : null}
              </View>
              <Text style={{ marginTop: 8, fontWeight: '700', color: r.mine ? P.primary : P.muted, fontSize: 13 }}>{r.mine ? `আপনার বিড ${tk(r.mine.total)}` : `${bn(r.bidCount)}টি বিড পড়েছে`}</Text>
              {tab === 'new' && left > 0 ? <PBtn title={r.mine ? 'বিড দেখুন' : 'দাম দিন'} onPress={() => router.push(`/rx/${r._id}`)} style={{ marginTop: 10, height: 42 }} /> : null}
            </PCard>
          </Pressable>
        );
      })}
      <Text style={{ color: P.muted, fontSize: 12, textAlign: 'center', marginTop: 4 }}>সময় শেষ হলে অনুরোধ আপনার তালিকা থেকে সরে যাবে।</Text>
    </ScrollView>
  );
}
