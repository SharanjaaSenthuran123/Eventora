import { Router } from 'express';
import { getDb, nowIso, rowToUser, writeAuditLog } from '../db/database.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { parseJson } from '../db/database.js';

const router = Router();

router.get('/stats', authRequired, requireRole('admin'), (_req, res) => {
  const db = getDb();
  const events = db.prepare('SELECT COUNT(*) as total, SUM(is_published) as published FROM events').get();
  const users = db.prepare(`
    SELECT role, COUNT(*) as c FROM users GROUP BY role
  `).all();
  const regs = db.prepare(`
    SELECT status, COUNT(*) as c FROM registrations WHERE status != 'cancelled' GROUP BY status
  `).all();
  const departments = db.prepare('SELECT COUNT(*) as c FROM departments').get();

  const byRole = Object.fromEntries(users.map((u) => [u.role, u.c]));
  const byStatus = Object.fromEntries(regs.map((r) => [r.status, r.c]));

  res.json({
    totalEvents: events.total,
    publishedEvents: events.published || 0,
    totalRegistrations: (byStatus.confirmed || 0) + (byStatus.attended || 0),
    totalUsers: users.reduce((s, u) => s + u.c, 0),
    students: byRole.student || 0,
    organizers: byRole.organizer || 0,
    admins: byRole.admin || 0,
    departments: departments.c,
    waitlisted: byStatus.waitlisted || 0,
    attended: byStatus.attended || 0,
  });
});

router.get('/analytics/trends', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const days = Math.min(90, parseInt(req.query.days, 10) || 14);
  const result = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const row = db.prepare(`
      SELECT COUNT(*) as c FROM registrations
      WHERE status != 'cancelled' AND registered_at LIKE ?
    `).get(`${key}%`);
    result.push({ date: key, count: row.c });
  }
  res.json({ trends: result });
});

router.patch('/users/:id/status', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const { status } = req.body || {};
  if (!['active', 'disabled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  if (target.role === 'admin' && status === 'disabled') {
    const adminCount = db.prepare(`
      SELECT COUNT(*) as c FROM users WHERE role = 'admin' AND status = 'active'
    `).get().c;
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Cannot disable the last admin account.' });
    }
  }

  const fromStatus = target.status;
  const ts = nowIso();
  db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(status, ts, req.params.id);

  writeAuditLog(db, {
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'USER_STATUS_CHANGED',
    targetType: 'user',
    targetId: req.params.id,
    metadata: { from: fromStatus, to: status },
  });

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  res.json({ user: rowToUser(updated) });
});

router.get('/users/export', authRequired, requireRole('admin'), (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
  const header = 'Name,Email,Role,Department,Status,Student ID,Created At\n';
  const csvRows = rows.map((u) => [
    u.display_name, u.email, u.role, u.department_id || '', u.status, u.student_id || '', u.created_at,
  ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="eventora-users.csv"');
  res.send(header + csvRows.join('\n'));
});

router.get('/leaderboard/departments', authRequired, requireRole('admin'), (_req, res) => {
  const db = getDb();
  const departments = db.prepare('SELECT * FROM departments ORDER BY name').all();
  const events = db.prepare('SELECT id, department_id FROM events').all();
  const regs = db.prepare(`
    SELECT event_id FROM registrations WHERE status IN ('confirmed', 'attended')
  `).all();

  const eventDept = new Map(events.map((e) => [e.id, e.department_id]));
  const participation = departments.map((dept) => {
    const deptEventIds = new Set(events.filter((e) => e.department_id === dept.id).map((e) => e.id));
    const count = regs.filter((r) => deptEventIds.has(r.event_id)).length;
    return { label: dept.name, code: dept.code, count };
  });
  res.json({ participation: participation.sort((a, b) => b.count - a.count) });
});

router.get('/analytics/departments', authRequired, requireRole('admin'), (_req, res) => {
  const db = getDb();
  const departments = db.prepare('SELECT * FROM departments ORDER BY name').all();
  const events = db.prepare('SELECT id, department_id FROM events').all();
  const regs = db.prepare(`
    SELECT event_id FROM registrations WHERE status IN ('confirmed', 'attended')
  `).all();

  const eventDept = new Map(events.map((e) => [e.id, e.department_id]));
  const participation = departments.map((dept) => {
    const deptEventIds = new Set(events.filter((e) => e.department_id === dept.id).map((e) => e.id));
    const count = regs.filter((r) => deptEventIds.has(r.event_id)).length;
    return { label: dept.name, code: dept.code, count };
  });
  res.json({ participation });
});

router.get('/analytics/organizer/:organizerId', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const organizerId = req.params.organizerId;
  if (req.user.role !== 'admin' && req.user.id !== organizerId) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const eventIds = db.prepare('SELECT id FROM events WHERE organizer_id = ?').all(organizerId).map((e) => e.id);
  if (!eventIds.length) return res.json({ trends: [] });

  const days = Math.min(30, parseInt(req.query.days, 10) || 14);
  const result = [];
  const now = new Date();
  const placeholders = eventIds.map(() => '?').join(',');

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const row = db.prepare(`
      SELECT COUNT(*) as c FROM registrations
      WHERE status != 'cancelled' AND registered_at LIKE ? AND event_id IN (${placeholders})
    `).get(key + '%', ...eventIds);
    result.push({ date: key, count: row.c });
  }
  res.json({ trends: result });
});

router.get('/users', authRequired, requireRole('admin'), (req, res) => {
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

router.patch('/users/:id/role', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const { role: newRole } = req.body || {};
  if (!['student', 'organizer', 'admin'].includes(newRole)) {
    return res.status(400).json({ error: 'Invalid role.' });
  }

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  const adminCount = db.prepare(`
    SELECT COUNT(*) as c FROM users WHERE role = 'admin' AND status = 'active'
  `).get().c;

  if (target.role === 'admin' && newRole !== 'admin' && adminCount <= 1) {
    return res.status(400).json({ error: 'Cannot demote the last admin account.' });
  }

  const fromRole = target.role;
  const ts = nowIso();
  db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(newRole, ts, req.params.id);

  writeAuditLog(db, {
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'USER_ROLE_CHANGED',
    targetType: 'user',
    targetId: req.params.id,
    metadata: { from: fromRole, to: newRole },
  });

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  res.json({ user: rowToUser(updated) });
});

router.get('/audit', authRequired, requireRole('admin'), (req, res) => {
  const limit = Math.min(200, parseInt(req.query.limit, 10) || 50);
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?
  `).all(limit);

  res.json({
    logs: rows.map((r) => ({
      id: r.id,
      actorId: r.actor_id,
      actorRole: r.actor_role,
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id,
      metadata: parseJson(r.metadata, {}),
      createdAt: r.created_at,
    })),
  });
});

export default router;
