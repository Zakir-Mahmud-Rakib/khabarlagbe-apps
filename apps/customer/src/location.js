import * as Location from 'expo-location';
import { DEFAULT_LOCATION } from './config';

export async function getLocation() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { ...DEFAULT_LOCATION, denied: true };
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: p.coords.latitude, lng: p.coords.longitude };
  } catch {
    return { ...DEFAULT_LOCATION, denied: true };
  }
}

export async function addressFor({ lat, lng }) {
  try {
    const [a] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    if (!a) return '';
    return [a.name, a.street, a.district || a.subregion, a.city].filter(Boolean).join(', ');
  } catch {
    return '';
  }
}
