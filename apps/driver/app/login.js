import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { Button, ErrorText, Input } from '../src/ui';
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
  const [show, setShow] = useState(false);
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

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 56 }} keyboardShouldPersistTaps="handled">
        <Text onPress={() => setLang(lang === 'bn' ? 'en' : 'bn')} style={{ alignSelf: 'flex-end', color: colors.primary, fontWeight: '800', paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colors.primarySoft, borderRadius: 999, overflow: 'hidden' }}>{t('langOther')}</Text>
        <Image source={require('../assets/logo.png')} style={{ width: 200, height: 167, alignSelf: 'center' }} resizeMode="contain" />
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 20 }}>{t('loginTitle')}</Text>
        <Text style={{ color: colors.muted, marginBottom: 24, marginTop: 4 }}>
          {t('loginSub')}
        </Text>
        <Input label={t('phone')} value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 14))} keyboardType="number-pad" placeholder="01XXXXXXXXX" />
        <Input label={t('password')} value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder={t('yourPassword')} autoCapitalize="none" />
        <Text onPress={() => setShow((v) => !v)} style={{ color: colors.primary, fontWeight: '700', textAlign: 'right', marginTop: -6, marginBottom: 12 }}>{show ? t('hidePw') : t('showPw')}</Text>
        <ErrorText>{error}</ErrorText>
        <Button title={t('login')} onPress={submit} loading={loading} />
        <Text onPress={() => router.push('/register')} style={{ textAlign: 'center', color: colors.primary, fontWeight: '800', marginTop: 18 }}>{t('newDriver')}</Text>
        <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 18 }}>
          {t('forgot')}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
