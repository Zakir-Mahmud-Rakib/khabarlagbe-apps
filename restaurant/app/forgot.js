import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/api';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthLink } from '../src/AuthKit';
import { colors } from '../src/theme';

// Forgot password: 1) phone  2) SMS code + new password  3) done
export default function Forgot() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const tm = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(tm);
  }, [wait]);

  const sendCode = async () => {
    setError('');
    if (!phone.trim()) return setError('Enter the phone number of your account');
    setLoading(true);
    try {
      await api.post('/auth/password/forgot', { phone: phone.trim() });
      setCode('');
      setWait(60);
      setStep(2);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    setError('');
    if (code.trim().length !== 6) return setError('Enter the 6-digit code from the SMS');
    if (password.length < 6) return setError('New password must be at least 6 characters');
    setLoading(true);
    try {
      await api.post('/auth/password/reset', { phone: phone.trim(), otp: code.trim(), password });
      setStep(3);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const toLogin = () => router.replace('/login');

  if (step === 3) {
    return (
      <AuthScreen title="Password changed" sub="You can log in with your new password.">
        <Ionicons name="checkmark-circle" size={64} color={colors.success} style={{ alignSelf: 'center', marginBottom: 24 }} />
        <AuthButton title="Log in" onPress={toLogin} />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title={step === 1 ? 'Forgot password?' : 'Set a new password'} sub={step === 1 ? 'We will text a code to your phone.' : `Enter the 6-digit code sent to ${phone.trim()} and choose a new password.`}>
      {step === 1 ? (
        <>
          <AuthField label="Phone number" icon="call-outline" value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
          <AuthError>{error}</AuthError>
          <AuthButton title="Send code" onPress={sendCode} loading={loading} />
        </>
      ) : (
        <>
          <AuthField label="6-digit code" icon="keypad-outline" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="------" textContentType="oneTimeCode" autoComplete="sms-otp" />
          <AuthField label="New password" icon="lock-closed-outline" password value={password} onChangeText={setPassword} placeholder="At least 6 characters" />
          <AuthError>{error}</AuthError>
          <AuthButton title="Change password" onPress={reset} loading={loading} />
          {wait > 0 ? <Text style={{ textAlign: 'center', color: colors.muted, marginTop: 16 }}>Resend code in 0:{String(wait).padStart(2, '0')}</Text> : <AuthLink title="Resend code" onPress={sendCode} />}
        </>
      )}
      <AuthLink title="Back to login" onPress={step === 2 ? () => { setStep(1); setError(''); } : toLogin} />
    </AuthScreen>
  );
}
