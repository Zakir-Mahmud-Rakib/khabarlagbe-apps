import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from './api';

// While the app is open we play our own sound, so the system banner stays silent (no double ring).
export function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function makeChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('updates', {
    name: 'Order updates',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'chime.wav',
    vibrationPattern: [0, 250, 150, 250],
  });
  await Notifications.setNotificationChannelAsync('new_order_v3', {
    name: 'New orders (loud ring)',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'new_order.wav',
    vibrationPattern: [0, 600, 300, 600, 300, 600],
  });
}

let lastToken = null;

// Ask permission, get the phone's push token, hand it to the server. Silently does nothing if Firebase isn't set up yet.
export async function registerPush() {
  try {
    await makeChannels();
    const cur = await Notifications.getPermissionsAsync();
    let status = cur.status;
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;
    const t = await Notifications.getDevicePushTokenAsync();
    lastToken = t.data;
    await api.post('/auth/fcm-token', { token: lastToken });
    return lastToken;
  } catch {
    return null;
  }
}

export async function unregisterPush() {
  try {
    if (!lastToken) lastToken = (await Notifications.getDevicePushTokenAsync()).data; // app was restarted since login
    if (lastToken) await api.post('/auth/fcm-token/remove', { token: lastToken });
  } catch {}
  lastToken = null;
}

// Tapping a notification: call onOrder(orderId)
export function onNotificationTap(onOrder) {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const id = r.notification.request.content.data?.orderId;
    if (id) onOrder(String(id));
  });
  return () => sub.remove();
}
