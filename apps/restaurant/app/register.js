import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { colors } from '../src/theme';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthLink } from '../src/AuthKit';

const KINDS = [['restaurant', 'Restaurant'], ['grocery', 'Grocery'], ['pharmacy', 'Pharmacy']];

// A new shop sends an application. Our team checks it and calls, then creates the shop account.
export default function Register() {
  const router = useRouter();
  const [kind, setKind] = useState('restaurant');
  const [f, setF] = useState({ name: '', ownerName: '', phone: '', email: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    setError('');
    if (!f.name.trim()) return setError('Enter your shop name');
    if (!f.ownerName.trim()) return setError('Enter the owner name');
    if (!/^(\+?88)?01\d{9}$/.test(f.phone.trim())) return setError('Enter a valid mobile number, like 01XXXXXXXXX');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setError('Enter a valid email address');
    setLoading(true);
    try {
      await api.post('/web/apply', { kind, name: f.name.trim(), ownerName: f.ownerName.trim(), phone: f.phone.trim(), email: f.email.trim() });
      setDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthScreen title="Thank you" sub="We received your application. Our team will call you soon, then your shop account will be ready to log in.">
        <AuthButton title="Back to log in" onPress={() => router.replace('/login')} />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen small title="Add your shop" sub="Fill in the form. Our team will call you.">
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: 8 }}>Shop type</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        {KINDS.map(([k, l]) => (
          <Pressable key={k} onPress={() => setKind(k)} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: kind === k ? colors.primary : '#fff', borderWidth: 1.5, borderColor: kind === k ? colors.primary : colors.border }}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: kind === k ? '#fff' : colors.muted }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <AuthField label="Shop name" icon="storefront-outline" value={f.name} onChangeText={set('name')} placeholder="e.g. Dhaka Kitchen" />
      <AuthField label="Owner name" icon="person-outline" value={f.ownerName} onChangeText={set('ownerName')} placeholder="Your name" />
      <AuthField label="Phone number" icon="call-outline" value={f.phone} onChangeText={(t) => set('phone')(t.replace(/[^0-9+]/g, '').slice(0, 14))} keyboardType="phone-pad" placeholder="01XXXXXXXXX" />
      <AuthField label="Email address" icon="mail-outline" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="name@example.com" />
      <AuthError>{error}</AuthError>
      <AuthButton title="Send application" onPress={submit} loading={loading} />
      <AuthLink title="I already have an account" onPress={() => router.back()} />
    </AuthScreen>
  );
}
