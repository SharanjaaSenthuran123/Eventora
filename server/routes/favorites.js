import { Router } from 'express';
import { createId, getDb, nowIso } from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

router.get('/', authRequired, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM favorites WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.user.id);
  res.json({
    favorites: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      eventId: r.event_id,
      createdAt: r.created_at,
    })),
  });
});

router.get('/:eventId', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare(`
    SELECT * FROM favorites WHERE user_id = ? AND event_id = ?
  `).get(req.user.id, req.params.eventId);
  res.json({ isFavorite: Boolean(row) });
});

router.post('/:eventId/toggle', authRequired, (req, res) => {
  const db = getDb();
  const userId = req.user.id;
  const eventId = req.params.eventId;
  const existing = db.prepare(`
    SELECT * FROM favorites WHERE user_id = ? AND event_id = ?
  `).get(userId, eventId);

  if (existing) {
    db.prepare('DELETE FROM favorites WHERE id = ?').run(existing.id);
    return res.json({ isFavorite: false });
  }

  const id = `${userId}_${eventId}`;
  const ts = nowIso();
  db.prepare('INSERT INTO favorites (id, user_id, event_id, created_at) VALUES (?, ?, ?, ?)')
    .run(id, userId, eventId, ts);
  res.json({ isFavorite: true });
});

export default router;
