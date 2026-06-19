import { KEYS, createId, getCollection, getItem, nowIso, setCollection, setItem, upsertRecord } from '../core/storage.js';
import { METADATA_CACHE_KEY } from '../utils/constants.js';
import {
  DEPARTMENT_DESCRIPTIONS,
  buildDemoEvents,
  getDemoAuditLogs,
  getDemoCategories,
  getDemoNotifications,
  getDemoUsers,
} from '../data/demo-content.js';
import { hashPassword } from './auth.service.js';

const DEPARTMENTS_CATALOG_V3 = 'v3';

export function getDefaultDepartments() {
  const createdAt = nowIso();
  const base = [
    { id: 'dept_cs', name: 'Computer Science', code: 'CS', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_eng', name: 'Engineering', code: 'ENG', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_ee', name: 'Electrical Engineering', code: 'EE', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_me', name: 'Mechanical Engineering', code: 'ME', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_ce', name: 'Civil Engineering', code: 'CE', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_bus', name: 'Business Administration', code: 'BUS', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_econ', name: 'Economics', code: 'ECON', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_arts', name: 'Arts & Humanities', code: 'ART', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_fa', name: 'Fine Arts', code: 'FA', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_music', name: 'Music', code: 'MUS', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_arch', name: 'Architecture', code: 'ARCH', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_sci', name: 'Science', code: 'SCI', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_bio', name: 'Biology', code: 'BIO', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_chem', name: 'Chemistry', code: 'CHEM', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_phys', name: 'Physics', code: 'PHY', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_math', name: 'Mathematics', code: 'MATH', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_envsci', name: 'Environmental Science', code: 'ENVS', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_biotech', name: 'Biotechnology', code: 'BT', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_ds', name: 'Data Science', code: 'DS', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_it', name: 'Information Technology', code: 'IT', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_psych', name: 'Psychology', code: 'PSY', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_socio', name: 'Sociology', code: 'SOC', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_anthro', name: 'Anthropology', code: 'ANTH', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_english', name: 'English', code: 'ENGL', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_hist', name: 'History', code: 'HIST', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_poli', name: 'Political Science', code: 'POLI', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_journal', name: 'Journalism', code: 'JOUR', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_edu', name: 'Education', code: 'EDU', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_med', name: 'Medicine', code: 'MED', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_nursing', name: 'Nursing', code: 'NURS', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_pharm', name: 'Pharmacy', code: 'PHARM', campusId: 'main', isActive: true, createdAt },
    { id: 'dept_law', name: 'Law', code: 'LAW', campusId: 'main', isActive: true, createdAt },
  ];
  return base.map((d) => ({
    ...d,
    description: DEPARTMENT_DESCRIPTIONS[d.id] || '',
  }));
}

export function ensureDepartmentsCatalog() {
  if (getItem(KEYS.DEPARTMENTS_CATALOG_VERSION) === DEPARTMENTS_CATALOG_V3) return;

  const defaults = getDefaultDepartments();
  const existing = getCollection(KEYS.DEPARTMENTS);
  const byId = new Map(existing.map((d) => [d.id, d]));

  for (const dept of defaults) {
    const existingDept = byId.get(dept.id);
    if (!existingDept) {
      byId.set(dept.id, dept);
    } else if (dept.description && !existingDept.description) {
      byId.set(dept.id, { ...existingDept, description: dept.description });
    }
  }

  const merged = Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  const changed =
    merged.length !== existing.length
    || merged.some((d, i) => d.id !== existing[i]?.id);

  if (changed) {
    setCollection(KEYS.DEPARTMENTS, merged);
    try {
      sessionStorage.removeItem(METADATA_CACHE_KEY);
    } catch { /* ignore */ }
  }

  setItem(KEYS.DEPARTMENTS_CATALOG_VERSION, DEPARTMENTS_CATALOG_V3);
}

