import { Router } from 'express';
import {
  createNotification,
  getDb,
  nowIso,
  rowToEvent,
  rowToRegistration,
} from '../db/database.js';
import { authRequired, requireRole } from '../middleware/auth.js';

const router = Router();

function generateTicketId() {
  return `EVT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function generateTicketToken(eventId, userId) {
  return Buffer.from(`${eventId}:${userId}:${Date.now()}`).toString('base64').replace(/=/g, '');
}

function promoteWaitlist(db, eventId, eventRow) {
  const next = db.prepare(`
    SELECT * FROM registrations
    WHERE event_id = ? AND status = 'waitlisted'
    ORDER BY waitlist_position ASC LIMIT 1
  `).get(eventId);

  if (!next) return eventRow;
  const available = eventRow.capacity - eventRow.registered;
  if (available <= 0) return eventRow;

  const ts = nowIso();
  const ticketId = generateTicketId();
  const ticketToken = generateTicketToken(eventId, next.user_id);

  db.prepare(`
    UPDATE registrations SET status = 'confirmed', waitlist_position = NULL,
      ticket_id = ?, ticket_token = ?, ticket_issued_at = ?
    WHERE id = ?
  `).run(ticketId, ticketToken, ts, next.id);

  db.prepare(`
    UPDATE events SET waitlisted = waitlisted - 1, registered = registered + 1, updated_at = ?
    WHERE id = ?
  `).run(ts, eventId);

  createNotification(db, next.user_id, {
    type: 'waitlist_promoted',
    title: 'Promoted from waitlist!',
    body: `A seat opened up for ${next.event_title}. Your ticket is ready.`,
    eventId,
    actionUrl: '/student/tickets.html',
  });

  return db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
}

router.get('/me', authRequired, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM registrations
    WHERE user_id = ? AND status != 'cancelled'
    ORDER BY registered_at DESC
  `).all(req.user.id);
  res.json({ registrations: rows.map(rowToRegistration) });
});

router.get('/event/:eventId', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  if (req.user.role !== 'admin' && event.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const status = req.query.status;
  let sql = `SELECT r.*, u.display_name, u.email FROM registrations r
    JOIN users u ON u.id = r.user_id
    WHERE r.event_id = ? AND r.status != 'cancelled'`;
  const params = [req.params.eventId];
  if (status) { sql += ' AND r.status = ?'; params.push(status); }
  sql += ' ORDER BY r.registered_at ASC';

  const rows = db.prepare(sql).all(...params);
  res.json({
    registrations: rows.map((r) => ({
      ...rowToRegistration(r),
      userDisplayName: r.display_name,
      userEmail: r.email,
    })),
  });
});

