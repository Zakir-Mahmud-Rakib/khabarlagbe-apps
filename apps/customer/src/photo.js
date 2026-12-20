import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { API } from './config';
import { useAuth } from './store';

// Camera or gallery. Returns a local uri, or null when cancelled.
export async function choosePhoto({ camera = false } = {}) {
  if (camera) {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Allow camera access in Settings to take a photo');
  }
  const opts = { mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 };
  const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  return r.canceled ? null : r.assets[0].uri;
}

// Shrinks the photo and uploads it privately (only you, the admin and the pharmacies on your request can open it). Returns { id, url }.
export async function uploadPrivate(uri, width = 1400) {
  const small = await manipulateAsync(uri, [{ resize: { width } }], { compress: 0.72, format: SaveFormat.JPEG });
  const blob = await (await fetch(small.uri)).blob();
  const token = useAuth.getState().token;
  let res;
  try {
    res = await fetch(API + '/uploads?private=1', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${token}` }, body: blob });
  } catch {
    throw new Error('No internet connection');
  }
  let data = {};
  try { data = await res.json(); } catch {}
  if (res.status === 413) throw new Error('Photo is too large');
  if (!res.ok) throw new Error(data.message || `Upload failed (${res.status})`);
  return { id: data.id, url: data.url };
}

// Private photos need the login token to be shown.
export const authSource = (uri) => (uri ? { uri, headers: { Authorization: `Bearer ${useAuth.getState().token}` } } : undefined);
