import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../src/store';
import { closeSocket } from '../src/socket';
import { registerPush, setupNotifications, unregisterPush } from '../src/push';

setupNotifications();

export default function Root() {
  const { token, ready, load } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    load();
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

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
