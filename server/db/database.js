import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'eventora.db');

let db;

export function getDb() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(database) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  database.exec(schema);
  migrateSchema(database);
}

function columnExists(database, table, column) {
  const cols = database.prepare(`PRAGMA table_info(${table})`).all();
  return cols.some((c) => c.name === column);
}

function migrateSchema(database) {
  const migrations = [
    ['users', 'avatar_url', "ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''"],
    ['events', 'parking_info', "ALTER TABLE events ADD COLUMN parking_info TEXT NOT NULL DEFAULT ''"],
    ['events', 'accessibility_notes', "ALTER TABLE events ADD COLUMN accessibility_notes TEXT NOT NULL DEFAULT ''"],
    ['events', 'dress_code', "ALTER TABLE events ADD COLUMN dress_code TEXT NOT NULL DEFAULT ''"],
    ['events', 'contact_email', "ALTER TABLE events ADD COLUMN contact_email TEXT NOT NULL DEFAULT ''"],
    ['events', 'metadata', "ALTER TABLE events ADD COLUMN metadata TEXT NOT NULL DEFAULT '{}'"],
    ['registrations', 'cancel_reason', 'ALTER TABLE registrations ADD COLUMN cancel_reason TEXT'],
    ['registrations', 'custom_field_responses', "ALTER TABLE registrations ADD COLUMN custom_field_responses TEXT NOT NULL DEFAULT '{}'"],
  ];
  for (const [table, column, sql] of migrations) {
    if (!columnExists(database, table, column)) {
      try { database.exec(sql); } catch { /* ignore */ }
    }
  }

  const defaults = [
    ['siteName', JSON.stringify('Eventora')],
    ['registrationOpen', JSON.stringify(true)],
    ['maxEventsPerOrganizer', JSON.stringify(20)],
  ];
  const upsert = database.prepare('INSERT OR IGNORE INTO platform_settings (key, value) VALUES (?, ?)');
  for (const [key, value] of defaults) upsert.run(key, value);
}

export function createId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function parseJson(val, fallback = null) {
  if (val == null) return fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    departmentId: row.department_id,
    status: row.status,
    studentId: row.student_id,
    phone: row.phone,
    avatarUrl: row.avatar_url || '',
    preferences: parseJson(row.preferences, {}),
    stats: parseJson(row.stats, {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToEvent(row) {
  if (!row) return null;
  const capacity = row.capacity;
  const registered = row.registered;
  const meta = parseJson(row.metadata, {});
  const avgRating = row.avg_rating != null ? Number(row.avg_rating) : meta.avgRating;
  const reviewCount = row.review_count != null ? Number(row.review_count) : meta.reviewCount;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    shortDescription: row.short_description,
    categoryId: row.category_id,
    departmentId: row.department_id,
    organizerId: row.organizer_id,
    organizerIds: [row.organizer_id],
    venue: { name: row.venue_name, building: row.venue_building, room: meta.venueRoom || '' },
    startAt: row.start_at,
    endAt: row.end_at,
    registrationOpensAt: row.registration_opens_at,
    registrationClosesAt: row.registration_closes_at,
    capacity,
    seatStats: {
      registered,
      waitlisted: row.waitlisted,
      attended: row.attended,
      available: Math.max(0, capacity - registered),
    },
    waitlistEnabled: Boolean(row.waitlist_enabled),
    isPublished: Boolean(row.is_published),
    isFeatured: Boolean(row.is_featured),
    status: row.status,
    coverImageUrl: row.cover_image_url,
    gallery: parseJson(row.gallery, []),
    tags: parseJson(row.tags, []),
    customFields: parseJson(row.custom_fields, []),
    parkingInfo: row.parking_info || meta.parkingInfo || '',
    accessibilityNotes: row.accessibility_notes || meta.accessibilityNotes || '',
    dressCode: row.dress_code || meta.dressCode || '',
    contactEmail: row.contact_email || meta.contactEmail || '',
    agenda: meta.agenda || [],
    speakers: meta.speakers || [],
    requirements: meta.requirements || [],
    whatToBring: meta.whatToBring || [],
    organizerInfo: meta.organizerInfo || null,
    avgRating: avgRating || 0,
    reviewCount: reviewCount || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

export function rowToRegistration(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    eventTitle: row.event_title,
    eventStartAt: row.event_start_at,
    status: row.status,
    waitlistPosition: row.waitlist_position,
    ticketId: row.ticket_id,
    ticketToken: row.ticket_token,
    ticketIssuedAt: row.ticket_issued_at,
    registeredAt: row.registered_at,
    cancelledAt: row.cancelled_at,
    checkedInAt: row.checked_in_at,
    checkedInBy: row.checked_in_by,
    checkInMethod: row.check_in_method,
    source: row.source,
    cancelReason: row.cancel_reason,
    customFieldResponses: parseJson(row.custom_field_responses, {}),
  };
}

export function rowToNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    body: row.body,
    eventId: row.event_id,
    read: Boolean(row.read),
    actionUrl: row.action_url,
    createdAt: row.created_at,
  };
}

export function writeAuditLog(database, { actorId, actorRole, action, targetType, targetId, metadata = {} }) {
  const id = createId('log');
  const ts = nowIso();
  database.prepare(`
    INSERT INTO audit_logs (id, actor_id, actor_role, action, target_type, target_id, metadata, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, actorId, actorRole, action, targetType, targetId, JSON.stringify(metadata), ts);
  return id;
}

export function createNotification(database, userId, { type, title, body, eventId, actionUrl }) {
  const id = createId('ntf');
  const ts = nowIso();
  database.prepare(`
    INSERT INTO notifications (id, user_id, type, title, body, event_id, read, action_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(id, userId, type, title, body, eventId || null, actionUrl || null, ts);
  return id;
}

/** Add .transaction() helper matching better-sqlite3 API */
export function withTransaction(database, fn) {
  database.exec('BEGIN');
  try {
    const result = fn();
    database.exec('COMMIT');
    return result;
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}
