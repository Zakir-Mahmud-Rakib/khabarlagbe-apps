import * as Location from 'expo-location';
import { DEFAULT_LOCATION } from './config';
import { api } from './api';
import { useAuth } from './store';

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

// Pin -> address: Google (through our server) first, the phone's own geocoder if that is not available.
export async function addressFor({ lat, lng }) {
  try {
    if (useAuth.getState().token) {
      const r = await api.get(`/geo/reverse?lat=${lat}&lng=${lng}`);
      if (r && r.address) return r.address;
    }
  } catch {}
  try {
    const [a] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    if (!a) return '';
    return [a.name, a.street, a.district || a.subregion, a.city].filter(Boolean).join(', ');
  } catch {
    return '';
  }
}

// Place search by name -> [{lat,lng,label}] (up to 5). Google Places through our server, phone geocoder as fallback.
export async function searchPlaces(text, near) {
  const q = (text || '').trim();
  if (q.length < 3) return [];
  try {
    const r = await api.get(`/geo/search?q=${encodeURIComponent(q)}${near && near.lat != null ? `&lat=${near.lat}&lng=${near.lng}` : ''}`);
    if (r && r.places && r.places.length) return r.places;
  } catch {}
  try {
    const found = await Location.geocodeAsync(`${q}, Bangladesh`);
    return await Promise.all(
      found.slice(0, 4).map(async (f) => {
        const p = { lat: f.latitude, lng: f.longitude };
        return { ...p, label: (await addressFor(p)) || q };
      })
    );
  } catch {
    return [];
  }
}
