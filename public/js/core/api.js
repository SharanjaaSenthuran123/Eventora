import { API_CONFIG, isApiMode } from '../config/api.config.js';

export class ApiError extends Error {
  constructor(message, { status, code, data } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function getToken() {
  try {
    return sessionStorage.getItem(API_CONFIG.tokenKey);
  } catch {
    return null;
  }
}

export function setToken(token) {
  if (token) sessionStorage.setItem(API_CONFIG.tokenKey, token);
  else sessionStorage.removeItem(API_CONFIG.tokenKey);
}

export function getCachedUser() {
  try {
    const raw = sessionStorage.getItem(API_CONFIG.userKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user) {
  if (user) sessionStorage.setItem(API_CONFIG.userKey, JSON.stringify(user));
  else sessionStorage.removeItem(API_CONFIG.userKey);
}

function buildUrl(path, params) {
  const base = API_CONFIG.baseUrl.replace(/\/$/, '');
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
  if (!params || !Object.keys(params).length) return url;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const q = qs.toString();
  return q ? `${url}?${q}` : url;
}

export async function apiFetch(path, { method = 'GET', body, params, auth = true } = {}) {
  if (!isApiMode()) {
    throw new ApiError('API mode is disabled. Set API_CONFIG.mode to "api".');
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the API server. Start it with: cd server && npm run dev', {
      code: 'network/offline',
    });
  }

  const contentType = res.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else if (contentType.includes('text/csv') || contentType.includes('text/plain')) {
    data = await res.text();
  }

  if (!res.ok) {
    const message = data?.error || data?.message || `Request failed (${res.status})`;
    throw new ApiError(message, { status: res.status, code: data?.code, data });
  }

  return data;
}

export async function healthCheck() {
  const url = API_CONFIG.baseUrl.replace(/\/api\/?$/, '') + '/api/health';
  const res = await fetch(url);
  if (!res.ok) throw new Error('API unhealthy');
  return res.json();
}

export const api = {
  get: (path, opts) => apiFetch(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => apiFetch(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => apiFetch(path, { ...opts, method: 'PUT', body }),
  patch: (path, body, opts) => apiFetch(path, { ...opts, method: 'PATCH', body }),
  delete: (path, body, opts) => apiFetch(path, { ...opts, method: 'DELETE', body }),
};
