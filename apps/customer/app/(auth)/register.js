import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { AuthCard, AuthHeader, Button, ErrorText, Input, PasswordInput } from '../../src/ui';
import { Ionicons } from '@expo/vector-icons';
import SocialButtons from '../../src/SocialButtons';
import PrivacyLine from '../../src/PrivacyLine';
import { colors } from '../../src/theme';
import { useKind } from '../../src/kind';

export default function Register() {
  useKind();
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const { next } = useLocalSearchParams();
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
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

  const resend = async () => {
    setError('');
    setLoading(true);
    try {
      await sendCode();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    setError('');
    if (step === 1) {
      if (!f.name.trim() || !f.phone.trim() || f.password.length < 6) return setError('Name, phone and a password of 6+ characters are required');
      setLoading(true);
      try {
        await sendCode();
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
      return;
    }
    if (code.trim().length !== 6) return setError('Enter the 6-digit code from the SMS');
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/register', {
        otp: code.trim(),
        name: f.name.trim(),
        phone: f.phone.trim(),
        email: f.email.trim() || undefined,
        password: f.password,
      });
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
          title={step === 1 ? 'Create account' : 'Verify your phone'}
          subtitle={step === 1 ? (next === '/checkout' ? 'Your cart is saved. Sign up to place your order.' : 'Order your favourite food in minutes') : 'Enter the 6-digit code we sent'}
          onBack={() => (step === 2 ? (setStep(1), setError('')) : router.canGoBack() ? router.back() : router.replace('/login'))}
        />
        <AuthCard>
          {step === 1 ? (
            <>
              <Input label="Full name" value={f.name} onChangeText={set('name')} placeholder="Your name" />
              <Input label="Phone number" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="01XXXXXXXXX" />
              <Input label="Email (optional)" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
              <PasswordInput label="Password" value={f.password} onChangeText={set('password')} placeholder="At least 6 characters" />
              <ErrorText>{error}</ErrorText>
              <Button title="Send verification code" onPress={submit} loading={loading} />
              <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 10 }}>We will text a 6-digit code to your phone</Text>
              <SocialButtons next={next} onError={setError} />
            </>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Ionicons name="call" size={26} color={colors.primary} />
              </View>
              <Text style={{ color: colors.muted, marginBottom: 16, textAlign: 'center' }}>Code sent to <Text style={{ color: colors.text, fontWeight: '800' }}>{f.phone.trim()}</Text></Text>
              <View style={{ alignSelf: 'stretch' }}>
                <Input label="Verification code" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="------" textContentType="oneTimeCode" autoComplete="sms-otp" style={{ textAlign: 'center', fontSize: 22, fontWeight: '800', letterSpacing: 8 }} />
                <ErrorText>{error}</ErrorText>
                <Button title="Verify and create account" onPress={submit} loading={loading} />
              </View>
              {wait > 0 ? (
                <Text style={{ color: colors.muted, marginTop: 14 }}>Resend code in <Text style={{ color: colors.primary, fontWeight: '800' }}>0:{String(wait).padStart(2, '0')}</Text></Text>
              ) : (
                <Pressable onPress={resend} disabled={loading} style={{ marginTop: 14, minHeight: 44, justifyContent: 'center' }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Resend code</Text></Pressable>
              )}
              <Pressable onPress={() => { setStep(1); setError(''); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: colors.primary, fontWeight: '700' }}>Change phone number</Text></Pressable>
            </View>
          )}
        </AuthCard>
        <PrivacyLine />

        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
          <Text style={{ color: colors.muted }}>Already have an account? </Text>
          <Link href={{ pathname: '/login', params: next ? { next } : {} }} style={{ color: colors.primary, fontWeight: '800' }}>
            Log in
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
