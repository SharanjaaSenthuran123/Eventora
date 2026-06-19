import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { getDepartments, getPublishedEvents } from './event.service.js';
import { getRegistrations } from './registration.service.js';
import { getCollection, KEYS } from '../core/storage.js';

export async function getRegistrationTrends(days = 14) {
  if (isLocalMode()) {
    const regs = getRegistrations().filter((r) => r.status !== 'cancelled');
    const result = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = regs.filter((r) => r.registeredAt?.slice(0, 10) === key).length;
      result.push({ date: key, count });
    }
    return result;
  }
  const data = await api.get('/admin/analytics/trends', { params: { days } });
  return data.trends;
}

export async function getDepartmentParticipation() {
  if (isLocalMode()) {
    const departments = await getDepartments();
    const events = getCollection(KEYS.EVENTS);
    const regs = getRegistrations().filter((r) => r.status === 'confirmed' || r.status === 'attended');
    return departments.map((dept) => {
      const deptEventIds = new Set(events.filter((e) => e.departmentId === dept.id).map((e) => e.id));
      const count = regs.filter((r) => deptEventIds.has(r.eventId)).length;
      return { label: dept.name, code: dept.code, count };
    });
  }
  const data = await api.get('/admin/analytics/departments');
  return data.participation;
}

export async function getOrganizerStats(organizerId) {
  const events = await getPublishedEvents({ organizerId });
  const eventIds = events.map((e) => e.id);

  if (isLocalMode()) {
    const regs = getRegistrations().filter((r) => eventIds.includes(r.eventId) && r.status !== 'cancelled');
    return {
      eventCount: events.length,
      totalRegistrations: regs.filter((r) => r.status === 'confirmed' || r.status === 'attended').length,
      waitlisted: regs.filter((r) => r.status === 'waitlisted').length,
      events,
    };
  }

  let totalRegistrations = 0;
  let waitlisted = 0;
  for (const event of events) {
    const stats = event.seatStats || {};
    totalRegistrations += stats.registered || 0;
    waitlisted += stats.waitlisted || 0;
  }

  return { eventCount: events.length, totalRegistrations, waitlisted, events };
}

export async function getOrganizerRegistrationTrends(organizerId, days = 14) {
  if (isLocalMode()) {
    const events = await getPublishedEvents({ organizerId });
    const eventIds = new Set(events.map((e) => e.id));
    const regs = getRegistrations().filter((r) => eventIds.has(r.eventId) && r.status !== 'cancelled');
    const result = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = regs.filter((r) => r.registeredAt?.slice(0, 10) === key).length;
      result.push({ date: key, count });
    }
    return result;
  }
  const data = await api.get(`/admin/analytics/organizer/${organizerId}`, { params: { days } });
  return data.trends;
}
