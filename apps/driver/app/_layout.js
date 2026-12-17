import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../src/store';
import { useLang } from '../src/i18n';
import { closeSocket } from '../src/socket';
import { useFonts, NotoSansBengali_400Regular, NotoSansBengali_500Medium, NotoSansBengali_600SemiBold, NotoSansBengali_700Bold } from '@expo-google-fonts/noto-sans-bengali';
import { applyFont } from '../src/font';
import { registerPush, setupNotifications, unregisterPush } from '../src/push';

setupNotifications();
applyFont();

export default function Root() {
  const [fontsLoaded] = useFonts({ NotoSansBengali_400Regular, NotoSansBengali_500Medium, NotoSansBengali_600SemiBold, NotoSansBengali_700Bold });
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
    const onAuth = segments[0] === 'login' || segments[0] === 'register';
    if (!token && !onAuth) router.replace('/login');
    else if (token && onAuth) router.replace('/');
    if (token) registerPush();
    if (!token) {
      unregisterPush();
      closeSocket();
    }
  }, [token, ready, segments]);

  if (!fontsLoaded) return null;
  return (
    <>
      <StatusBar style={segments[0] === '(tabs)' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
