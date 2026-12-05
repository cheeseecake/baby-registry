const TOKEN_KEY = 'santa-admin-token';

// When the SPA is hosted outside the API's origin (GitHub Pages build), set
// VITE_API_BASE at build time. Empty by default → same-origin relative URLs,
// which is how the single-container deployment works today.
const API_BASE = import.meta.env?.VITE_API_BASE
  ? String(import.meta.env.VITE_API_BASE).replace(/\/+$/, '')
  : '';

async function request(url, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const token = getToken();
  if (token && url.startsWith('/api/admin')) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API_BASE + url, { ...opts, headers });
  const body = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error || `Request failed (${res.status})`);
  }
  return body ?? {};
}

export function get(url) {
  return request(url, { method: 'GET' });
}

export function post(url, data) {
  return request(url, { method: 'POST', body: JSON.stringify(data || {}) });
}

export function put(url, data) {
  return request(url, { method: 'PUT', body: JSON.stringify(data || {}) });
}

export function patch(url, data) {
  return request(url, { method: 'PATCH', body: JSON.stringify(data || {}) });
}

export function del(url) {
  return request(url, { method: 'DELETE' });
}

/* ---- admin auth ---- */
export function getToken() {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function setToken(token) {
  try { sessionStorage.setItem(TOKEN_KEY, token || ''); } catch { /* ignore */ }
}

export function clearToken() {
  try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

/* ---- public API ---- */
export const publicApi = {
  state: () => get('/api/state'),
  claim: (data) => post('/api/claim', data)
};
