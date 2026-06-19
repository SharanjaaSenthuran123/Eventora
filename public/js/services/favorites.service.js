import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { KEYS, getCollection, upsertRecord } from '../core/storage.js';

const favCache = new Map();

export async function getFavorites(userId) {
  if (isLocalMode()) {
    return getCollection(KEYS.FAVORITES).filter((f) => f.userId === userId);
  }
  const data = await api.get('/favorites');
  favCache.set(userId, new Set(data.favorites.map((f) => f.eventId)));
  return data.favorites;
}

export async function isFavorite(userId, eventId) {
  if (isLocalMode()) {
    return getCollection(KEYS.FAVORITES).some((f) => f.userId === userId && f.eventId === eventId);
  }
  if (favCache.has(userId)) {
    return favCache.get(userId).has(eventId);
  }
  const data = await api.get(`/favorites/${eventId}`);
  return data.isFavorite;
}

export async function toggleFavorite(userId, eventId) {
  if (isLocalMode()) {
    const existing = getCollection(KEYS.FAVORITES).find((f) => f.userId === userId && f.eventId === eventId);
    if (existing) {
      const items = getCollection(KEYS.FAVORITES).filter((f) => f.id !== existing.id);
      localStorage.setItem(KEYS.FAVORITES, JSON.stringify(items));
      return false;
    }
    upsertRecord(KEYS.FAVORITES, {
      id: `${userId}_${eventId}`,
      userId,
      eventId,
      createdAt: new Date().toISOString(),
    });
    return true;
  }
  const data = await api.post(`/favorites/${eventId}/toggle`);
  if (favCache.has(userId)) {
    const set = favCache.get(userId);
    if (data.isFavorite) set.add(eventId);
    else set.delete(eventId);
  }
  return data.isFavorite;
}

export async function getFavoriteEventIds(userId) {
  const favs = await getFavorites(userId);
  return favs.map((f) => f.eventId);
}

export function clearFavoritesCache(userId) {
  if (userId) favCache.delete(userId);
  else favCache.clear();
}
