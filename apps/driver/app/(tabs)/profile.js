import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/store';
import { useDrive } from '../../src/ride';
import { colors } from '../../src/theme';
import { StatusPill } from '../../src/kit';
import { nd, useLang, useT } from '../../src/i18n';

const DOC_KEYS = ['nidFront', 'nidBack', 'selfie', 'license', 'vehiclePapers'];

function Row({ icon, bg, title, sub, onPress, danger }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border, minHeight: 64 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
        <Ionicons name={icon} size={20} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', fontSize: 15, color: danger ? colors.danger : colors.text }}>{title}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {onPress && !danger ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </Pressable>
  );
}

export default function Account() {
  const t = useT();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { profile, loadProfile, setOnline } = useDrive();
  const { lang, setLang } = useLang();
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { loadProfile(); }, []));

  const d = profile?.driver || {};
  const kyc = d.kyc || {};
  const status = kyc.status || 'none';
  const doneN = DOC_KEYS.filter((k) => kyc[k]).length;
  const out = () => { setOnline(false).catch(() => {}); logout(); };
  const typeName = d.vehicleType?.nameBn || d.vehicleType?.name || '';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await loadProfile(); setBusy(false); }} />}>
      <View style={{ backgroundColor: '#fff', padding: 16, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
          <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{(user?.name || 'D').trim().charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{user?.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 4 }}>{user?.phone}</Text>
          {d.ratingCount > 0 ? <Text style={{ color: '#7A5200', fontWeight: '700', fontSize: 12 }}>★ {nd(Number(d.rating).toFixed(2))} · {nd(d.ratingCount)} {t('ratings')}</Text> : null}
        </View>
        <StatusPill status={status} />
      </View>
      {status === 'rejected' && kyc.note ? <Text style={{ color: colors.danger, marginHorizontal: 16, marginTop: 10 }}>{kyc.note}</Text> : null}

      <Pressable onPress={() => router.push('/documents')} style={{ margin: 16, marginBottom: 12, padding: 14, borderRadius: 16, backgroundColor: '#E3F5EA', borderWidth: 1.5, borderColor: '#BEE3CC', flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Ionicons name="document-text" size={24} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: '#0E5A33' }}>{t('docsCard')}</Text>
          <Text style={{ color: '#0E5A33', fontSize: 12 }}>{t('docsCardSub', { n: doneN })}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#0E5A33" />
      </Pressable>

      <View style={{ backgroundColor: '#fff' }}>
        <Row icon="bicycle" bg="#4F6470" title={d.plate || t('vehicle')} sub={[typeName, d.vehicleModel].filter(Boolean).join(' · ') || t('setUp')} onPress={() => router.push('/documents')} />
        <Row icon="cash" bg="#B31942" title={t('payout')} sub={d.payout || t('setUp')} onPress={() => router.push('/documents')} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
            <Ionicons name="language" size={20} color="#fff" />
          </View>
          <Text style={{ flex: 1, fontWeight: '700', fontSize: 15, color: colors.text }}>{t('language')}</Text>
          <View style={{ flexDirection: 'row', backgroundColor: colors.field, borderRadius: 999, padding: 3 }}>
            {[['bn', 'বাংলা'], ['en', 'English']].map(([k, l]) => (
              <Pressable key={k} onPress={() => setLang(k)} style={{ paddingHorizontal: 14, height: 36, borderRadius: 999, justifyContent: 'center', backgroundColor: lang === k ? colors.primary : 'transparent' }}>
                <Text style={{ fontWeight: '700', color: lang === k ? '#fff' : colors.muted }}>{l}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Row icon="chatbubble-ellipses" bg="#2B7BE0" title={t('chatAdmin')} onPress={() => router.push('/support')} />
        <Row icon="log-out" bg={colors.danger} title={t('logout')} onPress={out} danger />
      </View>
    </ScrollView>
  );
}
