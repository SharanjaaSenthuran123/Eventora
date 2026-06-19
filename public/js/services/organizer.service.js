import { createEvent, getEvents, updateEvent } from './event.service.js';
import { getEventRegistrations, exportRegistrationsCsv } from './registration.service.js';
import { getOrganizerStats } from './analytics.service.js';

export { getOrganizerStats, exportRegistrationsCsv };

export function listMyEvents(organizerId) {
  return getEvents()
    .filter((e) => e.organizerId === organizerId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export function createOrganizerEvent(data, organizerId) {
  return createEvent(data, organizerId);
}

export function updateOrganizerEvent(eventId, data, organizerId) {
  return updateEvent(eventId, data, organizerId, false);
}

export function togglePublish(eventId, organizerId, published) {
  return updateEvent(eventId, { isPublished: published }, organizerId, false);
}

export function getAttendeeSummary(eventId) {
  const regs = getEventRegistrations(eventId);
  return {
    total: regs.length,
    confirmed: regs.filter((r) => r.status === 'confirmed').length,
    waitlisted: regs.filter((r) => r.status === 'waitlisted').length,
    attended: regs.filter((r) => r.status === 'attended').length,
  };
}
