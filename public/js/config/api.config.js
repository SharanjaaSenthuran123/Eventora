/** API configuration — default mode is REST API (not localStorage demo). */
export const API_CONFIG = {
  /** 'api' | 'local' — set to 'local' only for offline demo without backend */
  mode: 'api',
  baseUrl: 'http://localhost:4000/api',
  tokenKey: 'eventora_token',
  userKey: 'eventora_user',
};

export function isApiMode() {
  return API_CONFIG.mode === 'api';
}

export function isLocalMode() {
  return API_CONFIG.mode === 'local';
}
