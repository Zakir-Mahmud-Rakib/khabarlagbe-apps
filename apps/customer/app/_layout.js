import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth, useLoc } from '../src/store';
import { useLang } from '../src/i18n';
import { closeSocket } from '../src/socket';
import useOrderAlerts from '../src/useOrderAlerts';
import { unregisterPush } from '../src/push';
import PopupAd from '../src/PopupAd';

// Guests can browse. Login is only asked for at checkout (and for Orders / Profile).
export default function Root() {
  const { token, load } = useAuth();

  const loadLoc = useLoc((s) => s.load);
  const loadLang = useLang((s) => s.load);
  useEffect(() => {
    load();
    loadLoc();
    loadLang();
  }, []);

  useOrderAlerts();

  useEffect(() => {
    if (!token) {
      unregisterPush();
      closeSocket();
    }
  }, [token]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="cart" options={{ presentation: 'modal' }} />
      </Stack>
      <PopupAd />
    </>
  );
}
