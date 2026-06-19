import { Router } from 'express';
import {
  createId,
  createNotification,
  getDb,
  nowIso,
  rowToEvent,
  rowToRegistration,
  writeAuditLog,
} from '../db/database.js';
import { authRequired, optionalAuth, requireRole } from '../middleware/auth.js';

const router = Router();

function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function generateTicketId() {
  return `EVT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function generateTicketToken(eventId, userId) {
  return Buffer.from(`${eventId}:${userId}:${Date.now()}`).toString('base64').replace(/=/g, '');
}

function listEvents(req, res) {
  const db = getDb();
  const {
    categoryId,
    departmentId,
    search,
    featured,
    organizerId,
    status,
    published,
    dateFrom,
    dateTo,
    hasCapacity,
    sortBy,
    page = '1',
    limit = '100',
  } = req.query;

  let sql = `
    SELECT e.*,
      (SELECT AVG(rating) FROM event_reviews WHERE event_id = e.id) as avg_rating,
      (SELECT COUNT(*) FROM event_reviews WHERE event_id = e.id) as review_count
    FROM events e WHERE 1=1`;
  const params = [];

  if (published === 'all') {
    // no filter
  } else if (published === 'false') {
    sql += ' AND e.is_published = 0';
  } else {
    sql += ' AND e.is_published = 1';
  }
  if (categoryId) { sql += ' AND e.category_id = ?'; params.push(categoryId); }
  if (departmentId) { sql += ' AND e.department_id = ?'; params.push(departmentId); }
  if (featured === 'true') { sql += ' AND e.is_featured = 1'; }
  if (organizerId) { sql += ' AND e.organizer_id = ?'; params.push(organizerId); }
  if (status) { sql += ' AND e.status = ?'; params.push(status); }
  if (dateFrom) { sql += ' AND e.start_at >= ?'; params.push(dateFrom); }
  if (dateTo) { sql += ' AND e.start_at <= ?'; params.push(dateTo); }
  if (hasCapacity === 'true') { sql += ' AND e.registered < e.capacity'; }
  if (search) {
    sql += ' AND (LOWER(e.title) LIKE ? OR LOWER(e.description) LIKE ? OR LOWER(e.tags) LIKE ?)';
    const q = `%${search.toLowerCase()}%`;
    params.push(q, q, q);
  }

  if (sortBy === 'popularity') {
    sql += ' ORDER BY e.registered DESC, e.start_at ASC';
  } else if (sortBy === 'rating') {
    sql += ' ORDER BY (avg_rating IS NULL), avg_rating DESC, e.start_at ASC';
  } else {
    sql += ' ORDER BY e.start_at ASC';
  }

  const rows = db.prepare(sql).all(...params);

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));
  const start = (pageNum - 1) * limitNum;
  const events = rows.slice(start, start + limitNum).map(rowToEvent);

  res.json({ events, total: rows.length, page: pageNum, limit: limitNum });
}

router.get('/', optionalAuth, listEvents);

router.get('/featured', (_req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM events WHERE is_published = 1 AND is_featured = 1 ORDER BY start_at ASC LIMIT 10
  `).all();
  res.json({ events: rows.map(rowToEvent) });
});

router.get('/:id/related', optionalAuth, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });

  const related = db.prepare(`
    SELECT e.*,
      (SELECT AVG(rating) FROM event_reviews WHERE event_id = e.id) as avg_rating,
      (SELECT COUNT(*) FROM event_reviews WHERE event_id = e.id) as review_count
    FROM events e
    WHERE e.is_published = 1 AND e.id != ?
      AND (e.category_id = ? OR e.department_id = ?)
    ORDER BY e.start_at ASC
    LIMIT 5
  `).all(req.params.id, row.category_id, row.department_id);

  res.json({ events: related.map(rowToEvent) });
});

