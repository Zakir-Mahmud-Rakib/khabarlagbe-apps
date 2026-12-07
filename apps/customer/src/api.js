import { API } from './config';
import { useAuth } from './store';

async function request(method, path, body, attempt = 0) {
  const token = useAuth.getState().token;
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // a dropped connection on a read is retried once before we give up (writes are never repeated)
    if (method === 'GET' && attempt < 1) {
      await new Promise((r) => setTimeout(r, 800));
      return request(method, path, body, attempt + 1);
    }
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
