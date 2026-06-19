import { Router } from 'express';
import { getDb } from '../db/database.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM departments WHERE is_active = 1 ORDER BY name').all();
  res.json(rows.map((r) => ({
    id: r.id,
    name: r.name,
    code: r.code,
    campusId: r.campus_id,
    isActive: Boolean(r.is_active),
    description: r.description,
    createdAt: r.created_at,
  })));
});

export default router;
