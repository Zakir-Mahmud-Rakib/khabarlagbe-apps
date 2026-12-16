import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { Button, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

export default function Login() {
  const setAuth = useAuth((s) => s.setAuth);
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
      if (user.role !== 'admin') throw new Error('This app is for admins only.');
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
        <View style={{ width: 160, height: 160, borderRadius: 80, backgroundColor: '#fff', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', shadowColor: '#A05010', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
          <Image source={require('../assets/logo.png')} style={{ width: 120, height: 100 }} resizeMode="contain" />
        </View>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 32 }}>Admin login</Text>
        <Text style={{ color: colors.muted, marginBottom: 24, marginTop: 4 }}>Manage orders, riders and money.</Text>
        <Input label="Phone number" value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
        <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="Your password" autoCapitalize="none" />
        <Text onPress={() => setShow((v) => !v)} style={{ color: colors.primary, fontWeight: '700', textAlign: 'right', marginTop: -6, marginBottom: 12 }}>{show ? 'Hide password' : 'Show password'}</Text>
        <ErrorText>{error}</ErrorText>
        <Button title="Log in" onPress={submit} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
