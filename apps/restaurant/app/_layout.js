import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../src/store';
import { closeSocket } from '../src/socket';
import { useShop } from '../src/shop';
import { registerPush, setupNotifications, unregisterPush } from '../src/push';

setupNotifications();

export default function Root() {
  const { token, ready, load } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const kind = useShop((st) => st.kind);

  useEffect(() => {
    useShop.getState().hydrate();
    load();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === 'login' || segments[0] === 'register';
    if (!token && !onLogin) router.replace('/login');
    else if (token && onLogin) router.replace('/');
    if (token) registerPush();
    if (!token) {
      unregisterPush();
      closeSocket();
    }
  }, [token, ready, segments]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack key={kind || 'restaurant'} screenOptions={{ headerShown: false }} />
    </>
  );
}
