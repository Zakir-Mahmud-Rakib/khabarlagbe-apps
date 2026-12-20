import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { colors, taka } from '../../src/theme';
import { Card, Empty, ErrorText, Pill, Segment } from '../../src/ui';

const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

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
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  useEffect(() => {
    let off;
    try { const s = getSocket(); const h = () => load(); s?.on?.('rx:new', h); off = () => s?.off?.('rx:new', h); } catch {}
    return () => off && off();
  }, [load]);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 100 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>Prescriptions</Text>
      <Text style={{ color: colors.muted, marginBottom: 14 }}>Send a price. The customer picks the best offer.</Text>
      <Segment items={[{ key: 'new', label: 'New' }, { key: 'bid', label: 'My offers' }, { key: 'won', label: 'Won' }]} value={tab} onChange={setTab} />
      {err ? <ErrorText>{err}</ErrorText> : null}
      {list && list.length === 0 && !err ? <Empty icon="💊" text={tab === 'new' ? 'No new requests nearby' : tab === 'bid' ? 'You have not sent any offer' : 'No won requests yet'} /> : null}
      {(list || []).map((r) => {
        const left = new Date(r.biddingEndsAt).getTime() - now;
        return (
          <Pressable key={r._id} onPress={() => router.push(`/rx/${r._id}`)}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, flex: 1 }}>{r.reqNo}</Text>
                {tab === 'won' ? <Pill text="Won" color="#2F7D16" bg="#F1F9EC" /> : left > 0 ? <Pill text={`${mmss(left)} left`} /> : <Pill text="Closed" color={colors.muted} bg={colors.field} />}
              </View>
              <Text style={{ color: colors.muted, marginTop: 4 }}>{r.imageCount ? `${r.imageCount} prescription photo${r.imageCount > 1 ? 's' : ''}` : 'Medicine list'}{r.days ? ` · ${r.days} days` : ''}{r.wanted.length ? ` · ${r.wanted.length} medicine${r.wanted.length > 1 ? 's' : ''}` : ''}</Text>
              <Text style={{ color: colors.muted, marginTop: 2 }}>{r.distanceKm} km · {r.area}</Text>
              <Text style={{ marginTop: 6, fontWeight: '700', color: r.mine ? colors.primary : colors.muted }}>{r.mine ? `Your offer ${taka(r.mine.total)}` : `${r.bidCount} other offer${r.bidCount === 1 ? '' : 's'}`}</Text>
            </Card>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
