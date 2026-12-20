import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from './api';
import { useAuth } from './store';
import { useMed } from './med';
import { colors, modes, radius, taka } from './theme';
import { useT } from './i18n';

const M = modes.medicine;
const ST = { open: 'Waiting for prices', accepted: 'Ordered', cancelled: 'Cancelled', expired: 'Expired' };

// Medicine tab of the home screen: search, send a prescription, and your requests.
export default function MedicineHome() {
  const t = useT();
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const [list, setList] = useState(null);
  useFocusEffect(useCallback(() => {
    if (!token) { setList([]); return; }
    api.get('/rx/my').then((d) => setList(d.requests)).catch(() => setList([]));
  }, [token]));
  const need = (fn) => () => (token ? fn() : router.push('/(auth)/login'));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.push('/medicine/search')} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: '#E7E3EE', height: 50, paddingHorizontal: 14 }}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <Text style={{ marginLeft: 10, color: colors.muted, fontSize: 15 }}>{t('Search medicine by brand or generic name')}</Text>
      </Pressable>
      <Pressable onPress={need(() => { useMed.getState().clear(); router.push('/medicine/new'); })} style={{ marginTop: 14, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#D9D6EE', borderLeftWidth: 4, borderLeftColor: M.accent, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="document-text" size={28} color={M.accent} />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{t('Upload prescription')}</Text>
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>{t('Send a photo and how many days of medicine you need. Pharmacies send you their prices.')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={M.accent} />
      </Pressable>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        {[['shield-checkmark', 'Licensed pharmacies'], ['checkmark-circle', 'Pharmacist checked']].map(([ic, tx]) => (
          <View key={tx} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 18 }}>
            <Ionicons name={ic} size={16} color={M.accent} />
            <Text style={{ marginLeft: 5, fontSize: 12, color: colors.muted }}>{t(tx)}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 22, marginBottom: 10 }}>{t('Your medicine requests')}</Text>
      {list === null ? <ActivityIndicator color={M.accent} /> : list.length === 0 ? (
        <Text style={{ color: colors.muted }}>{t('No requests yet. Upload a prescription to compare prices from nearby pharmacies.')}</Text>
      ) : list.map((r) => {
        const best = r.bids.filter((b) => b.status === 'active').sort((a, b) => a.total - b.total)[0];
        return (
          <Pressable key={r._id} onPress={() => router.push(`/medicine/${r._id}`)} style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E3EE', padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{r.reqNo} · {r.images.length ? t('Prescription') : t('Medicine list')}</Text>
              <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2 }}>{t(ST[r.status] || r.status)}{r.status === 'open' ? ` · ${t('{n} offers', { n: r.bids.length })}` : ''}</Text>
            </View>
            {best && r.status === 'open' ? <Text style={{ fontWeight: '800', color: M.accent }}>{taka(best.total)}</Text> : null}
            <Ionicons name="chevron-forward" size={18} color={colors.muted} style={{ marginLeft: 8 }} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
