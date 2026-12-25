import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/api';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthLink } from '../src/AuthKit';
import { colors } from '../src/theme';
import { useT } from '../src/i18n';

// Forgot password: 1) phone  2) SMS code + new password  3) done
export default function Forgot() {
  const t = useT();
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
    if (!phone.trim()) return setError(t('fpNeedPhone'));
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
    if (code.trim().length !== 6) return setError(t('fpNeedCode'));
    if (password.length < 6) return setError(t('fpNeedPw'));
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
      <AuthScreen title={t('fpDone')} sub={t('fpDoneSub')}>
        <Ionicons name="checkmark-circle" size={64} color={colors.success} style={{ alignSelf: 'center', marginBottom: 24 }} />
        <AuthButton title={t('login')} onPress={toLogin} />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title={step === 1 ? t('fpTitle') : t('fpSetTitle')} sub={step === 1 ? t('fpSub') : t('fpSetSub')}>
      {step === 1 ? (
        <>
          <AuthField label={t('phone')} icon="call-outline" value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
          <AuthError>{error}</AuthError>
          <AuthButton title={t('sendCode')} onPress={sendCode} loading={loading} />
        </>
      ) : (
        <>
          <AuthField label={t('fpCode')} icon="keypad-outline" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="------" textContentType="oneTimeCode" autoComplete="sms-otp" />
          <AuthField label={t('fpNewPw')} icon="lock-closed-outline" password value={password} onChangeText={setPassword} placeholder={t('pw6')} />
          <AuthError>{error}</AuthError>
          <AuthButton title={t('fpChange')} onPress={reset} loading={loading} />
          {wait > 0 ? <Text style={{ textAlign: 'center', color: colors.muted, marginTop: 16 }}>{t('resendIn')} 0:{String(wait).padStart(2, '0')}</Text> : <AuthLink title={t('resend')} onPress={sendCode} />}
        </>
      )}
      <AuthLink title={t('fpBack')} onPress={step === 2 ? () => { setStep(1); setError(''); } : toLogin} />
    </AuthScreen>
  );
}
