import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { api } from './api';
import { useAuth } from './store';
import { colors } from './theme';

WebBrowser.maybeCompleteAuthSession();

// "Continue with Google / Facebook": the website does the sign-in in an in-app browser and
// hands back a one-time code, which the app swaps for a login. New people verify a phone number there.
export default function SocialButtons({ next, onError }) {
  const setAuth = useAuth((s) => s.setAuth);
  const router = useRouter();
  const [busy, setBusy] = useState(null);

  const go = async (provider) => {
    onError?.('');
    setBusy(provider);
    try {
      const redirect = Linking.createURL('auth');
      const url = `https://khabarlagbe.com/app-login?p=${provider}&redirect=${encodeURIComponent(redirect)}`;
      const res = await WebBrowser.openAuthSessionAsync(url, redirect);
      if (res.type !== 'success' || !res.url) return;
      const code = Linking.parse(res.url).queryParams?.code;
      if (!code) throw new Error('Sign-in was not completed. Please try again.');
      const { token, user } = await api.post('/auth/app-exchange', { code });
      await setAuth(token, user);
      router.replace(next || '/home');
    } catch (e) {
      onError?.(e.message);
    } finally {
      setBusy(null);
    }
  };

  const Btn = ({ p, label, icon, color }) => (
    <Pressable
      onPress={() => go(p)}
      disabled={!!busy}
      style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
    >
      {busy === p ? <ActivityIndicator color={colors.primary} /> : (
        <>
          <Ionicons name={icon} size={20} color={color} />
          <Text style={{ marginLeft: 8, fontWeight: '700', color: colors.text }}>{label}</Text>
        </>
      )}
    </Pressable>
  );

  return (
    <View style={{ marginTop: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        <Text style={{ color: colors.muted, marginHorizontal: 12, fontSize: 12 }}>or</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn p="google" label="Google" icon="logo-google" color="#DB4437" />
        <Btn p="facebook" label="Facebook" icon="logo-facebook" color="#1877F2" />
      </View>
    </View>
  );
}
