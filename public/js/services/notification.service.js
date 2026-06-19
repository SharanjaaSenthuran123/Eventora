import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { KEYS, createId, getCollection, nowIso, upsertRecord } from '../core/storage.js';

export async function getNotifications(userId) {
  if (isLocalMode()) {
    return getCollection(KEYS.NOTIFICATIONS)
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  const data = await api.get('/notifications');
  return data.notifications;
}

export async function getUnreadCount(userId) {
  if (isLocalMode()) {
    return (await getNotifications(userId)).filter((n) => !n.read).length;
  }
  const data = await api.get('/notifications/unread-count');
  return data.count;
}

export function createNotification(userId, { type, title, body, eventId, actionUrl }) {
  if (!isLocalMode()) return null;
  const notification = {
    id: createId('ntf'),
    userId,
    type,
    title,
    body,
    eventId: eventId || null,
    read: false,
    createdAt: nowIso(),
    actionUrl: actionUrl || null,
  };
  upsertRecord(KEYS.NOTIFICATIONS, notification);
  return notification;
}

export async function markAsRead(notificationId, userId) {
  if (isLocalMode()) {
    const n = getCollection(KEYS.NOTIFICATIONS).find((x) => x.id === notificationId && x.userId === userId);
    if (n) upsertRecord(KEYS.NOTIFICATIONS, { ...n, read: true });
    return;
  }
  await api.patch(`/notifications/${notificationId}/read`);
}

export async function markAllRead(userId) {
  if (isLocalMode()) {
    const items = getCollection(KEYS.NOTIFICATIONS).map((n) =>
      n.userId === userId ? { ...n, read: true } : n
    );
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(items));
    return;
  }
  await api.post('/notifications/read-all');
}
