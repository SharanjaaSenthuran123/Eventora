import { Router } from 'express';
import { getDb } from '../db/database.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order, name').all();
  res.json(rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    icon: r.icon,
    color: r.color,
    sortOrder: r.sort_order,
    isActive: Boolean(r.is_active),
    description: r.description,
  })));
});

export default router;
