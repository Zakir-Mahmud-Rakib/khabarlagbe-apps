import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { colors, taka } from '../../src/theme';
import { Empty } from '../../src/ui';
import { nd, useT } from '../../src/i18n';

const MEDAL = [['#FFF1D6', '#8A6A00'], ['#E9EDF1', '#5E6B76'], ['#E3F1F6', '#12305A']];

export default function Leaderboard() {
  const t = useT();
  const [by, setBy] = useState('earn');
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (b) => {
    setBusy(true);
    try { setD(await api.get(`/driver/leaderboard?by=${b}`)); } catch {} finally { setBusy(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(by); }, [by]));
  const val = (v) => (by === 'trips' ? `${nd(v)} ${t('trips')}` : nd(taka(v)));
  const inTop = d?.top?.some((r) => r.me);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={() => load(by)} />}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        {[['earn', t('topEarn')], ['trips', t('topTrips')]].map(([k, l]) => (
          <Pressable key={k} onPress={() => setBy(k)} style={{ flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: by === k ? colors.primary : '#fff' }}>
            <Text style={{ fontWeight: '700', color: by === k ? '#fff' : colors.muted }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {!d ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : d.top.length === 0 ? <Empty icon="🏆" text={t('noRank')} /> : (
        <>
          {d.top.slice(0, 3).map((r, i) => (
            <View key={r.rank} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: MEDAL[i][0], borderRadius: 16, padding: 12, marginBottom: 10, borderWidth: r.me ? 2 : 0, borderColor: colors.primary }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: MEDAL[i][1], alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ color: '#fff', fontWeight: '800' }}>{nd(r.rank)}</Text></View>
              <Text style={{ flex: 1, fontWeight: '800', color: colors.text }} numberOfLines={1}>{r.me ? t('you') : r.name}</Text>
              <Text style={{ fontWeight: '800', color: colors.text }}>{val(r.value)}</Text>
            </View>
          ))}
          {d.top.length > 3 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', marginBottom: 10 }}>
              {d.top.slice(3).map((r) => (
                <View key={r.rank} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: r.me ? colors.primarySoft : '#fff' }}>
                  <Text style={{ width: 30, color: colors.muted, fontWeight: '700' }}>{nd(r.rank)}</Text>
                  <Text style={{ flex: 1, color: colors.text, fontWeight: r.me ? '800' : '400' }} numberOfLines={1}>{r.me ? t('you') : r.name}</Text>
                  <Text style={{ color: colors.text }}>{val(r.value)}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {!inTop && d.me?.rank ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: 16, padding: 14 }}>
              <Text style={{ width: 36, color: colors.primary, fontWeight: '800' }}>{nd(d.me.rank)}</Text>
              <Text style={{ flex: 1, fontWeight: '800', color: colors.text }}>{t('you')}</Text>
              <Text style={{ fontWeight: '800', color: colors.text }}>{val(d.me.value)}</Text>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