function daysFromNow(n, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function daysAgo(n, hour = 14) {
  return daysFromNow(-n, hour);
}

export function migrateLegacyStorage() {
  try {
    const legacyEvents = localStorage.getItem('events');
    if (legacyEvents && getItem(KEYS.EVENTS, []).length === 0) {
      const parsed = JSON.parse(legacyEvents);
      if (Array.isArray(parsed)) {
        const migrated = parsed.map((e) => ({
          id: e.id,
          title: e.title,
          slug: e.title.toLowerCase().replace(/\s+/g, '-'),
          description: e.description,
          shortDescription: e.description?.slice(0, 160),
          categoryId: 'cat_workshop',
          departmentId: 'dept_cs',
          organizerId: 'usr_organizer_demo',
          organizerIds: ['usr_organizer_demo'],
          venue: { name: 'Main Campus', building: 'Block A' },
          startAt: `${e.date}T10:00:00.000Z`,
          endAt: `${e.date}T18:00:00.000Z`,
          registrationOpensAt: daysAgo(30),
          registrationClosesAt: `${e.date}T09:00:00.000Z`,
          capacity: e.capacity,
          seatStats: {
            registered: e.registeredCount || 0,
            waitlisted: 0,
            attended: 0,
            available: Math.max(0, e.capacity - (e.registeredCount || 0)),
          },
          waitlistEnabled: true,
          isPublished: true,
          isFeatured: false,
          status: 'upcoming',
          coverImageUrl: '',
          gallery: [],
          tags: ['campus'],
          createdAt: nowIso(),
          updatedAt: nowIso(),
          publishedAt: nowIso(),
        }));
        setCollection(KEYS.EVENTS, migrated);
      }
    }
  } catch { /* ignore */ }
}

export function ensureSeedContentV3() {
  if (getItem(KEYS.SEED_CONTENT_VERSION) === 'v3') return;

  const richEvents = buildDemoEvents(daysFromNow, daysAgo, nowIso);
  const eventById = new Map(richEvents.map((e) => [e.id, e]));
  const existingEvents = getCollection(KEYS.EVENTS);
  const mergedEvents = existingEvents.length
    ? existingEvents.map((e) => (eventById.has(e.id) ? { ...e, ...eventById.get(e.id) } : e))
    : richEvents;
  if (!existingEvents.length) setCollection(KEYS.EVENTS, richEvents);
  else setCollection(KEYS.EVENTS, mergedEvents);

  const richCategories = getDemoCategories();
  const catById = new Map(richCategories.map((c) => [c.id, c]));
  setCollection(
    KEYS.CATEGORIES,
    getCollection(KEYS.CATEGORIES).map((c) => (catById.has(c.id) ? { ...c, ...catById.get(c.id) } : c))
  );

  ensureDepartmentsCatalog();

  const existingUsers = getCollection(KEYS.USERS);
  const demoUsers = getDemoUsers(hashPassword, nowIso);
  const userIds = new Set(existingUsers.map((u) => u.id));
  const newUsers = demoUsers.filter((u) => !userIds.has(u.id));
  if (newUsers.length) setCollection(KEYS.USERS, [...existingUsers, ...newUsers]);

  if (!getCollection(KEYS.NOTIFICATIONS).length) {
    setCollection(KEYS.NOTIFICATIONS, getDemoNotifications(nowIso, daysAgo));
  }

  if (!getCollection(KEYS.AUDIT_LOGS).length) {
    setCollection(KEYS.AUDIT_LOGS, getDemoAuditLogs(nowIso, daysAgo));
  }

  try {
    sessionStorage.removeItem(METADATA_CACHE_KEY);
  } catch { /* ignore */ }

  setItem(KEYS.SEED_CONTENT_VERSION, 'v3');
}

export function seedIfNeeded() {
  const wasSeeded = getItem(KEYS.SEEDED, false) || getItem('eventora_seeded_v2', false);
  if (wasSeeded) {
    if (!getItem(KEYS.SEEDED, false)) setItem(KEYS.SEEDED, true);
    migrateLegacyStorage();
    ensureSeedContentV3();
    return;
  }

  const categories = getDemoCategories();
  const departments = getDefaultDepartments();
  const users = getDemoUsers(hashPassword, nowIso);
  const events = buildDemoEvents(daysFromNow, daysAgo, nowIso);

  setCollection(KEYS.CATEGORIES, categories);
  setCollection(KEYS.DEPARTMENTS, departments);
  setCollection(KEYS.USERS, users);
  setCollection(KEYS.EVENTS, events);

  const registrations = [
    {
      id: 'evt_robotics_usr_student_demo',
      userId: 'usr_student_demo',
      eventId: 'evt_robotics',
      eventTitle: 'Robotics Showcase',
      eventStartAt: events.find((e) => e.id === 'evt_robotics').startAt,
      status: 'confirmed',
      waitlistPosition: null,
      ticketId: 'EVT-DEMO0001',
      ticketToken: 'demo_token_robotics',
      ticketIssuedAt: nowIso(),
      registeredAt: daysAgo(3),
      cancelledAt: null,
      source: 'web',
    },
    {
      id: 'evt_ml_seminar_usr_student_demo',
      userId: 'usr_student_demo',
      eventId: 'evt_ml_seminar',
      eventTitle: 'Machine Learning Research Seminar',
      eventStartAt: events.find((e) => e.id === 'evt_ml_seminar').startAt,
      status: 'confirmed',
      waitlistPosition: null,
      ticketId: 'EVT-DEMO0002',
      ticketToken: 'demo_token_ml',
      ticketIssuedAt: nowIso(),
      registeredAt: daysAgo(5),
      cancelledAt: null,
      source: 'web',
    },
    {
      id: 'evt_past_tech_talk_usr_student_demo',
      userId: 'usr_student_demo',
      eventId: 'evt_past_tech_talk',
      eventTitle: 'Cloud Architecture Tech Talk (Past)',
      eventStartAt: events.find((e) => e.id === 'evt_past_tech_talk').startAt,
      status: 'attended',
      waitlistPosition: null,
      ticketId: 'EVT-DEMO0003',
      ticketToken: 'demo_token_cloud',
      ticketIssuedAt: daysAgo(20),
      registeredAt: daysAgo(22),
      cancelledAt: null,
      source: 'web',
    },
  ];
  setCollection(KEYS.REGISTRATIONS, registrations);

  setCollection(KEYS.FAVORITES, [
    { id: 'usr_student_demo_evt_hackathon_2026', userId: 'usr_student_demo', eventId: 'evt_hackathon_2026', createdAt: nowIso() },
  ]);

  setCollection(KEYS.NOTIFICATIONS, getDemoNotifications(nowIso, daysAgo));
  setCollection(KEYS.AUDIT_LOGS, getDemoAuditLogs(nowIso, daysAgo));

  setItem(KEYS.SETTINGS, {
    platformName: 'Eventora',
    registrationDomain: '@esu.edu',
    allowPublicRegistration: true,
    features: { waitlist: true, certificates: true, pwa: true },
  });
  setItem(KEYS.SEEDED, true);
  setItem(KEYS.SEED_CONTENT_VERSION, 'v3');
}

export function initAppData() {
  seedIfNeeded();
  ensureDepartmentsCatalog();
  migrateLegacyStorage();
}
