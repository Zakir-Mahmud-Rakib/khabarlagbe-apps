import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { colors, modes, taka } from '../../src/theme';
import { useT } from '../../src/i18n';
import { useKind } from '../../src/kind';

const M = modes.medicine;
const ST = { open: 'Waiting for prices', accepted: 'Ordered', cancelled: 'Cancelled', expired: 'Expired' };

export default function MedicineList({ tab }) {
  useKind('medicine');
  const t = useT();
  const router = useRouter();
  const [list, setList] = useState(null);
  const load = useCallback(() => { api.get('/rx/my').then((d) => setList(d.requests)).catch(() => setList([])); }, []);
  useFocusEffect(load);
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }}>
        {tab ? <View style={{ width: 8 }} /> : <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={colors.text} /></Pressable>}
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{t('Your medicine requests')}</Text>
      </View>
      {list === null ? <ActivityIndicator color={M.accent} style={{ marginTop: 40 }} /> : (
        <FlatList
          data={list}
          keyExtractor={(r) => r._id}
          contentContainerStyle={{ padding: 16 }}
          refreshing={false}
          onRefresh={load}
          ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: 'center', marginTop: 40 }}>{t('No requests yet. Upload a prescription to compare prices from nearby pharmacies.')}</Text>}
          renderItem={({ item: r }) => {
            const best = r.bids.filter((b) => b.status === 'active').sort((a, b) => a.total - b.total)[0];
            return (
              <Pressable onPress={() => router.push(`/medicine/${r._id}`)} style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E3EE', padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>{r.reqNo} · {r.images.length ? t('Prescription') : t('Medicine list')}</Text>
                  <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2 }}>{t(ST[r.status] || r.status)}{r.status === 'open' ? ` · ${t('{n} offers', { n: r.bids.length })}` : ''}</Text>
                </View>
                {best && r.status === 'open' ? <Text style={{ fontWeight: '800', color: M.accent }}>{taka(best.total)}</Text> : null}
                <Ionicons name="chevron-forward" size={18} color={colors.muted} style={{ marginLeft: 8 }} />
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}
