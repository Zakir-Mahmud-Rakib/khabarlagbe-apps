import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from './api';
import { useAuth } from './store';
import { useMed } from './med';
import { colors, modes, taka } from './theme';
import { useT } from './i18n';

const M = modes.medicine;
const ST = { open: 'Waiting for prices', accepted: 'Ordered', cancelled: 'Cancelled', expired: 'Expired' };
const STC = { open: ['#7A5200', '#FFF1D6'], accepted: ['#14633A', '#E6F3EC'], cancelled: ['#8A2C2C', '#FDECEC'], expired: ['#6B6A7A', '#F0F0F5'] };
const card = { backgroundColor: '#fff', borderRadius: 18, shadowColor: '#25236B', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 2 }, elevation: 2 };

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
  const need = (fn, next = '/medicine/new') => () => (token ? fn() : router.push({ pathname: '/(auth)/login', params: { next } }));
  const upload = need(() => { useMed.getState().clear(); router.push('/medicine/new'); });
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.push('/medicine/search')} style={[card, { flexDirection: 'row', alignItems: 'center', height: 50, paddingHorizontal: 14 }]}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <Text style={{ flex: 1, marginLeft: 10, color: colors.muted, fontSize: 14 }} numberOfLines={1}>{t('Search medicine by brand or generic name')}</Text>
        <Ionicons name="camera-outline" size={22} color={M.accent} />
      </Pressable>

      <Pressable onPress={upload} style={{ marginTop: 14 }}>
        <LinearGradient colors={M.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 16, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="camera" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#fff' }}>{t('Upload prescription')}</Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>{t('Take a photo, pharmacies send you prices')}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
            {['1 Photo', '2 Compare prices', '3 Order'].map((s, k) => (
              <View key={s} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                {k > 0 ? <Text style={{ color: 'rgba(255,255,255,0.6)', marginHorizontal: 5 }}>›</Text> : null}
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, overflow: 'hidden' }}>{t(s)}</Text>
              </View>
            ))}
          </View>
          <View style={{ marginTop: 12, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: M.accent, fontWeight: '800', fontSize: 14 }}>{t('Take or choose a photo')}</Text>
          </View>
        </LinearGradient>
      </Pressable>

      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        <Pressable onPress={() => router.push('/medicine/search')} style={[card, { flex: 1, padding: 12, flexDirection: 'row', alignItems: 'center', marginRight: 10 }]}>
          <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="medkit-outline" size={19} color={M.accent} /></View>
          <Text style={{ flex: 1, marginLeft: 10, fontSize: 12.5, fontWeight: '800', color: colors.text }}>{t('Search by name')}</Text>
        </Pressable>
        <Pressable onPress={need(() => router.push('/order-history'), '/order-history')} style={[card, { flex: 1, padding: 12, flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="repeat" size={19} color={M.accent} /></View>
          <Text style={{ flex: 1, marginLeft: 10, fontSize: 12.5, fontWeight: '800', color: colors.text }}>{t('Order again')}</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', marginTop: 12, marginLeft: 2, flexWrap: 'wrap' }}>
        {[['shield-checkmark', 'Licensed pharmacies'], ['checkmark-circle', 'Pharmacist checked']].map(([ic, tx]) => (
          <View key={tx} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 16 }}>
            <Ionicons name={ic} size={16} color={M.accent} />
            <Text style={{ marginLeft: 5, fontSize: 12, color: colors.muted }}>{t(tx)}</Text>
          </View>
        ))}
      </View>

      <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 22, marginBottom: 10 }}>{t('Your medicine requests')}</Text>
      {list === null ? <ActivityIndicator color={M.accent} /> : list.length === 0 ? (
        <View style={[card, { padding: 18, alignItems: 'center' }]}>
          <Ionicons name="document-text-outline" size={34} color={M.accent} />
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 8 }}>{t('No requests yet. Upload a prescription to compare prices from nearby pharmacies.')}</Text>
        </View>
      ) : list.map((r) => {
        const best = r.bids.filter((b) => b.status === 'active').sort((a, b) => a.total - b.total)[0];
        const [fg, bg] = STC[r.status] || STC.expired;
        const count = (r.wanted || []).length;
        const isRx = r.images.length > 0;
        return (
          <Pressable key={r._id} onPress={() => router.push(`/medicine/${r._id}`)} style={[card, { padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={isRx ? 'document-text' : 'list'} size={22} color={M.accent} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '800', color: colors.text, fontSize: 13 }}>{r.reqNo}</Text>
              <Text style={{ fontSize: 11.5, color: colors.muted, marginTop: 1, marginBottom: 5 }}>{isRx ? t('Prescription') : t('Medicine list')}{count ? ` · ${t('{n} medicines', { n: count })}` : ''}</Text>
              <View style={{ flexDirection: 'row' }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: fg, backgroundColor: bg, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, overflow: 'hidden' }}>{t(ST[r.status] || r.status)}{r.status === 'open' && r.bids.length ? ` · ${t('{n} offers', { n: r.bids.length })}` : ''}</Text>
              </View>
            </View>
            {best && r.status === 'open' ? (
              <View style={{ alignItems: 'flex-end', marginRight: 6 }}>
                <Text style={{ fontSize: 10, color: colors.muted }}>{t('Best price')}</Text>
                <Text style={{ fontWeight: '800', fontSize: 15, color: '#25236B' }}>{taka(best.total)}</Text>
              </View>
            ) : null}
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
