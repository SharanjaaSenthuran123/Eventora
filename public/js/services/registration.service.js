import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import {
  KEYS,
  getCollection,
  nowIso,
  upsertRecord,
  withMutex,
} from '../core/storage.js';
import { REGISTRATION_STATUS } from '../utils/constants.js';
import { createNotification } from './notification.service.js';

function regId(eventId, userId) {
  return `${eventId}_${userId}`;
}

function localGetRegistrations() {
  return getCollection(KEYS.REGISTRATIONS);
}

function localGetRegistration(eventId, userId) {
  return localGetRegistrations().find(
    (r) => r.eventId === eventId && r.userId === userId && r.status !== REGISTRATION_STATUS.CANCELLED
  );
}

export function getRegistrations() {
  if (isLocalMode()) return localGetRegistrations();
  return [];
}

export function getRegistration(eventId, userId) {
  if (isLocalMode()) return localGetRegistration(eventId, userId);
  return null;
}

export async function getUserRegistrations(userId) {
  if (isLocalMode()) {
    return localGetRegistrations()
      .filter((r) => r.userId === userId && r.status !== REGISTRATION_STATUS.CANCELLED)
      .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
  }
  const data = await api.get('/registrations/me');
  return data.registrations;
}

export async function getEventRegistrations(eventId, statusFilter = null) {
  if (isLocalMode()) {
    let regs = localGetRegistrations().filter((r) => r.eventId === eventId && r.status !== REGISTRATION_STATUS.CANCELLED);
    if (statusFilter) regs = regs.filter((r) => r.status === statusFilter);
    return regs.sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt));
  }
  const params = statusFilter ? { status: statusFilter } : {};
  const data = await api.get(`/registrations/event/${eventId}`, { params });
  return data.registrations;
}

function generateTicketId() {
  return `EVT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function generateTicketToken(eventId, userId) {
  return btoa(`${eventId}:${userId}:${Date.now()}`).replace(/=/g, '');
}

export async function registerForEvent(eventId, userId, customFieldResponses = {}) {
  if (isLocalMode()) {
    return withMutex(() => {
      const existing = localGetRegistration(eventId, userId);
      if (existing) return { ok: false, code: 'ALREADY_REGISTERED', registration: existing };

      const event = getCollection(KEYS.EVENTS).find((e) => e.id === eventId);
      if (!event || !event.isPublished) return { ok: false, code: 'EVENT_NOT_FOUND' };

      const now = Date.now();
      if (now < new Date(event.registrationOpensAt).getTime()) return { ok: false, code: 'REGISTRATION_NOT_OPEN' };
      if (now > new Date(event.registrationClosesAt).getTime()) return { ok: false, code: 'REGISTRATION_CLOSED' };

      const stats = { ...event.seatStats };
      let status = REGISTRATION_STATUS.CONFIRMED;
      let waitlistPosition = null;

      if (stats.available > 0) {
        stats.registered += 1;
        stats.available -= 1;
      } else if (event.waitlistEnabled) {
        status = REGISTRATION_STATUS.WAITLISTED;
        stats.waitlisted += 1;
        waitlistPosition = stats.waitlisted;
      } else {
        return { ok: false, code: 'EVENT_FULL' };
      }

      const registration = {
        id: regId(eventId, userId),
        userId,
        eventId,
        eventTitle: event.title,
        eventStartAt: event.startAt,
        status,
        waitlistPosition,
        ticketId: status === REGISTRATION_STATUS.CONFIRMED ? generateTicketId() : null,
        ticketToken: status === REGISTRATION_STATUS.CONFIRMED ? generateTicketToken(eventId, userId) : null,
        ticketIssuedAt: status === REGISTRATION_STATUS.CONFIRMED ? nowIso() : null,
        registeredAt: nowIso(),
        cancelledAt: null,
        source: 'web',
      };

      upsertRecord(KEYS.REGISTRATIONS, registration);
      upsertRecord(KEYS.EVENTS, { ...event, seatStats: stats, updatedAt: nowIso() });

      createNotification(userId, {
        type: status === REGISTRATION_STATUS.CONFIRMED ? 'registration_confirmed' : 'waitlisted',
        title: status === REGISTRATION_STATUS.CONFIRMED ? "You're registered!" : 'Waitlisted',
        body: status === REGISTRATION_STATUS.CONFIRMED ? `You're registered for ${event.title}!` : `Added to waitlist for ${event.title}`,
        eventId,
        actionUrl: '/student/tickets.html',
      });

      return { ok: true, registration, event: { ...event, seatStats: stats } };
    });
  }

  return api.post(`/events/${eventId}/register`, { customFieldResponses });
}

