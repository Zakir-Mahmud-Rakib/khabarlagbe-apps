import { API } from './config';
import { useAuth } from './store';

async function request(method, path, body) {
  const token = useAuth.getState().token;
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No internet connection');
  }
  let data = {};
  try {
    data = await res.json();
  } catch {}
  if (res.status === 401 && token) useAuth.getState().logout(); // expired token
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b || {}),
  put: (p, b) => request('PUT', p, b || {}),
  del: (p) => request('DELETE', p),
  patch: (p, b) => request('PATCH', p, b || {}),
};

export async function uploadImage(uri) {
  const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
  const small = await manipulateAsync(uri, [{ resize: { width: 1000 } }], { compress: 0.7, format: SaveFormat.JPEG });
  const blob = await (await fetch(small.uri)).blob();
  const token = useAuth.getState().token;
  let res;
  try {
    res = await fetch(API + '/uploads', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${token}` }, body: blob });
  } catch {
    throw new Error('No internet connection');
  }
  let data = {};
  try {
    data = await res.json();
  } catch {}
  if (res.status === 413) throw new Error('Photo is too large');
  if (!res.ok) throw new Error(data.message || `Upload failed (${res.status})`);
  return data.url;
}
