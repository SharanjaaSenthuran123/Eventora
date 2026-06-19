import { Router } from 'express';
import { getDb, nowIso, writeAuditLog } from '../db/database.js';
import { authRequired, optionalAuth, requireRole } from '../middleware/auth.js';
import { parseJson } from '../db/database.js';

const router = Router();

function getAllSettings(db) {
  const rows = db.prepare('SELECT key, value FROM platform_settings').all();
  const map = Object.fromEntries(rows.map((r) => [r.key, parseJson(r.value, r.value)]));
  return {
    siteName: map.siteName || 'Eventora',
    registrationOpen: map.registrationOpen !== false,
    maxEventsPerOrganizer: Number(map.maxEventsPerOrganizer) || 20,
  };
}

router.get('/', optionalAuth, (_req, res) => {
  const db = getDb();
  res.json({ settings: getAllSettings(db) });
});

router.patch('/', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const data = req.body || {};
  const allowed = ['siteName', 'registrationOpen', 'maxEventsPerOrganizer'];
  const ts = nowIso();
  const upsert = db.prepare(`
    INSERT INTO platform_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  for (const key of allowed) {
    if (data[key] !== undefined) upsert.run(key, JSON.stringify(data[key]));
  }

  writeAuditLog(db, {
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'SETTINGS_UPDATED',
    targetType: 'settings',
    targetId: 'platform',
    metadata: data,
  });

  res.json({ settings: getAllSettings(db), updatedAt: ts });
});

export default router;
