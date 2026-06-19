import { Router } from 'express';
import { createId, getDb, nowIso } from '../db/database.js';
import { authRequired, optionalAuth, requireRole } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const eventId = req.params.eventId;
  const rows = db.prepare(`
    SELECT r.*, u.display_name, u.avatar_url
    FROM event_reviews r
    JOIN users u ON u.id = r.user_id
    WHERE r.event_id = ?
    ORDER BY r.created_at DESC
    LIMIT 50
  `).all(eventId);

  const stats = db.prepare(`
    SELECT AVG(rating) as avg, COUNT(*) as count FROM event_reviews WHERE event_id = ?
  `).get(eventId);

  res.json({
    reviews: rows.map((r) => ({
      id: r.id,
      eventId: r.event_id,
      userId: r.user_id,
      userDisplayName: r.display_name,
      userAvatarUrl: r.avatar_url || '',
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
    })),
    avgRating: stats.avg ? Math.round(stats.avg * 10) / 10 : 0,
    reviewCount: stats.count || 0,
  });
});

router.post('/', authRequired, requireRole('student'), (req, res) => {
  const db = getDb();
  const eventId = req.params.eventId;
  const { rating, comment } = req.body || {};
  const ratingNum = Number(rating);

  if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }

  const attended = db.prepare(`
    SELECT id FROM registrations
    WHERE user_id = ? AND event_id = ? AND status = 'attended'
  `).get(req.user.id, eventId);
  if (!attended) {
    return res.status(403).json({ error: 'You can only review events you attended.' });
  }

  const existing = db.prepare(`
    SELECT id FROM event_reviews WHERE user_id = ? AND event_id = ?
  `).get(req.user.id, eventId);

  const ts = nowIso();
  if (existing) {
    db.prepare(`
      UPDATE event_reviews SET rating = ?, comment = ?, created_at = ?
      WHERE id = ?
    `).run(ratingNum, (comment || '').trim().slice(0, 500), ts, existing.id);
    const row = db.prepare('SELECT * FROM event_reviews WHERE id = ?').get(existing.id);
    return res.json({ review: { id: row.id, rating: row.rating, comment: row.comment, createdAt: row.created_at }, updated: true });
  }

  const id = createId('rev');
  db.prepare(`
    INSERT INTO event_reviews (id, event_id, user_id, rating, comment, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, eventId, req.user.id, ratingNum, (comment || '').trim().slice(0, 500), ts);

  const row = db.prepare('SELECT * FROM event_reviews WHERE id = ?').get(id);
  res.status(201).json({ review: { id: row.id, rating: row.rating, comment: row.comment, createdAt: row.created_at }, updated: false });
});

export default router;
