import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { AuthCard, AuthHeader, Button, ErrorText, Input, PasswordInput } from '../../src/ui';
import { colors } from '../../src/theme';

// Forgot password: 1) phone  2) SMS code + new password  3) done, back to login
export default function Forgot() {
  const router = useRouter();
  const { next } = useLocalSearchParams();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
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

  const back = () => {
    if (step === 2) {
      setStep(1);
      setError('');
    } else if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <AuthHeader
          title={step === 1 ? 'Forgot password?' : step === 2 ? 'Set a new password' : 'Password changed'}
          subtitle={step === 1 ? 'We will text a code to your phone' : step === 2 ? 'Enter the code we sent and choose a new password' : 'You can log in with your new password'}
          onBack={step === 3 ? undefined : back}
        />
        <AuthCard>
          {step === 1 && (
            <>
              <Input label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01XXXXXXXXX" autoCapitalize="none" />
              <ErrorText>{error}</ErrorText>
              <Button title="Send code" onPress={sendCode} loading={loading} />
              <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 10 }}>
                Signed up with Google or Facebook? You can set a password here too.
              </Text>
            </>
          )}
          {step === 2 && (
            <>
              <Text style={{ color: colors.muted, marginBottom: 14, textAlign: 'center' }}>
                If this number has an account, a code was sent to <Text style={{ color: colors.text, fontWeight: '800' }}>{phone.trim()}</Text>
              </Text>
              <Input label="6-digit code" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="------" textContentType="oneTimeCode" autoComplete="sms-otp" style={{ textAlign: 'center', fontSize: 22, fontWeight: '800', letterSpacing: 8 }} />
              <PasswordInput label="New password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" />
              <ErrorText>{error}</ErrorText>
              <Button title="Change password" onPress={reset} loading={loading} />
              <View style={{ alignItems: 'center' }}>
                {wait > 0 ? (
                  <Text style={{ color: colors.muted, marginTop: 14 }}>Resend code in <Text style={{ color: colors.primary, fontWeight: '800' }}>0:{String(wait).padStart(2, '0')}</Text></Text>
                ) : (
                  <Pressable onPress={sendCode} disabled={loading} style={{ marginTop: 14, minHeight: 44, justifyContent: 'center' }}>
                    <Text style={{ color: colors.primary, fontWeight: '800' }}>Resend code</Text>
                  </Pressable>
                )}
              </View>
            </>
          )}
          {step === 3 && (
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: '#EAF3DE', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Ionicons name="checkmark" size={34} color="#3B6D11" />
              </View>
              <Text style={{ color: colors.muted, textAlign: 'center', marginBottom: 18 }}>Your password was changed.</Text>
              <View style={{ alignSelf: 'stretch' }}>
                <Button title="Log in" onPress={() => router.replace({ pathname: '/login', params: next ? { next } : {} })} />
              </View>
            </View>
          )}
        </AuthCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
