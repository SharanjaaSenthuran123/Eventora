/**
 * Eventora — localStorage data layer
 * Key: "events"
 */

const STORAGE_KEY = 'events';
const REGISTRATIONS_KEY = 'registrations';

/** @typedef {{ id: string, title: string, description: string, date: string, capacity: number, registeredCount: number }} Event */
/** @typedef {{ id: string, eventId: string, eventTitle: string, ticketId: string, registeredAt: string }} Registration */

/**
 * Load all events from localStorage.
 * @returns {Event[]}
 */
export function getEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persist the full events array.
 * @param {Event[]} events
 */
export function saveEvents(events) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

/**
 * Find a single event by id.
 * @param {string} id
 * @returns {Event | undefined}
 */
export function getEventById(id) {
  return getEvents().find((event) => event.id === id);
}

/**
 * Generate a unique id.
 * @param {string} [prefix]
 * @returns {string}
 */
function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Load all registrations from localStorage.
 * @returns {Registration[]}
 */
export function getRegistrations() {
  try {
    const raw = localStorage.getItem(REGISTRATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persist the full registrations array.
 * @param {Registration[]} registrations
 */
export function saveRegistrations(registrations) {
  localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(registrations));
}

/**
 * Find a registration for a specific event (one per user/browser).
 * @param {string} eventId
 * @returns {Registration | undefined}
 */
export function getRegistrationForEvent(eventId) {
  return getRegistrations().find((registration) => registration.eventId === eventId);
}

/**
 * Whether the user has already registered for an event.
 * @param {string} eventId
 * @returns {boolean}
 */
export function hasRegisteredForEvent(eventId) {
  return Boolean(getRegistrationForEvent(eventId));
}

/**
 * Create and save a new event.
 * @param {{ title: string, description: string, date: string, capacity: number }} data
 * @returns {Event}
 */
export function addEvent(data) {
  const event = {
    id: createId('evt'),
    title: data.title.trim(),
    description: data.description.trim(),
    date: data.date,
    capacity: Number(data.capacity),
    registeredCount: 0,
  };

  const events = getEvents();
  events.push(event);
  saveEvents(events);
  return event;
}

/**
 * Increase registration count for an event and persist a ticket.
 * @param {string} id
 * @returns {{ event: Event, registration: Registration } | null}
 */
export function registerForEvent(id) {
  if (hasRegisteredForEvent(id)) return null;

  const events = getEvents();
  const index = events.findIndex((event) => event.id === id);
  if (index === -1) return null;

  const event = events[index];
  if (event.registeredCount >= event.capacity) return null;

  event.registeredCount += 1;
  events[index] = event;
  saveEvents(events);

  const registration = {
    id: createId('reg'),
    eventId: event.id,
    eventTitle: event.title,
    ticketId: `EVT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
    registeredAt: new Date().toISOString(),
  };

  const registrations = getRegistrations();
  registrations.push(registration);
  saveRegistrations(registrations);

  return { event, registration };
}

/**
 * Seats remaining for an event.
 * @param {Event} event
 * @returns {number}
 */
export function getSeatsLeft(event) {
  return Math.max(0, event.capacity - event.registeredCount);
}

/**
 * Seed demo events when storage is empty (first visit).
 */
export function seedDemoEvents() {
  if (getEvents().length > 0) return;

  saveEvents([
    {
      id: 'demo-hackathon',
      title: 'Campus Hackathon 2026',
      description:
        'A 24-hour coding marathon for students across all departments. Build something amazing, win prizes, and network with industry mentors.',
      date: '2026-04-12',
      capacity: 120,
      registeredCount: 87,
    },
    {
      id: 'demo-career-fair',
      title: 'Spring Career Fair',
      description:
        'Meet recruiters from top tech companies and startups. Bring your resume and dress professionally.',
      date: '2026-03-28',
      capacity: 300,
      registeredCount: 214,
    },
    {
      id: 'demo-workshop',
      title: 'Intro to Web Development',
      description:
        'Hands-on workshop covering HTML, CSS, and JavaScript fundamentals. Laptops required — no prior experience needed.',
      date: '2026-03-15',
      capacity: 40,
      registeredCount: 40,
    },
  ]);
}
