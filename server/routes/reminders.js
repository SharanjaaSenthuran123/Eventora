import { Router } from 'express';
import { createId, getDb, nowIso } from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

router.get('/me', authRequired, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT er.*, e.title, e.start_at
    FROM event_reminders er
    JOIN events e ON e.id = er.event_id
    WHERE er.user_id = ?
    ORDER BY e.start_at ASC
  `).all(req.user.id);

  res.json({
    reminders: rows.map((r) => ({
      id: r.id,
      eventId: r.event_id,
      eventTitle: r.title,
      eventStartAt: r.start_at,
      createdAt: r.created_at,
    })),
  });
});

router.post('/:eventId', authRequired, (req, res) => {
  const db = getDb();
  const eventId = req.params.eventId;
  const event = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  const existing = db.prepare(`
    SELECT id FROM event_reminders WHERE user_id = ? AND event_id = ?
  `).get(req.user.id, eventId);

  if (existing) {
    return res.json({ enabled: true, reminderId: existing.id });
  }

  const id = createId('rem');
  const ts = nowIso();
  db.prepare(`
    INSERT INTO event_reminders (id, user_id, event_id, created_at) VALUES (?, ?, ?, ?)
  `).run(id, req.user.id, eventId, ts);

  res.status(201).json({ enabled: true, reminderId: id });
});

router.delete('/:eventId', authRequired, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM event_reminders WHERE user_id = ? AND event_id = ?')
    .run(req.user.id, req.params.eventId);
  res.json({ enabled: false });
});

router.get('/:eventId/status', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare(`
    SELECT id FROM event_reminders WHERE user_id = ? AND event_id = ?
  `).get(req.user.id, req.params.eventId);
  res.json({ enabled: Boolean(row) });
});

export default router;
