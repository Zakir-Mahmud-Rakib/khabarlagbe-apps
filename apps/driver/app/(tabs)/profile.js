import { useCallback, useState } from 'react';
import { Alert, Image, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/store';
import { useDrive } from '../../src/ride';
import { colors } from '../../src/theme';
import { StatusPill, snapAndUpload } from '../../src/kit';
import { api } from '../../src/api';
import PhotoViewer from '../../src/PhotoViewer';
import PasswordPrompt from '../../src/PasswordPrompt';
import { nd, useLang, useT } from '../../src/i18n';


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
  const { user, logout, token, setAuth } = useAuth();
  const [pBusy, setPBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const changePhoto = async () => {
    try {
      const url = await snapAndUpload({ priv: false, square: true, width: 600, onBusy: setPBusy });
      if (!url) return;
      const me = await api.put('/auth/me', { avatar: url });
      await setAuth(token, { ...user, ...(me?.user || me || {}), avatar: url });
    } catch (e) { Alert.alert(t('uploadFail'), e.message); }
  };
  const { profile, loadProfile, setOnline } = useDrive();
  const { lang, setLang } = useLang();
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { loadProfile(); }, []));

  const d = profile?.driver || {};
  const kyc = d.kyc || {};
  const status = kyc.status || 'none';
  const docKeys = profile?.docKeys || ['nidFront', 'nidBack', 'selfie', 'license', 'vehiclePapers'];
  const doneN = docKeys.filter((k) => kyc[k]).length;
  const out = () => { setOnline(false).catch(() => {}); logout(); };
  const [delOpen, setDelOpen] = useState(false);
  const runDelete = async (pw) => {
    setDelOpen(false);
    try { await api.post('/auth/me/delete', { password: pw }); setOnline(false).catch(() => {}); logout(); }
    catch (e) { Alert.alert('Could not delete', e.message); }
  };
  const typeName = d.vehicleType?.nameBn || d.vehicleType?.name || '';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await loadProfile(); setBusy(false); }} />}>
      <View style={{ backgroundColor: '#fff', padding: 16, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ marginRight: 14 }}>
          <Pressable onPress={() => (user?.avatar ? setZoom(true) : changePhoto())} accessibilityLabel={t('yourPhoto')} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {user?.avatar ? <Image source={{ uri: user.avatar }} style={{ width: 72, height: 72 }} /> : <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{(user?.name || 'D').trim().charAt(0).toUpperCase()}</Text>}
          </Pressable>
          <Pressable onPress={changePhoto} disabled={pBusy} accessibilityLabel={t('addPhoto')} style={{ position: 'absolute', right: -4, bottom: -4, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accent, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={pBusy ? 'hourglass' : 'camera'} size={16} color={colors.primary} />
          </Pressable>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{user?.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 4 }}>{user?.phone}</Text>
          {d.ratingCount > 0 ? <Text style={{ color: '#7A5200', fontWeight: '700', fontSize: 12 }}>★ {nd(Number(d.rating).toFixed(2))} · {nd(d.ratingCount)} {t('ratings')}</Text> : null}
        </View>
        <StatusPill status={status} />
      </View>
      {!user?.avatar ? <Text style={{ color: colors.muted, fontSize: 12, marginHorizontal: 16, marginTop: 8 }}>{t('photoHint')}</Text> : null}
      <PhotoViewer uri={user?.avatar} title={t('yourPhoto')} visible={zoom} onClose={() => setZoom(false)} />
      {status === 'rejected' && kyc.note ? <Text style={{ color: colors.danger, marginHorizontal: 16, marginTop: 10 }}>{kyc.note}</Text> : null}

      <Pressable onPress={() => router.push('/documents')} style={{ margin: 16, marginBottom: 12, padding: 14, borderRadius: 16, backgroundColor: '#FFF3D6', borderWidth: 1.5, borderColor: '#F2D48A', flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Ionicons name="document-text" size={24} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: '#5A4300' }}>{t('docsCard')}</Text>
          <Text style={{ color: '#5A4300', fontSize: 12 }}>{t('sentOf', { a: doneN, b: docKeys.length })}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#5A4300" />
      </Pressable>

      <View style={{ backgroundColor: '#fff' }}>
        <Row icon="lock-closed" bg="#4F6470" title={typeName || t('vehicleLockedTitle')} sub={[d.plate, t('vehicleLockedSub')].filter(Boolean).join(' · ')} />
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
        <Row icon="shield-checkmark" bg="#4F6470" title="Privacy policy" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} />
        <Row icon="log-out" bg={colors.danger} title={t('logout')} onPress={out} danger />
        <Row icon="trash" bg="#7A1F2B" title="Delete account" sub="Permanently erases your account" onPress={() => setDelOpen(true)} danger />
        <PasswordPrompt visible={delOpen} title="Delete account" message="This permanently deletes your driver account. Enter your password to confirm." onCancel={() => setDelOpen(false)} onSubmit={runDelete} />
      </View>
    </ScrollView>
  );
}
