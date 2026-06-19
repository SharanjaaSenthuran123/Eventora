import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  createId,
  getDb,
  nowIso,
  rowToUser,
  writeAuditLog,
} from '../db/database.js';
import { authRequired, signToken } from '../middleware/auth.js';

const router = Router();

function publicUser(row) {
  const u = rowToUser(row);
  if (!u) return null;
  return u;
}

router.post('/register', (req, res) => {
  const db = getDb();
  const { email, password, displayName, departmentId, role } = req.body || {};

  if (!email?.trim() || !password || !displayName?.trim()) {
    return res.status(400).json({ error: 'Email, password, and display name are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.', code: 'auth/email-already-in-use' });
  }

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  let assignedRole = 'student';
  if (userCount === 0) assignedRole = 'admin';
  else if (adminEmail && normalizedEmail === adminEmail) assignedRole = 'admin';
  else if (role === 'organizer' || role === 'admin') assignedRole = 'student';

  const id = createId('usr');
  const ts = nowIso();
  const passwordHash = bcrypt.hashSync(password, 10);

  db.prepare(`
    INSERT INTO users (id, email, display_name, role, department_id, password_hash, status, preferences, stats, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', '{"theme":"system","emailNotifications":true}', '{"eventsRegistered":0,"eventsAttended":0}', ?, ?)
  `).run(id, normalizedEmail, displayName.trim(), assignedRole, departmentId || null, passwordHash, ts, ts);

  if (assignedRole === 'admin' && userCount > 0) {
    writeAuditLog(db, {
      actorId: id,
      actorRole: 'admin',
      action: 'USER_ROLE_ASSIGNED',
      targetType: 'user',
      targetId: id,
      metadata: { role: 'admin', reason: 'ADMIN_EMAIL match' },
    });
  }

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const user = publicUser(row);
  const token = signToken(user);

  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const db = getDb();
  const { email, password } = req.body || {};

  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!row) {
    return res.status(401).json({ error: 'No account found with this email.', code: 'auth/user-not-found' });
  }
  if (row.status === 'disabled') {
    return res.status(403).json({ error: 'This account has been disabled.', code: 'auth/user-disabled' });
  }
  if (!bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Incorrect password.', code: 'auth/wrong-password' });
  }

  const user = publicUser(row);
  const token = signToken(user);
  res.json({ token, user });
});

router.get('/me', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!row) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({ user: publicUser(row) });
});

router.patch('/me', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found.' });

  const { displayName, departmentId, preferences, studentId, phone, avatarUrl } = req.body || {};
  const ts = nowIso();
  const currentPrefs = JSON.parse(row.preferences || '{}');
  const newPrefs = preferences ? { ...currentPrefs, ...preferences } : currentPrefs;

  db.prepare(`
    UPDATE users SET
      display_name = COALESCE(?, display_name),
      department_id = COALESCE(?, department_id),
      preferences = ?,
      student_id = COALESCE(?, student_id),
      phone = COALESCE(?, phone),
      avatar_url = COALESCE(?, avatar_url),
      updated_at = ?
    WHERE id = ?
  `).run(
    displayName?.trim() || null,
    departmentId !== undefined ? departmentId : null,
    JSON.stringify(newPrefs),
    studentId !== undefined ? studentId : null,
    phone !== undefined ? phone : null,
    avatarUrl !== undefined ? avatarUrl : null,
    ts,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(updated) });
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email?.trim()) {
    return res.status(400).json({ error: 'Email is required.' });
  }
  const db = getDb();
  const row = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!row) {
    return res.status(404).json({ error: 'No account found with this email.', code: 'auth/user-not-found' });
  }
  res.json({ message: 'If an account exists, a reset link would be sent. (Password reset is not implemented yet.)' });
});

export default router;
