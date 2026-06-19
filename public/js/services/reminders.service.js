import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { KEYS, createId, getCollection, nowIso, upsertRecord } from '../core/storage.js';

const LOCAL_KEY = 'eventora_reminders';

function localReminders() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalReminders(list) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}

export async function getMyReminders() {
  if (isLocalMode()) return localReminders();
  const data = await api.get('/reminders/me');
  return data.reminders;
}

export async function isReminderSet(eventId, userId) {
  if (isLocalMode()) {
    return localReminders().some((r) => r.eventId === eventId && r.userId === userId);
  }
  const data = await api.get(`/reminders/${eventId}/status`);
  return data.enabled;
}

export async function toggleReminder(eventId, userId, enabled) {
  if (isLocalMode()) {
    let list = localReminders().filter((r) => !(r.eventId === eventId && r.userId === userId));
    if (enabled) {
      list.push({ id: createId('rem'), eventId, userId, createdAt: nowIso() });
    }
    saveLocalReminders(list);
    return { enabled };
  }
  if (enabled) return api.post(`/reminders/${eventId}`);
  return api.delete(`/reminders/${eventId}`);
}
