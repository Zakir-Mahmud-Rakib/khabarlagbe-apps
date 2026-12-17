import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { colors, taka } from '../../src/theme';
import { Card, Empty, ErrorText, when } from '../../src/ui';
import { nd, useT } from '../../src/i18n';

export default function Earnings() {
  const t = useT();
  const router = useRouter();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    try { setD(await api.get('/driver/earnings')); setError(''); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const Tile = ({ label, value, sub, bg, fg }) => (
    <View style={{ width: '48%', backgroundColor: bg, borderRadius: 16, padding: 14 }}>
      <Text style={{ color: fg, fontSize: 12 }}>{label}</Text>
      <Text style={{ fontSize: 20, fontWeight: '800', color: fg, marginTop: 2 }}>{value}</Text>
      {sub ? <Text style={{ color: fg, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} />}>
      <ErrorText>{error}</ErrorText>
      {d ? (
        <>
          <View style={{ backgroundColor: colors.primary, borderRadius: 20, padding: 18, marginBottom: 12 }}>
            <Text style={{ color: '#CFE6EE' }}>{t('todayEarn')}</Text>
            <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800' }}>{nd(taka(d.today.net))}</Text>
            <Text style={{ color: '#CFE6EE', fontSize: 13 }}>{t('ridesDone', { n: d.today.rides })}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginBottom: 12 }}>
            <Tile label={t('days7')} value={nd(taka(d.week.net))} sub={`${nd(d.week.rides)} ${t('rides')}`} bg="#DDF5E8" fg="#0E5A33" />
            <Tile label={t('allTime')} value={nd(taka(d.total.net))} sub={`${nd(d.total.rides)} ${t('rides')}`} bg="#E8E4FB" fg="#3D2E9B" />
          </View>
          <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 16, borderWidth: 1.5, borderColor: '#E9B4C2' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{t('commissionPay')}</Text>
                <Text style={{ color: colors.brand, fontSize: 24, fontWeight: '800' }}>{nd(taka(d.commissionOwed))}</Text>
              </View>
              <Pressable onPress={() => router.push('/support')} style={{ backgroundColor: colors.brand, borderRadius: 12, paddingHorizontal: 16, height: 44, justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{t('chatAdmin')}</Text></Pressable>
            </View>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{t('commissionNote')}</Text>
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 }}>{t('recentRides')}</Text>
          {d.recent.length === 0 ? <Empty icon="🧾" text={t('noRides')} /> : d.recent.map((r) => (
            <Card key={r._id} style={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={1}>{r.pickup?.address || t('pickup')} → {r.drop?.address || t('dropoff')}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{nd(when(r.completedAt))} · {t('commission')} {nd(taka(r.commission))}</Text>
                </View>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{nd(taka(r.finalFare))}</Text>
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}
