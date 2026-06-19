import { Router } from 'express';
import { getDb, rowToNotification } from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

router.get('/', authRequired, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.user.id);
  res.json({ notifications: rows.map(rowToNotification) });
});

router.get('/unread-count', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare(`
    SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND read = 0
  `).get(req.user.id);
  res.json({ count: row.c });
});

router.patch('/:id/read', authRequired, (req, res) => {
  const db = getDb();
  db.prepare(`
    UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?
  `).run(req.params.id, req.user.id);
  res.json({ ok: true });
});

router.post('/read-all', authRequired, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

export default router;
