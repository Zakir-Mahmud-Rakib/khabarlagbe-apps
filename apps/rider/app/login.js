import { useState } from 'react';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthLink, AuthNote } from '../src/AuthKit';
import { ROLE } from '../src/config';

export default function Login() {
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const rider = ROLE === 'rider';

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
    <AuthScreen tag={rider ? 'Rider' : 'Shop partner'} title={rider ? 'Ready to ride?' : 'Welcome back'} sub={rider ? 'Log in to start receiving delivery orders.' : 'Log in to receive and manage your orders.'}>
      <AuthField label="Phone number" icon="call-outline" value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
      <AuthField label="Password" icon="lock-closed-outline" password value={password} onChangeText={setPassword} placeholder="Your password" />
      <AuthError>{error}</AuthError>
      <AuthButton title="Log in" onPress={submit} loading={loading} />
      {rider ? null : <AuthLink title="New shop? Create an account" onPress={() => router.push('/register')} />}
      <AuthNote>{rider ? 'Forgot your password? Ask Khabar Lagbe support to reset it.' : 'Forgot your password? Ask Khabar Lagbe support to reset it for you.'}</AuthNote>
    </AuthScreen>
  );
}
