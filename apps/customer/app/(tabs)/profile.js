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
  const { user, token, logout } = useAuth();
  const router = useRouter();
  const clearCart = useCart((s) => s.clear);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
          ['location-outline', 'Saved addresses', '/addresses'],
          ['receipt-outline', 'Order history', '/orders'],
        ].map(([icon, label, href], i) => (
          <Pressable
            key={label}
            onPress={() => router.push(href)}
            style={{ flexDirection: 'row', alignItems: 'center', height: 64, borderBottomWidth: i === 0 ? 1 : 0, borderBottomColor: colors.border }}
          >
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={icon} size={20} color={colors.primary} />
            </View>
            <Text style={{ flex: 1, marginLeft: 16, fontWeight: '700', color: colors.text }}>{label}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 18, marginBottom: 18 }}>
        <Text style={{ fontWeight: '800', marginBottom: 12, color: colors.text }}>Change password</Text>
        <Input value={cur} onChangeText={setCur} secureTextEntry placeholder="Current password" />
        <Input value={next} onChangeText={setNext} secureTextEntry placeholder="New password (8+ characters)" />
        <ErrorText>{error}</ErrorText>
        {msg ? <Text style={{ color: colors.success, marginBottom: 10 }}>{msg}</Text> : null}
        <Button title="Update password" variant="outline" onPress={changePassword} loading={busy} />
      </View>

      <Button title="Privacy policy" variant="outline" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} style={{ marginBottom: 12 }} />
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
      <Button title="Delete account" variant="danger" onPress={deleteAccount} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}
