import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { colors, taka } from '../../src/theme';
import { Card, Empty, ErrorText, when } from '../../src/ui';

export default function Earnings() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    try { setD(await api.get('/driver/earnings')); setError(''); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const Tile = ({ label, v }) => (
    <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14 }}>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 4 }}>{taka(v.net)}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{v.rides} rides</Text>
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} />}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 14 }}>Earnings</Text>
      <ErrorText>{error}</ErrorText>
      {d ? (
        <>
          <View style={{ backgroundColor: colors.brand, borderRadius: 24, padding: 20, marginBottom: 12 }}>
            <Text style={{ color: '#fff', opacity: 0.9 }}>Commission to pay Khabar Lagbe</Text>
            <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 }}>{taka(d.commissionOwed)}</Text>
            <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12, marginTop: 4 }}>Passengers pay you in cash. Hand in the commission at your next settlement.</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <Tile label="Today" v={d.today} />
            <Tile label="7 days" v={d.week} />
            <Tile label="All time" v={d.total} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 }}>Recent rides</Text>
          {d.recent.length === 0 ? <Empty icon="🧾" text="Completed rides will show here." /> : d.recent.map((r) => (
            <Card key={r._id} style={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={1}>{r.pickup?.address || 'Pickup'} → {r.drop?.address || 'Drop-off'}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{when(r.completedAt)} · commission {taka(r.commission)}</Text>
                </View>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{taka(r.finalFare)}</Text>
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}
