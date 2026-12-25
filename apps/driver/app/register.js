import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { AuthScreen, AuthField, AuthButton, AuthError, AuthLink } from '../src/AuthKit';
import { colors } from '../src/theme';
import { useLang, useT } from '../src/i18n';

export default function Register() {
  const t = useT();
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
      if (!f.name.trim() || !f.phone.trim() || f.password.length < 6) return setError(t('regNeed'));
      setLoading(true);
      try { await sendCode(); } catch (e) { setError(e.message); } finally { setLoading(false); }
      return;
    }
    if (code.trim().length !== 6) return setError(t('enterCode'));
    setLoading(true);
    try {
      const { token, user } = await api.post('/auth/register', { otp: code.trim(), name: f.name.trim(), phone: f.phone.trim(), password: f.password, role: 'driver' });
      await setAuth(token, user);
      router.replace('/documents'); // next: vehicle and documents
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const { lang, setLang } = useLang();
  const langChip = (
    <Text onPress={() => setLang(lang === 'bn' ? 'en' : 'bn')} style={{ alignSelf: 'flex-end', color: colors.primary, fontWeight: '700', fontSize: 13, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: colors.primarySoft, borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>{t('langOther')}</Text>
  );
  const bar = (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        {[1, 2].map((n) => <View key={n} style={{ flex: 1, height: 8, borderRadius: 99, backgroundColor: n <= step ? colors.primary : colors.primarySoft }} />)}
      </View>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>{lang === 'bn' ? `ধাপ ${step === 1 ? '১' : '২'}/২` : `Step ${step} of 2`}</Text>
    </View>
  );
  return (
    <AuthScreen small top={langChip} title={step === 1 ? t('regTitle') : t('verifyTitle')} sub={step === 1 ? t('regSub') : `${f.phone} · ${t('verifySub')}`}>
      {bar}
      {step === 1 ? (
        <>
          <AuthField label={t('fullName')} icon="person-outline" value={f.name} onChangeText={set('name')} placeholder={t('yourName')} />
          <AuthField label={t('phone')} icon="call-outline" value={f.phone} onChangeText={(v) => set('phone')(v.replace(/[^0-9+]/g, '').slice(0, 14))} keyboardType="phone-pad" placeholder="01XXXXXXXXX" />
          <AuthField label={t('password')} icon="lock-closed-outline" password value={f.password} onChangeText={set('password')} placeholder={t('pw6')} />
          <AuthError>{error}</AuthError>
          <AuthButton title={t('sendCode')} onPress={submit} loading={loading} />
        </>
      ) : (
        <View>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between', marginBottom: 24 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <View key={i} style={{ flex: 1, maxWidth: 48, height: 56, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1.5, borderColor: code.length === i ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{code[i] || ''}</Text>
              </View>
            ))}
            <TextInput value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} autoFocus caretHidden style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.02 }} />
          </View>
          <AuthError>{error}</AuthError>
          <AuthButton title={t('verifyCreate')} onPress={submit} loading={loading} />
          {wait > 0 ? (
            <Text style={{ color: colors.muted, marginTop: 16, textAlign: 'center', fontSize: 13 }}>{t('resendIn')} 0:{String(wait).padStart(2, '0')}</Text>
          ) : (
            <AuthLink title={t('resend')} onPress={async () => { setError(''); try { await sendCode(); } catch (e) { setError(e.message); } }} />
          )}
        </View>
      )}
      <AuthLink title={t('haveAccount')} onPress={() => router.back()} />
    </AuthScreen>
  );
}