export async function cancelRegistration(eventId, userId, reason = '') {
  if (isLocalMode()) {
    return withMutex(() => {
      const registration = localGetRegistration(eventId, userId);
      if (!registration) return { ok: false, code: 'NOT_FOUND' };
      const event = getCollection(KEYS.EVENTS).find((e) => e.id === eventId);
      if (!event) return { ok: false, code: 'EVENT_NOT_FOUND' };

      const stats = { ...event.seatStats };
      upsertRecord(KEYS.REGISTRATIONS, { ...registration, status: REGISTRATION_STATUS.CANCELLED, cancelledAt: nowIso() });

      if (registration.status === REGISTRATION_STATUS.CONFIRMED) {
        stats.registered -= 1;
        stats.available += 1;
      } else if (registration.status === REGISTRATION_STATUS.WAITLISTED) {
        stats.waitlisted -= 1;
      }
      upsertRecord(KEYS.EVENTS, { ...event, seatStats: stats, updatedAt: nowIso() });
      return { ok: true };
    });
  }

  return api.delete(`/registrations/${eventId}_${userId}`, { reason });
}

export async function bulkCheckIn(eventId, ticketIds) {
  if (isLocalMode()) {
    const results = [];
    for (const ticketId of ticketIds) {
      const r = await checkInTicket(ticketId.trim(), eventId, 'bulk');
      results.push({ ticketId, ...r });
    }
    return { results, checkedIn: results.filter((r) => r.ok && !r.alreadyCheckedIn).length };
  }
  return api.post('/registrations/bulk-checkin', { eventId, ticketIds });
}

export async function checkInTicket(ticketIdOrToken, eventId, checkedInBy) {
  if (isLocalMode()) {
    const registration = localGetRegistrations().find(
      (r) =>
        r.eventId === eventId &&
        (r.ticketId === ticketIdOrToken || r.ticketToken === ticketIdOrToken) &&
        r.status !== REGISTRATION_STATUS.CANCELLED
    );
    if (!registration) return { ok: false, code: 'INVALID_TICKET' };
    if (registration.status === REGISTRATION_STATUS.ATTENDED) {
      return { ok: true, alreadyCheckedIn: true, registration };
    }
    if (registration.status !== REGISTRATION_STATUS.CONFIRMED) {
      return { ok: false, code: 'NOT_CONFIRMED', registration };
    }

    const event = getCollection(KEYS.EVENTS).find((e) => e.id === eventId);
    const updated = {
      ...registration,
      status: REGISTRATION_STATUS.ATTENDED,
      checkedInAt: nowIso(),
      checkedInBy,
      checkInMethod: 'qr_scan',
    };
    upsertRecord(KEYS.REGISTRATIONS, updated);
    if (event) {
      upsertRecord(KEYS.EVENTS, {
        ...event,
        seatStats: { ...event.seatStats, attended: (event.seatStats.attended || 0) + 1 },
        updatedAt: nowIso(),
      });
    }
    return { ok: true, registration: updated };
  }

  const regs = await getEventRegistrations(eventId);
  const match = regs.find((r) => r.ticketId === ticketIdOrToken || r.ticketToken === ticketIdOrToken);
  if (!match) return { ok: false, code: 'INVALID_TICKET' };

  return api.post(`/registrations/${match.id}/checkin`, { ticketIdOrToken, eventId });
}

export async function exportRegistrationsCsv(eventId) {
  if (isLocalMode()) {
    const regs = await getEventRegistrations(eventId);
    const users = getCollection(KEYS.USERS);
    const header = 'Name,Email,Status,Ticket ID,Registered At,Waitlist Position\n';
    const rows = regs.map((r) => {
      const user = users.find((u) => u.id === r.userId);
      return [user?.displayName || '', user?.email || '', r.status, r.ticketId || '', r.registeredAt, r.waitlistPosition || '']
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    return header + rows.join('\n');
  }

  return apiFetchCsv(eventId);
}

async function apiFetchCsv(eventId) {
  const { API_CONFIG } = await import('../config/api.config.js');
  const { getToken } = await import('../core/api.js');
  const res = await fetch(`${API_CONFIG.baseUrl}/registrations/event/${eventId}/export`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) throw new Error('Export failed');
  return res.text();
}
