import { Router } from 'express';
import { getDb, rowToUser, writeAuditLog } from '../db/database.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { nowIso } from '../db/database.js';

const router = Router();

router.get('/', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const q = (req.query.q || '').toLowerCase();
  let rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();

  if (q) {
    rows = rows.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.display_name.toLowerCase().includes(q) ||
        u.role.includes(q)
    );
  }

  res.json({ users: rows.map(rowToUser) });
});

router.get('/:id', authRequired, (req, res) => {
  const db = getDb();
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'User not found.' });
  res.json({ user: rowToUser(row) });
});

export default router;
