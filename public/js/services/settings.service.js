import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { getSettings, updateSettings } from './admin.service.js';

export async function getPlatformSettings() {
  if (isLocalMode()) return getSettings();
  const data = await api.get('/settings', { auth: false });
  return data.settings;
}

export async function savePlatformSettings(adminId, settings) {
  if (isLocalMode()) return updateSettings(adminId, settings);
  const data = await api.patch('/settings', settings);
  return data.settings;
}
