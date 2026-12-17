import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { Button, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';
import { ROLE } from '../src/config';

export default function Login() {
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!phone.trim() || !password) return setError('Enter your phone and password');
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/login', { phone: phone.trim(), password });
      if (user.role !== ROLE) throw new Error(`This app is for ${ROLE}s only. Your account is a ${user.role} account.`);
      await setAuth(token, user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 70 }} keyboardShouldPersistTaps="handled">
        <Image source={require('../assets/logo.png')} style={{ width: 200, height: 167, alignSelf: 'center' }} resizeMode="contain" />
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 20 }}>Driver login</Text>
        <Text style={{ color: colors.muted, marginBottom: 24, marginTop: 4 }}>
          Log in to start taking rides.
        </Text>
        <Input label="Phone number" value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
        <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="Your password" autoCapitalize="none" />
        <Text onPress={() => setShow((v) => !v)} style={{ color: colors.primary, fontWeight: '700', textAlign: 'right', marginTop: -6, marginBottom: 12 }}>{show ? 'Hide password' : 'Show password'}</Text>
        <ErrorText>{error}</ErrorText>
        <Button title="Log in" onPress={submit} loading={loading} />
        <Text onPress={() => router.push('/register')} style={{ textAlign: 'center', color: colors.primary, fontWeight: '800', marginTop: 18 }}>New driver? Create an account</Text>
        <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 18 }}>
          Forgot your password? Ask Khabar Lagbe support to reset it for you.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
