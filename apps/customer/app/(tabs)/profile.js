import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { unregisterPush } from '../../src/push';
import { api } from '../../src/api';
import { useAuth, useCart } from '../../src/store';
import { Button, ErrorText, Input } from '../../src/ui';
import Guest from '../../src/Guest';
import LangSwitch from '../../src/LangSwitch';
import { useT } from '../../src/i18n';
import { colors, gradient, radius, shadow } from '../../src/theme';
import PasswordPrompt from '../../src/PasswordPrompt';
import { useKind } from '../../src/kind';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function Row({ icon, label, sub, onPress, danger, open, last }) {
  const c = danger ? colors.danger : colors.primary;
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: danger ? '#FDECEC' : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color={c} />
      </View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={{ fontWeight: '700', color: danger ? colors.danger : colors.text }}>{label}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>{sub}</Text> : null}
      </View>
      <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color={colors.muted} />
    </Pressable>
  );
}

const Group = ({ children }) => (
  <View style={[{ backgroundColor: '#fff', borderRadius: radius.lg, paddingHorizontal: 16, marginBottom: 16 }, shadow]}>{children}</View>
);

export default function Profile() {
  useKind();
  const t = useT();
  const { user, token, logout, setAuth } = useAuth();
  const router = useRouter();
  const clearCart = useCart((s) => s.clear);
  const [panel, setPanel] = useState('');
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bm, setBm] = useState(user?.birthday?.month ? String(user.birthday.month) : '');
  const [bd, setBd] = useState(user?.birthday?.day ? String(user.birthday.day) : '');
  const [bmsg, setBmsg] = useState('');
  const [stats, setStats] = useState({ orders: 0, delivered: 0 });

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      api.get('/orders/my').then((d) => setStats({ orders: d.orders.length, delivered: d.orders.filter((o) => o.status === 'delivered').length })).catch(() => {});
    }, [token])
  );

  const saveBirthday = async () => {
    setBmsg('');
    const m = Number(bm), d = Number(bd);
    const clear = bm === '' && bd === '';
    if (!clear && !(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return setBmsg(t('Enter a valid month (1-12) and day (1-31)'));
    try {
      const r = await api.put('/auth/me', { birthday: clear ? null : { month: m, day: d } });
      await setAuth(token, r.user);
      setBmsg(clear ? t('Birthday removed') : t('Birthday saved'));
    } catch (e) {
      setBmsg(e.message);
    }
  };

  if (!token) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <Guest title={t('Welcome')} text={t('Log in or create an account to order, track deliveries and manage your profile.')} />
        <LangSwitch style={{ justifyContent: 'center', position: 'absolute', bottom: 24, left: 0, right: 0 }} />
      </View>
    );
  }

  const changePassword = async () => {
    setError('');
    setMsg('');
    if (next.length < 6) return setError(t('New password must be at least 6 characters'));
    setBusy(true);
    try {
      await api.put('/auth/password', { currentPassword: cur, newPassword: next });
      setCur('');
      setNext('');
      setMsg(t('Password updated'));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const [delOpen, setDelOpen] = useState(false);
  const deleteAccount = () => setDelOpen(true);
  const runDelete = async (pw) => {
    setDelOpen(false);
    try { await api.post('/auth/me/delete', { password: pw, confirm: pw }); clearCart(); unregisterPush().finally(logout); }
    catch (e) { Alert.alert(t('Could not delete'), e.message); }
  };

  const doLogout = () =>
    Alert.alert(t('Log out?'), '', [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Log out'), style: 'destructive', onPress: () => { clearCart(); unregisterPush().finally(logout); } },
    ]);

  const toggle = (k) => setPanel((p) => (p === k ? '' : k));
  const bday = user?.birthday?.month ? `${t(MONTHS[user.birthday.month - 1])} ${t('{n}', { n: user.birthday.day })}` : t('Not set');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <PasswordPrompt visible={delOpen} title={t('Delete account')} message={t('This permanently erases your personal data. Enter your password to confirm.')} onCancel={() => setDelOpen(false)} onSubmit={runDelete} />
      <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: 56, height: 170, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20, textAlign: 'center' }}>{t('Profile')}</Text>
      </LinearGradient>

      <View style={[{ backgroundColor: '#fff', borderRadius: radius.lg, marginHorizontal: 16, marginTop: -60, paddingBottom: 16, alignItems: 'center' }, shadow]}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.accent, borderWidth: 4, borderColor: '#fff', marginTop: -42, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 34, fontWeight: '800', color: colors.text }}>{(user?.name || '?').slice(0, 1).toUpperCase()}</Text>
        </View>
        <Text style={{ fontSize: 19, fontWeight: '800', color: colors.text, marginTop: 8 }}>{user?.name}</Text>
        <Text style={{ color: colors.muted, marginTop: 2 }}>{user?.phone}</Text>
        {user?.email ? <Text style={{ color: colors.muted, fontSize: 13 }}>{user.email}</Text> : null}
        <View style={{ flexDirection: 'row', marginTop: 14, width: '100%', paddingHorizontal: 16, gap: 10 }}>
          {[['Orders', stats.orders], ['Delivered', stats.delivered]].map(([k, v]) => (
            <View key={k} style={{ flex: 1, backgroundColor: colors.primarySoft, borderRadius: 16, paddingVertical: 10, alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.primary }}>{t('{n}', { n: v })}</Text>
              <Text style={{ fontSize: 12, color: colors.muted, fontWeight: '600' }}>{t(k)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ padding: 16, paddingTop: 20 }}>
        <Group>
          <Row icon="language-outline" label={t('Language')} sub="বাংলা · English" open={panel === 'lang'} onPress={() => toggle('lang')} last={panel !== 'lang'} />
          {panel === 'lang' ? (
            <View style={{ paddingBottom: 16 }}>
              <Text style={{ color: colors.muted, marginBottom: 10 }}>{t('Choose your language')}</Text>
              <LangSwitch />
            </View>
          ) : null}
        </Group>

        <Group>
          <Row icon="location-outline" label={t('Saved addresses')} sub={t('Home, work and more')} onPress={() => router.push('/addresses')} />
          <Row icon="receipt-outline" label={t('Order history')} sub={t('Track and reorder')} onPress={() => router.push('/order-history')} />
          <Row icon="gift-outline" label={t('Birthday')} sub={bday} open={panel === 'bday'} onPress={() => toggle('bday')} last={panel !== 'bday'} />
          {panel === 'bday' ? (
            <View style={{ paddingBottom: 16 }}>
              <Text style={{ color: colors.muted, marginBottom: 8 }}>{t('We will send you a birthday wish.')}</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><Input value={bm} onChangeText={(v) => setBm(v.replace(/[^0-9]/g, '').slice(0, 2))} keyboardType="number-pad" placeholder={t('Month (1-12)')} /></View>
                <View style={{ flex: 1 }}><Input value={bd} onChangeText={(v) => setBd(v.replace(/[^0-9]/g, '').slice(0, 2))} keyboardType="number-pad" placeholder={t('Day (1-31)')} /></View>
              </View>
              {bmsg ? <Text style={{ color: colors.muted, marginBottom: 10 }}>{bmsg}</Text> : null}
              <Button title={t('Save birthday')} variant="outline" onPress={saveBirthday} />
            </View>
          ) : null}
        </Group>

        <Group>
          <Row icon="lock-closed-outline" label={t('Change password')} open={panel === 'pw'} onPress={() => toggle('pw')} last={panel !== 'pw'} />
          {panel === 'pw' ? (
            <View style={{ paddingBottom: 16 }}>
              <Input value={cur} onChangeText={setCur} secureTextEntry placeholder={t('Current password')} />
              <Input value={next} onChangeText={setNext} secureTextEntry placeholder={t('New password (8+ characters)')} />
              <ErrorText>{error}</ErrorText>
              {msg ? <Text style={{ color: colors.success, marginBottom: 10 }}>{msg}</Text> : null}
              <Button title={t('Update password')} variant="outline" onPress={changePassword} loading={busy} />
            </View>
          ) : null}
        </Group>

        <Group>
          <Row icon="document-text-outline" label={t('Terms of service')} onPress={() => Linking.openURL('https://khabarlagbe.com/terms')} />
          <Row icon="shield-checkmark-outline" label={t('Privacy policy')} onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} />
          <Row icon="trash-outline" label={t('Delete account')} danger onPress={deleteAccount} last />
        </Group>

        <Pressable onPress={doLogout} style={{ height: 52, borderRadius: radius.md, borderWidth: 2, borderColor: colors.danger, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', backgroundColor: '#fff' }}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={{ color: colors.danger, fontWeight: '800', marginLeft: 8 }}>{t('Log out')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
