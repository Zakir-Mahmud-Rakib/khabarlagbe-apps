import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../src/store';
import '../src/bgLocation'; // registers the background location task at start-up
import { useLang } from '../src/i18n';
import { closeSocket } from '../src/socket';
import { useFonts, NotoSansBengali_400Regular, NotoSansBengali_500Medium, NotoSansBengali_600SemiBold, NotoSansBengali_700Bold } from '@expo-google-fonts/noto-sans-bengali';
import { applyFont } from '../src/font';
import { Text, View } from 'react-native';
import { registerPush, setupNotifications, unregisterPush } from '../src/push';

try { setupNotifications(); } catch {}
try { applyFont(); } catch {}

// If a screen ever crashes, show the reason on screen (so it can be photographed) instead of closing the app.
export function ErrorBoundary({ error, retry }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Something went wrong</Text>
      <Text selectable style={{ color: '#444', marginBottom: 16 }}>{String(error?.message || error)}</Text>
      <Text onPress={retry} style={{ color: '#1F6F8B', fontWeight: '700', fontSize: 16 }}>Try again</Text>
    </View>
  );
}

export default function Root() {
  useFonts({ NotoSansBengali_400Regular, NotoSansBengali_500Medium, NotoSansBengali_600SemiBold, NotoSansBengali_700Bold });
  const { token, ready, load } = useAuth();
  const loadLang = useLang((s) => s.load);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    load();
    loadLang();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onAuth = segments[0] === 'login' || segments[0] === 'register' || segments[0] === 'forgot';
    if (!token && !onAuth) router.replace('/login');
    else if (token && onAuth) router.replace('/');
    if (token) registerPush();
    if (!token) {
      unregisterPush();
      closeSocket();
    }
  }, [token, ready, segments]);

  // Always render the navigator on the first render (returning null here crashed the app on start).
  return (
    <>
      <StatusBar style={segments[0] === '(tabs)' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
