import { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthLink, AuthNote } from '../src/AuthKit';
import { colors } from '../src/theme';
import { useLang, useT } from '../src/i18n';
import { ROLE } from '../src/config';

export default function Login() {
  const t = useT();
  const { lang, setLang } = useLang();
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!phone.trim() || !password) return setError(t('enterPhonePw'));
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/login', { phone: phone.trim(), password });
      if (user.role !== ROLE) throw new Error(t('wrongApp'));
      await setAuth(token, user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const langChip = (
    <Text onPress={() => setLang(lang === 'bn' ? 'en' : 'bn')} style={{ alignSelf: 'flex-end', color: colors.primary, fontWeight: '700', fontSize: 13, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: colors.primarySoft, borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>{t('langOther')}</Text>
  );
  return (
    <AuthScreen top={langChip} tag={lang === 'bn' ? 'ড্রাইভার' : 'Driver'} title={t('loginTitle')} sub={t('loginSub')}>
      <AuthField label={t('phone')} icon="call-outline" value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
      <AuthField label={t('password')} icon="lock-closed-outline" password value={password} onChangeText={setPassword} placeholder={t('yourPassword')} />
      <AuthError>{error}</AuthError>
      <AuthButton title={t('login')} onPress={submit} loading={loading} />
      <AuthLink title={t('newDriver')} onPress={() => router.push('/register')} />
      <AuthLink title={t('forgotLink')} onPress={() => router.push('/forgot')} />
    </AuthScreen>
  );
}