router.get('/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const row = db.prepare(`
    SELECT e.*,
      (SELECT AVG(rating) FROM event_reviews WHERE event_id = e.id) as avg_rating,
      (SELECT COUNT(*) FROM event_reviews WHERE event_id = e.id) as review_count
    FROM events e WHERE e.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });
  if (!row.is_published && req.user?.role !== 'admin' && req.user?.id !== row.organizer_id) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  res.json({ event: rowToEvent(row) });
});

router.post('/', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const data = req.body || {};
  if (!data.title?.trim()) return res.status(400).json({ error: 'Title is required.' });

  const capacity = Number(data.capacity) || 50;
  const id = createId('evt');
  const ts = nowIso();
  const isPublished = Boolean(data.isPublished);

  db.prepare(`
    INSERT INTO events (
      id, title, slug, description, short_description, category_id, department_id, organizer_id,
      venue_name, venue_building, start_at, end_at, registration_opens_at, registration_closes_at,
      capacity, registered, waitlisted, attended, waitlist_enabled, is_published, is_featured, status,
      cover_image_url, gallery, tags, custom_fields,
      parking_info, accessibility_notes, dress_code, contact_email, metadata,
      created_at, updated_at, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.title.trim(),
    slugify(data.title),
    data.description?.trim() || '',
    (data.shortDescription || data.description || '').slice(0, 160),
    data.categoryId || null,
    data.departmentId || null,
    req.user.id,
    data.venueName || 'TBD',
    data.venueBuilding || '',
    data.startAt || ts,
    data.endAt || data.startAt || ts,
    data.registrationOpensAt || ts,
    data.registrationClosesAt || data.startAt || ts,
    capacity,
    data.waitlistEnabled !== false ? 1 : 0,
    isPublished ? 1 : 0,
    data.isFeatured ? 1 : 0,
    data.status || 'upcoming',
    data.coverImageUrl || '',
    JSON.stringify(data.gallery || []),
    JSON.stringify(data.tags || []),
    JSON.stringify(data.customFields || []),
    data.parkingInfo || '',
    data.accessibilityNotes || '',
    data.dressCode || '',
    data.contactEmail || '',
    JSON.stringify(data.metadata || {}),
    ts,
    ts,
    isPublished ? ts : null
  );

  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  res.status(201).json({ event: rowToEvent(row) });
});

router.put('/:id', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && row.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const data = req.body || {};
  const capacity = data.capacity !== undefined ? Number(data.capacity) : row.capacity;
  if (capacity < row.registered) {
    return res.status(400).json({ error: 'Capacity cannot be less than current registrations.' });
  }

  const ts = nowIso();
  const title = data.title !== undefined ? data.title.trim() : row.title;
  const isPublished = data.isPublished !== undefined ? Boolean(data.isPublished) : Boolean(row.is_published);

  db.prepare(`
    UPDATE events SET
      title = ?, slug = ?, description = ?, short_description = ?,
      category_id = COALESCE(?, category_id), department_id = COALESCE(?, department_id),
      venue_name = COALESCE(?, venue_name), venue_building = COALESCE(?, venue_building),
      start_at = COALESCE(?, start_at), end_at = COALESCE(?, end_at),
      registration_opens_at = COALESCE(?, registration_opens_at),
      registration_closes_at = COALESCE(?, registration_closes_at),
      capacity = ?, waitlist_enabled = COALESCE(?, waitlist_enabled),
      is_published = ?, is_featured = COALESCE(?, is_featured),
      status = COALESCE(?, status), cover_image_url = COALESCE(?, cover_image_url),
      tags = COALESCE(?, tags), custom_fields = COALESCE(?, custom_fields),
      parking_info = COALESCE(?, parking_info), accessibility_notes = COALESCE(?, accessibility_notes),
      dress_code = COALESCE(?, dress_code), contact_email = COALESCE(?, contact_email),
      metadata = COALESCE(?, metadata),
      updated_at = ?, published_at = CASE WHEN ? = 1 AND published_at IS NULL THEN ? ELSE published_at END
    WHERE id = ?
  `).run(
    title,
    slugify(title),
    data.description !== undefined ? data.description.trim() : row.description,
    data.shortDescription !== undefined ? data.shortDescription : row.short_description,
    data.categoryId !== undefined ? data.categoryId : null,
    data.departmentId !== undefined ? data.departmentId : null,
    data.venueName !== undefined ? data.venueName : null,
    data.venueBuilding !== undefined ? data.venueBuilding : null,
    data.startAt !== undefined ? data.startAt : null,
    data.endAt !== undefined ? data.endAt : null,
    data.registrationOpensAt !== undefined ? data.registrationOpensAt : null,
    data.registrationClosesAt !== undefined ? data.registrationClosesAt : null,
    capacity,
    data.waitlistEnabled !== undefined ? (data.waitlistEnabled ? 1 : 0) : null,
    isPublished ? 1 : 0,
    data.isFeatured !== undefined ? (data.isFeatured ? 1 : 0) : null,
    data.status !== undefined ? data.status : null,
    data.coverImageUrl !== undefined ? data.coverImageUrl : null,
    data.tags !== undefined ? JSON.stringify(data.tags) : null,
    data.customFields !== undefined ? JSON.stringify(data.customFields) : null,
    data.parkingInfo !== undefined ? data.parkingInfo : null,
    data.accessibilityNotes !== undefined ? data.accessibilityNotes : null,
    data.dressCode !== undefined ? data.dressCode : null,
    data.contactEmail !== undefined ? data.contactEmail : null,
    data.metadata !== undefined ? JSON.stringify(data.metadata) : null,
    ts,
    isPublished ? 1 : 0,
    ts,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  res.json({ event: rowToEvent(updated) });
});

router.post('/:id/register', authRequired, requireRole('student'), (req, res) => {
  const db = getDb();
  const eventId = req.params.id;
  const userId = req.user.id;

  const result = db.transaction(() => {
    const existing = db.prepare(`
      SELECT * FROM registrations WHERE user_id = ? AND event_id = ? AND status != 'cancelled'
    `).get(userId, eventId);
    if (existing) {
      return { ok: false, code: 'ALREADY_REGISTERED', registration: rowToRegistration(existing) };
    }

    const eventRow = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!eventRow || !eventRow.is_published) {
      return { ok: false, code: 'EVENT_NOT_FOUND' };
    }

    const now = Date.now();
    if (now < new Date(eventRow.registration_opens_at).getTime()) {
      return { ok: false, code: 'REGISTRATION_NOT_OPEN' };
    }
    if (now > new Date(eventRow.registration_closes_at).getTime()) {
      return { ok: false, code: 'REGISTRATION_CLOSED' };
    }

    const available = eventRow.capacity - eventRow.registered;
    let status = 'confirmed';
    let waitlistPosition = null;
    let ticketId = null;
    let ticketToken = null;
    let ticketIssuedAt = null;
    const ts = nowIso();

    if (available > 0) {
      db.prepare('UPDATE events SET registered = registered + 1, updated_at = ? WHERE id = ?').run(ts, eventId);
    } else if (eventRow.waitlist_enabled) {
      status = 'waitlisted';
      waitlistPosition = eventRow.waitlisted + 1;
      db.prepare('UPDATE events SET waitlisted = waitlisted + 1, updated_at = ? WHERE id = ?').run(ts, eventId);
    } else {
      return { ok: false, code: 'EVENT_FULL' };
    }

    if (status === 'confirmed') {
      ticketId = generateTicketId();
      ticketToken = generateTicketToken(eventId, userId);
      ticketIssuedAt = ts;
    }

    const regId = `${eventId}_${userId}`;
    const customResponses = JSON.stringify(req.body?.customFieldResponses || {});
    db.prepare(`
      INSERT INTO registrations (
        id, user_id, event_id, event_title, event_start_at, status, waitlist_position,
        ticket_id, ticket_token, ticket_issued_at, registered_at, source, custom_field_responses
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'web', ?)
    `).run(
      regId, userId, eventId, eventRow.title, eventRow.start_at, status, waitlistPosition,
      ticketId, ticketToken, ticketIssuedAt, ts, customResponses
    );

    const msg = status === 'confirmed'
      ? `You're registered for ${eventRow.title}!`
      : `Added to waitlist for ${eventRow.title} (position #${waitlistPosition})`;

    createNotification(db, userId, {
      type: status === 'confirmed' ? 'registration_confirmed' : 'waitlisted',
      title: status === 'confirmed' ? "You're registered!" : 'Waitlisted',
      body: msg,
      eventId,
      actionUrl: '/student/tickets.html',
    });

    const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(regId);
    const updatedEvent = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    return { ok: true, registration: rowToRegistration(reg), event: rowToEvent(updatedEvent) };
  })();

  res.json(result);
});

