import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { Button, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

export default function Register() {
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', password: '' });
  const [step, setStep] = useState(1);
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const sendCode = async () => {
    await api.post('/auth/otp/send', { phone: f.phone.trim() });
    setCode('');
    setWait(60);
    setStep(2);
  };

  const submit = async () => {
    setError('');
    if (step === 1) {
      if (!f.name.trim() || !f.phone.trim() || f.password.length < 6) return setError('Name, phone and a password of 6+ characters are required');
      setLoading(true);
      try { await sendCode(); } catch (e) { setError(e.message); } finally { setLoading(false); }
      return;
    }
    if (code.trim().length !== 6) return setError('Enter the 6-digit code from the SMS');
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/register', { otp: code.trim(), name: f.name.trim(), phone: f.phone.trim(), password: f.password, role: 'driver' });
      await setAuth(token, user);
      router.replace('/profile'); // next: vehicle and documents
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 70 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>{step === 1 ? 'Become a driver' : 'Verify your phone'}</Text>
        <Text style={{ color: colors.muted, marginBottom: 22, marginTop: 4 }}>{step === 1 ? 'Create your account, then add your vehicle and documents.' : 'Enter the 6-digit code we sent.'}</Text>
        {step === 1 ? (
          <>
            <Input label="Full name" value={f.name} onChangeText={set('name')} placeholder="Your name" />
            <Input label="Phone number" value={f.phone} onChangeText={(t) => set('phone')(t.replace(/[^0-9+]/g, '').slice(0, 14))} keyboardType="phone-pad" placeholder="01XXXXXXXXX" />
            <Input label="Password" value={f.password} onChangeText={set('password')} secureTextEntry autoCapitalize="none" placeholder="At least 6 characters" />
            <ErrorText>{error}</ErrorText>
            <Button title="Send verification code" onPress={submit} loading={loading} />
          </>
        ) : (
          <View>
            <Input label="Verification code" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="------" style={{ textAlign: 'center', fontSize: 22, fontWeight: '800', letterSpacing: 8 }} />
            <ErrorText>{error}</ErrorText>
            <Button title="Verify and create account" onPress={submit} loading={loading} />
            {wait > 0 ? (
              <Text style={{ color: colors.muted, marginTop: 14, textAlign: 'center' }}>Resend code in 0:{String(wait).padStart(2, '0')}</Text>
            ) : (
              <Pressable onPress={async () => { setError(''); try { await sendCode(); } catch (e) { setError(e.message); } }} style={{ marginTop: 14, minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '800', textAlign: 'center' }}>Resend code</Text>
              </Pressable>
            )}
          </View>
        )}
        <Text onPress={() => router.back()} style={{ textAlign: 'center', color: colors.primary, fontWeight: '700', marginTop: 20 }}>I already have an account</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