router.get('/event/:eventId/export', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (req.user.role !== 'admin' && event.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const rows = db.prepare(`
    SELECT r.*, u.display_name, u.email FROM registrations r
    JOIN users u ON u.id = r.user_id
    WHERE r.event_id = ? AND r.status != 'cancelled'
    ORDER BY r.registered_at ASC
  `).all(req.params.eventId);

  const header = 'Name,Email,Status,Ticket ID,Registered At,Waitlist Position\n';
  const csvRows = rows.map((r) => [
    r.display_name || '',
    r.email || '',
    r.status,
    r.ticket_id || '',
    r.registered_at,
    r.waitlist_position ?? '',
  ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
  res.setHeader('Content-Type', 'text/csv');
  res.send(header + csvRows.join('\n'));
});

router.delete('/:id', authRequired, (req, res) => {
  const db = getDb();
  const { reason } = req.body || {};
  const cancel = db.transaction(() => {
    const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(req.params.id);
    if (!reg || reg.status === 'cancelled') return { ok: false, code: 'NOT_FOUND' };

    if (reg.user_id !== req.user.id && req.user.role === 'student') {
      return { ok: false, code: 'FORBIDDEN' };
    }

    const eventRow = db.prepare('SELECT * FROM events WHERE id = ?').get(reg.event_id);
    if (!eventRow) return { ok: false, code: 'EVENT_NOT_FOUND' };

    const ts = nowIso();
    db.prepare('UPDATE registrations SET status = ?, cancelled_at = ?, cancel_reason = ? WHERE id = ?')
      .run('cancelled', ts, reason || null, req.params.id);

    let updatedEvent = eventRow;
    if (reg.status === 'confirmed') {
      db.prepare('UPDATE events SET registered = registered - 1, updated_at = ? WHERE id = ?')
        .run(ts, reg.event_id);
      updatedEvent = db.prepare('SELECT * FROM events WHERE id = ?').get(reg.event_id);
      updatedEvent = promoteWaitlist(db, reg.event_id, updatedEvent);
    } else if (reg.status === 'waitlisted') {
      db.prepare('UPDATE events SET waitlisted = waitlisted - 1, updated_at = ? WHERE id = ?')
        .run(ts, reg.event_id);
      const waitlisted = db.prepare(`
        SELECT * FROM registrations WHERE event_id = ? AND status = 'waitlisted'
        ORDER BY waitlist_position ASC
      `).all(reg.event_id);
      waitlisted.forEach((r, i) => {
        db.prepare('UPDATE registrations SET waitlist_position = ? WHERE id = ?').run(i + 1, r.id);
      });
    }

    createNotification(db, reg.user_id, {
      type: 'registration_cancelled',
      title: 'Registration cancelled',
      body: `Your registration for ${reg.event_title} was cancelled.`,
      eventId: reg.event_id,
    });

    return { ok: true, event: rowToEvent(updatedEvent) };
  });

  res.json(cancel());
});

router.post('/:id/checkin', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const { ticketIdOrToken, eventId } = req.body || {};

  const reg = db.prepare(`
    SELECT * FROM registrations WHERE id = ? AND status != 'cancelled'
  `).get(req.params.id);

  let registration = reg;
  if (!registration && ticketIdOrToken && eventId) {
    registration = db.prepare(`
      SELECT * FROM registrations
      WHERE event_id = ? AND (ticket_id = ? OR ticket_token = ?) AND status != 'cancelled'
    `).get(eventId, ticketIdOrToken, ticketIdOrToken);
  }

  if (!registration) return res.json({ ok: false, code: 'INVALID_TICKET' });
  if (registration.status === 'attended') {
    return res.json({ ok: true, alreadyCheckedIn: true, registration: rowToRegistration(registration) });
  }
  if (registration.status !== 'confirmed') {
    return res.json({ ok: false, code: 'NOT_CONFIRMED', registration: rowToRegistration(registration) });
  }

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(registration.event_id);
  if (req.user.role !== 'admin' && event?.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const ts = nowIso();
  db.prepare(`
    UPDATE registrations SET status = 'attended', checked_in_at = ?, checked_in_by = ?, check_in_method = 'qr_scan'
    WHERE id = ?
  `).run(ts, req.user.id, registration.id);

  db.prepare('UPDATE events SET attended = attended + 1, updated_at = ? WHERE id = ?')
    .run(ts, registration.event_id);

  db.prepare(`
    UPDATE users SET stats = json_set(stats, '$.eventsAttended', COALESCE(json_extract(stats, '$.eventsAttended'), 0) + 1)
    WHERE id = ?
  `).run(registration.user_id);

  const updated = db.prepare('SELECT * FROM registrations WHERE id = ?').get(registration.id);
  res.json({ ok: true, registration: rowToRegistration(updated) });
});

router.post('/bulk-checkin', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const { eventId, ticketIds } = req.body || {};
  if (!eventId || !Array.isArray(ticketIds) || !ticketIds.length) {
    return res.status(400).json({ error: 'eventId and ticketIds array required.' });
  }

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (req.user.role !== 'admin' && event.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const results = [];
  const ts = nowIso();

  for (const raw of ticketIds) {
    const ticketId = String(raw).trim();
    if (!ticketId) continue;

    const registration = db.prepare(`
      SELECT * FROM registrations
      WHERE event_id = ? AND (ticket_id = ? OR ticket_token = ?) AND status != 'cancelled'
    `).get(eventId, ticketId, ticketId);

    if (!registration) {
      results.push({ ticketId, ok: false, code: 'INVALID_TICKET' });
      continue;
    }
    if (registration.status === 'attended') {
      results.push({ ticketId, ok: true, alreadyCheckedIn: true });
      continue;
    }
    if (registration.status !== 'confirmed') {
      results.push({ ticketId, ok: false, code: 'NOT_CONFIRMED' });
      continue;
    }

    db.prepare(`
      UPDATE registrations SET status = 'attended', checked_in_at = ?, checked_in_by = ?, check_in_method = 'bulk'
      WHERE id = ?
    `).run(ts, req.user.id, registration.id);
    db.prepare('UPDATE events SET attended = attended + 1, updated_at = ? WHERE id = ?').run(ts, eventId);
    results.push({ ticketId, ok: true });
  }

  res.json({ results, checkedIn: results.filter((r) => r.ok && !r.alreadyCheckedIn).length });
});

export default router;
