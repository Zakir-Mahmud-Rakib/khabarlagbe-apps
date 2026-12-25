import { useState } from 'react';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthNote } from '../src/AuthKit';

export default function Login() {
  const setAuth = useAuth((s) => s.setAuth);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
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
    <AuthScreen tag="Admin" title="Admin login" sub="Manage orders, riders and money.">
      <AuthField label="Phone number" icon="call-outline" value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
      <AuthField label="Password" icon="lock-closed-outline" password value={password} onChangeText={setPassword} placeholder="Your password" />
      <AuthError>{error}</AuthError>
      <AuthButton title="Log in" onPress={submit} loading={loading} />
      <AuthNote>Only for the Khabar Lagbe team.</AuthNote>
    </AuthScreen>
  );
}
