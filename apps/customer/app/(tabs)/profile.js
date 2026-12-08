import { unregisterPush } from '../../src/push';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useAuth, useCart } from '../../src/store';
import { Button, ErrorText, Input } from '../../src/ui';
import Guest from '../../src/Guest';
import { colors, radius } from '../../src/theme';

export default function Profile() {
  const { user, token, logout, setAuth } = useAuth();
  const router = useRouter();
  const clearCart = useCart((s) => s.clear);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bm, setBm] = useState(user?.birthday?.month ? String(user.birthday.month) : '');
  const [bd, setBd] = useState(user?.birthday?.day ? String(user.birthday.day) : '');
  const [bmsg, setBmsg] = useState('');
  const saveBirthday = async () => {
    setBmsg('');
    const m = Number(bm), d = Number(bd);
    const clear = bm === '' && bd === '';
    if (!clear && !(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return setBmsg('Enter a valid month (1-12) and day (1-31)');
    try {
      const r = await api.put('/auth/me', { birthday: clear ? null : { month: m, day: d } });
      await setAuth(token, r.user);
      setBmsg(clear ? 'Birthday removed' : 'Birthday saved');
    } catch (e) {
      setBmsg(e.message);
    }
  };

  if (!token) return <Guest title="Welcome" text="Log in or create an account to order, track deliveries and manage your profile." />;

  const changePassword = async () => {
    setError('');
    setMsg('');
    if (next.length < 8) return setError('New password must be at least 8 characters');
    setBusy(true);
    try {
      await api.put('/auth/password', { currentPassword: cur, newPassword: next });
      setCur('');
      setNext('');
      setMsg('Password updated');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = () =>
    Alert.prompt
      ? Alert.prompt('Delete account', 'This permanently erases your personal data. Enter your password to confirm.', async (pw) => {
          try { await api.post('/auth/me/delete', { password: pw, confirm: pw }); clearCart(); unregisterPush().finally(logout); }
          catch (e) { Alert.alert('Could not delete', e.message); }
        }, 'secure-text')
      : Linking.openURL('https://khabarlagbe.com/delete-account');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 18, paddingTop: 60 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 16 }}>Profile</Text>
      <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text }}>{(user?.name || '?').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ marginLeft: 16, flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{user?.name}</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{user?.phone}</Text>
          {user?.email ? <Text style={{ color: colors.muted }}>{user.email}</Text> : null}
        </View>
      </View>

      <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, paddingHorizontal: 16, marginBottom: 16 }}>
        {[
          ['📍', 'Saved addresses', '/addresses'],
          ['🧾', 'Order history', '/orders'],
          ['📄', 'Terms of service', 'https://khabarlagbe.com/terms'],
          ['🔒', 'Privacy policy', 'https://khabarlagbe.com/privacy'],
          ['🗑️', 'Delete account', 'delete'],
        ].map(([icon, label, href], i) => (
          <Pressable
            key={label}
            onPress={() => (href === 'delete' ? deleteAccount() : href.startsWith('http') ? Linking.openURL(href) : router.push(href))}
            style={{ flexDirection: 'row', alignItems: 'center', height: 64, borderBottomWidth: i < 4 ? 1 : 0, borderBottomColor: colors.border }}
          >
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 20 }}>{icon}</Text>
            </View>
            <Text style={{ flex: 1, marginLeft: 16, fontWeight: '700', color: colors.text }}>{label}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        ))}
      </View>

          <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 18, marginBottom: 16 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Birthday</Text>
          <Text style={{ color: colors.muted, marginVertical: 6 }}>We will send you a birthday wish.</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Input value={bm} onChangeText={(v) => setBm(v.replace(/[^0-9]/g, '').slice(0, 2))} keyboardType="number-pad" placeholder="Month (1-12)" /></View>
          <View style={{ flex: 1 }}><Input value={bd} onChangeText={(v) => setBd(v.replace(/[^0-9]/g, '').slice(0, 2))} keyboardType="number-pad" placeholder="Day (1-31)" /></View>
          </View>
{bmsg ? <Text style={{ color: colors.muted, marginBottom: 10 }}>{bmsg}</Text> : null}
  <Button title="Save birthday" variant="outline" onPress={saveBirthday} />
  </View>

      <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 18, marginBottom: 18 }}>
        <Text style={{ fontWeight: '800', marginBottom: 12, color: colors.text }}>Change password</Text>
        <Input value={cur} onChangeText={setCur} secureTextEntry placeholder="Current password" />
        <Input value={next} onChangeText={setNext} secureTextEntry placeholder="New password (8+ characters)" />
        <ErrorText>{error}</ErrorText>
        {msg ? <Text style={{ color: colors.success, marginBottom: 10 }}>{msg}</Text> : null}
        <Button title="Update password" variant="outline" onPress={changePassword} loading={busy} />
      </View>


      <Button
        title="Log out"
        onPress={() =>
          Alert.alert('Log out?', '', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Log out',
              style: 'destructive',
              onPress: () => {
                clearCart();
                unregisterPush().finally(logout);
              },
            },
          ])
        }
      />
      
    </ScrollView>
  );
}