router.patch('/:id/publish', authRequired, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && row.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const isPublished = req.body?.isPublished !== undefined ? Boolean(req.body.isPublished) : !row.is_published;
  const ts = nowIso();

  db.prepare(`
    UPDATE events SET is_published = ?, updated_at = ?,
      published_at = CASE WHEN ? = 1 AND published_at IS NULL THEN ? ELSE published_at END
    WHERE id = ?
  `).run(isPublished ? 1 : 0, ts, isPublished ? 1 : 0, ts, req.params.id);

  const updated = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  res.json({ event: rowToEvent(updated) });
});

router.patch('/:id/featured', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });

  const featured = Boolean(req.body?.featured);
  const ts = nowIso();
  db.prepare('UPDATE events SET is_featured = ?, updated_at = ? WHERE id = ?').run(featured ? 1 : 0, ts, req.params.id);

  writeAuditLog(db, {
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'EVENT_FEATURED_TOGGLED',
    targetType: 'event',
    targetId: req.params.id,
    metadata: { featured },
  });

  const updated = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  res.json({ event: rowToEvent(updated) });
});

router.post('/:id/duplicate', authRequired, requireRole('organizer', 'admin'), (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && row.organizer_id !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const id = createId('evt');
  const ts = nowIso();
  const title = `${row.title} (Copy)`;

  db.prepare(`
    INSERT INTO events (
      id, title, slug, description, short_description, category_id, department_id, organizer_id,
      venue_name, venue_building, start_at, end_at, registration_opens_at, registration_closes_at,
      capacity, registered, waitlisted, attended, waitlist_enabled, is_published, is_featured, status,
      cover_image_url, gallery, tags, custom_fields,
      parking_info, accessibility_notes, dress_code, contact_email, metadata,
      created_at, updated_at, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, 0, 0, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  `).run(
    id, title, slugify(title), row.description, row.short_description,
    row.category_id, row.department_id, req.user.id,
    row.venue_name, row.venue_building, row.start_at, row.end_at,
    row.registration_opens_at, row.registration_closes_at, row.capacity,
    row.waitlist_enabled, row.cover_image_url, row.gallery, row.tags, row.custom_fields,
    row.parking_info, row.accessibility_notes, row.dress_code, row.contact_email, row.metadata,
    ts, ts
  );

  const cloned = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  res.status(201).json({ event: rowToEvent(cloned) });
});

router.delete('/:id', authRequired, requireRole('admin'), (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Event not found.' });

  db.prepare('DELETE FROM favorites WHERE event_id = ?').run(req.params.id);
  db.prepare('DELETE FROM registrations WHERE event_id = ?').run(req.params.id);
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);

  writeAuditLog(db, {
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'EVENT_DELETED',
    targetType: 'event',
    targetId: req.params.id,
  });

  res.json({ ok: true });
});

export default router;
