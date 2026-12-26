import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { AuthCard, AuthHeader, Button, ErrorText, Input, PasswordInput } from '../../src/ui';
import SocialButtons from '../../src/SocialButtons';
import { colors } from '../../src/theme';
import { useT } from '../../src/i18n';
import LangSwitch from '../../src/LangSwitch';
import PrivacyLine from '../../src/PrivacyLine';
import { useKind } from '../../src/kind';

export default function Login() {
  useKind();
  const t = useT();
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const { next } = useLocalSearchParams();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!phone.trim() || !password) return setError(t('Enter your phone and password'));
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/login', { phone: phone.trim(), password });
      await setAuth(token, user);
      router.replace(next || '/home');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <AuthHeader
          title={t('Hungry? Order in minutes')}
          subtitle={t('Feni · Dagonbhuiyan · Basurhat · Senbag')}
          logo={
            <View style={{ alignSelf: 'center', width: 230, height: 92, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
              <Image source={require('../../assets/logo.png')} style={{ width: 200, height: 53 }} resizeMode="contain" />
            </View>
          }
        />
        <AuthCard>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 4 }}>{t('Welcome back')}</Text>
          <Text style={{ color: colors.muted, marginBottom: 16 }}>
            {next === '/checkout' ? t('Log in to place your order. Your cart is saved.') : t('Log in to order your favourite food')}
          </Text>
          <Input label={t('Phone number')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01XXXXXXXXX" autoCapitalize="none" />
          <PasswordInput label={t('Password')} value={password} onChangeText={setPassword} placeholder={t('Your password')} />
          <Pressable onPress={() => router.push({ pathname: '/forgot', params: next ? { next } : {} })} accessibilityRole="link" style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginTop: -6 }}>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>{t('Forgot password?')}</Text>
          </Pressable>
          <ErrorText>{error}</ErrorText>
          <Button title={t('Log in')} onPress={submit} loading={loading} />
          <SocialButtons next={next} onError={setError} />
        </AuthCard>

        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
          <Text style={{ color: colors.muted }}>{t('New here? ')}</Text>
          <Link href={{ pathname: '/register', params: next ? { next } : {} }} style={{ color: colors.primary, fontWeight: '800' }}>
            {t('Create account')}
          </Link>
        </View>
        <PrivacyLine />
        <LangSwitch style={{ justifyContent: 'center', marginTop: 18 }} />
        <View style={{ marginHorizontal: 20, marginTop: 16 }}>
          <Button title={t('Browse as guest')} variant="outline" onPress={() => router.replace('/home')} />
          <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 11, marginTop: 10 }}>{t('You only need an account when you place an order.')}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
