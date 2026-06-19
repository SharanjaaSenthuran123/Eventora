/** localStorage keys — demo-only client-side persistence */
export const KEYS = {
  USERS: 'eventora_users',
  SESSION: 'eventora_session',
  EVENTS: 'eventora_events',
  CATEGORIES: 'eventora_categories',
  DEPARTMENTS: 'eventora_departments',
  REGISTRATIONS: 'eventora_registrations',
  NOTIFICATIONS: 'eventora_notifications',
  AUDIT_LOGS: 'eventora_audit_logs',
  FAVORITES: 'eventora_favorites',
  SETTINGS: 'eventora_settings',
  SEEDED: 'eventora_seeded_v3',
  SEED_CONTENT_VERSION: 'eventora_seed_content_v3',
  DEPARTMENTS_CATALOG_VERSION: 'eventora_departments_catalog_v3',
};

export const ROLES = ['student', 'organizer', 'admin'];

export const REGISTRATION_STATUS = {
  CONFIRMED: 'confirmed',
  WAITLISTED: 'waitlisted',
  CANCELLED: 'cancelled',
  ATTENDED: 'attended',
  NO_SHOW: 'no_show',
};

export const EVENTS_PER_PAGE = 12;

export const METADATA_CACHE_KEY = 'eventora_metadata_cache';
export const METADATA_CACHE_TTL_MS = 60 * 60 * 1000;
