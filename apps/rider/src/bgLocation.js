import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as SecureStore from 'expo-secure-store';
import { API } from './config';

// Keeps sending our position while the app is in the background or the screen is off.
// Android needs a visible notification for this (foreground service); it is removed when we go offline.
const TASK = 'kl-bg-location';
const PATH = '/orders/rider-location';

// Must be defined at module level so it also exists when Android wakes the app in the background.
TaskManager.defineTask(TASK, async ({ data, error }) => {
  try {
    if (error || !data?.locations?.length) return;
    const l = data.locations[data.locations.length - 1];
    const token = await SecureStore.getItemAsync('token');
    if (!token) return;
    let ctx = {};
    try { ctx = JSON.parse((await SecureStore.getItemAsync('bgLocCtx')) || '{}'); } catch {}
    await fetch(API + PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lat: l.coords.latitude, lng: l.coords.longitude, orderId: ctx.id }),
    });
  } catch {}
});

// id = the order / ride being served right now (or undefined)
export async function startBgLocation(id) {
  try {
    const p = await Location.getForegroundPermissionsAsync();
    if (p.status !== 'granted') return false;
    await SecureStore.setItemAsync('bgLocCtx', JSON.stringify({ id: id || null }));
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) return true;
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 15000,
      distanceInterval: 30,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: false,
      foregroundService: {
        notificationTitle: 'Khabar Lagbe Rider is online',
        notificationBody: 'Sharing your location while you are online. Go offline to stop.',
        notificationColor: '#A40935',
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopBgLocation() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
    await SecureStore.deleteItemAsync('bgLocCtx');
  } catch {}
}
