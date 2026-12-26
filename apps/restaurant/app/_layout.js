import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../src/store';
import { closeSocket } from '../src/socket';
import { useShop } from '../src/shop';
import { onNotificationTap, registerPush, setupNotifications, unregisterPush } from '../src/push';

setupNotifications();

export default function Root() {
  const { token, ready, load } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    useShop.getState().hydrate();
    load();
  }, []);

  // tapping a notification brings the shop to its waiting orders
  useEffect(() => (token ? onNotificationTap(() => router.push('/')) : undefined), [token]);

  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === 'login' || segments[0] === 'register' || segments[0] === 'forgot';
    if (!token && !onLogin) router.replace('/login');
    else if (token && onLogin) router.replace('/');
    if (token) registerPush();
    if (!token) {
      unregisterPush();
      useShop.getState().clear();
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

// If a screen crashes, show the reason instead of a blank white page.
export function ErrorBoundary({ error, retry }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 24, paddingTop: 64 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1F1A17' }}>Something went wrong</Text>
      <ScrollView style={{ marginVertical: 16 }}>
        <Text selectable style={{ color: '#6B625B' }}>{String(error?.message || error)}</Text>
      </ScrollView>
      <Pressable onPress={retry} style={{ height: 52, borderRadius: 14, backgroundColor: '#BF5600', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text>
      </Pressable>
    </View>
  );
}
