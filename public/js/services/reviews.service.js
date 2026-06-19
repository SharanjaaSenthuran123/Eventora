import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { KEYS, createId, getCollection, nowIso, upsertRecord } from '../core/storage.js';

export async function getEventReviews(eventId) {
  if (isLocalMode()) {
    const reviews = getCollection(KEYS.REVIEWS || 'eventora_reviews').filter((r) => r.eventId === eventId);
    const avgRating = reviews.length
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : 0;
    return { reviews, avgRating, reviewCount: reviews.length };
  }
  return api.get(`/events/${eventId}/reviews`, { auth: false });
}

export async function submitReview(eventId, { rating, comment }) {
  if (isLocalMode()) {
    const key = KEYS.REVIEWS || 'eventora_reviews';
    const reviews = getCollection(key);
    const existing = reviews.find((r) => r.eventId === eventId && r.userId === 'local');
    const review = {
      id: existing?.id || createId('rev'),
      eventId,
      userId: 'local',
      userDisplayName: 'You',
      rating: Number(rating),
      comment: (comment || '').trim(),
      createdAt: nowIso(),
    };
    upsertRecord(key, review);
    return { review };
  }
  return api.post(`/events/${eventId}/reviews`, { rating, comment });
}
