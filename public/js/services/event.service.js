import { isLocalMode } from '../config/api.config.js';

import { api } from '../core/api.js';

import {

  KEYS,

  createId,

  getCollection,

  getRecord,

  nowIso,

  setCollection,

  upsertRecord,

} from '../core/storage.js';

import { METADATA_CACHE_KEY, METADATA_CACHE_TTL_MS } from '../utils/constants.js';

import { slugify } from '../utils/format.js';



function seatStats(capacity, registered = 0, waitlisted = 0, attended = 0) {

  return {

    registered,

    waitlisted,

    attended,

    available: Math.max(0, capacity - registered),

  };

}



function cacheMetadata(key, value) {

  try {

    const existing = sessionStorage.getItem(METADATA_CACHE_KEY);

    let payload = { expires: Date.now() + METADATA_CACHE_TTL_MS };

    if (existing) {

      try {

        payload = { ...JSON.parse(existing), expires: Date.now() + METADATA_CACHE_TTL_MS };

      } catch { /* ignore */ }

    }

    payload[key] = value;

    sessionStorage.setItem(METADATA_CACHE_KEY, JSON.stringify(payload));

  } catch { /* ignore */ }

}



function getCachedMetadata(key) {

  try {

    const cached = sessionStorage.getItem(METADATA_CACHE_KEY);

    if (!cached) return null;

    const parsed = JSON.parse(cached);

    if (Date.now() >= parsed.expires) return null;

    return parsed[key] || null;

  } catch {

    return null;

  }

}



export async function getCategories() {

  const cached = getCachedMetadata('categories');

  if (cached) return cached;



  if (isLocalMode()) {

    const categories = getCollection(KEYS.CATEGORIES);

    cacheMetadata('categories', categories);

    return categories;

  }



  const categories = await api.get('/categories', { auth: false });

  cacheMetadata('categories', categories);

  return categories;

}



export async function getDepartments() {

  const cached = getCachedMetadata('departments');

  if (cached) return cached;



  if (isLocalMode()) {

    const departments = getCollection(KEYS.DEPARTMENTS);

    cacheMetadata('departments', departments);

    return departments;

  }



  const departments = await api.get('/departments', { auth: false });

  cacheMetadata('departments', departments);

  return departments;

}



export async function getCategoryById(id) {

  const categories = await getCategories();

  return categories.find((c) => c.id === id);

}



export async function getDepartmentById(id) {

  const departments = await getDepartments();

  return departments.find((d) => d.id === id);

}



export function getEvents() {

  if (isLocalMode()) return getCollection(KEYS.EVENTS);

  return [];

}



export async function getEventById(id) {

  if (isLocalMode()) return getRecord(KEYS.EVENTS, id);



  const data = await api.get(`/events/${id}`, { auth: false });

  return data.event;

}



export async function getPublishedEvents(filters = {}) {

  if (isLocalMode()) {

    let events = getCollection(KEYS.EVENTS).filter((e) => e.isPublished);

    if (filters.categoryId) events = events.filter((e) => e.categoryId === filters.categoryId);

    if (filters.departmentId) events = events.filter((e) => e.departmentId === filters.departmentId);

    if (filters.featured) events = events.filter((e) => e.isFeatured);

    if (filters.organizerId) events = events.filter((e) => e.organizerId === filters.organizerId);

    if (filters.search) {

      const q = filters.search.toLowerCase();

      events = events.filter(

        (e) =>

          e.title.toLowerCase().includes(q) ||

          e.description.toLowerCase().includes(q) ||

          (e.tags || []).some((t) => t.toLowerCase().includes(q))

      );

    }

    if (filters.status) events = events.filter((e) => e.status === filters.status);

    events.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

    return events;

  }



  const params = { limit: '200' };
  if (filters.organizerId) params.published = 'all';
  else params.published = 'true';

  if (filters.categoryId) params.categoryId = filters.categoryId;

  if (filters.departmentId) params.departmentId = filters.departmentId;

  if (filters.featured) params.featured = 'true';

  if (filters.organizerId) params.organizerId = filters.organizerId;

  if (filters.search) params.search = filters.search;

  if (filters.status) params.status = filters.status;
  if (filters.dateFrom) params.dateFrom = filters.dateFrom;
  if (filters.dateTo) params.dateTo = filters.dateTo;
  if (filters.hasCapacity) params.hasCapacity = 'true';
  if (filters.sortBy) params.sortBy = filters.sortBy;



  const data = await api.get('/events', { params, auth: false });

  return data.events;

}



export async function getFeaturedEvents(limit = 3) {

  if (isLocalMode()) {

    return (await getPublishedEvents({ featured: true })).slice(0, limit);

  }

  const data = await api.get('/events/featured', { auth: false });

  return data.events.slice(0, limit);

}



export function getSeatsLeft(event) {

  return event.seatStats?.available ?? Math.max(0, event.capacity - (event.seatStats?.registered || 0));

}



export async function createEvent(data, organizerId) {

  if (isLocalMode()) {

    const capacity = Number(data.capacity) || 50;

    const event = {

      id: createId('evt'),

      title: data.title.trim(),

      slug: slugify(data.title),

      description: data.description?.trim() || '',

      shortDescription: (data.shortDescription || data.description || '').slice(0, 160),

      categoryId: data.categoryId,

      departmentId: data.departmentId,

      organizerId,

      organizerIds: [organizerId],

      venue: { name: data.venueName || 'TBD', building: data.venueBuilding || '' },

      startAt: data.startAt,

      endAt: data.endAt || data.startAt,

      registrationOpensAt: data.registrationOpensAt || nowIso(),

      registrationClosesAt: data.registrationClosesAt || data.startAt,

      capacity,

      seatStats: seatStats(capacity),

      waitlistEnabled: data.waitlistEnabled !== false,

      isPublished: Boolean(data.isPublished),

      isFeatured: Boolean(data.isFeatured),

      status: data.status || 'upcoming',

      coverImageUrl: data.coverImageUrl || '',

      gallery: data.gallery || [],

      tags: data.tags || [],

      customFields: data.customFields || [],

      createdAt: nowIso(),

      updatedAt: nowIso(),

      publishedAt: data.isPublished ? nowIso() : null,

    };

    upsertRecord(KEYS.EVENTS, event);

    return event;

  }



  const result = await api.post('/events', {

    title: data.title,

    description: data.description,

    shortDescription: data.shortDescription,

    categoryId: data.categoryId,

    departmentId: data.departmentId,

    venueName: data.venueName,

    venueBuilding: data.venueBuilding,

    startAt: data.startAt,

    endAt: data.endAt,

    registrationOpensAt: data.registrationOpensAt,

    registrationClosesAt: data.registrationClosesAt,

    capacity: data.capacity,

    waitlistEnabled: data.waitlistEnabled,

    isPublished: data.isPublished,

    isFeatured: data.isFeatured,

    status: data.status,

    coverImageUrl: data.coverImageUrl,

    tags: data.tags,

    customFields: data.customFields,

  });

  return result.event;

}



export async function updateEvent(eventId, data, actorId, isAdmin = false) {

  if (isLocalMode()) {

    const event = getRecord(KEYS.EVENTS, eventId);

    if (!event) throw new Error('Event not found');

    if (!isAdmin && event.organizerId !== actorId) throw new Error('Permission denied');

    const capacity = data.capacity !== undefined ? Number(data.capacity) : event.capacity;

    if (capacity < event.seatStats.registered) {

      throw new Error('Capacity cannot be less than current registrations.');

    }

    const updated = {

      ...event,

      ...(data.title !== undefined && { title: data.title.trim(), slug: slugify(data.title) }),

      ...(data.description !== undefined && { description: data.description.trim() }),

      ...(data.shortDescription !== undefined && { shortDescription: data.shortDescription }),

      ...(data.categoryId !== undefined && { categoryId: data.categoryId }),

      ...(data.departmentId !== undefined && { departmentId: data.departmentId }),

      ...(data.venueName !== undefined && { venue: { ...event.venue, name: data.venueName } }),

      ...(data.venueBuilding !== undefined && { venue: { ...event.venue, building: data.venueBuilding } }),

      ...(data.startAt !== undefined && { startAt: data.startAt }),

      ...(data.endAt !== undefined && { endAt: data.endAt }),

      ...(data.registrationOpensAt !== undefined && { registrationOpensAt: data.registrationOpensAt }),

      ...(data.registrationClosesAt !== undefined && { registrationClosesAt: data.registrationClosesAt }),

      capacity,

      seatStats: { ...event.seatStats, available: Math.max(0, capacity - event.seatStats.registered) },

      ...(data.waitlistEnabled !== undefined && { waitlistEnabled: data.waitlistEnabled }),

      ...(data.isPublished !== undefined && { isPublished: data.isPublished, publishedAt: data.isPublished ? nowIso() : event.publishedAt }),

      ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),

      ...(data.status !== undefined && { status: data.status }),

      ...(data.coverImageUrl !== undefined && { coverImageUrl: data.coverImageUrl }),

      ...(data.tags !== undefined && { tags: data.tags }),

      ...(data.customFields !== undefined && { customFields: data.customFields }),

      updatedAt: nowIso(),

    };

    upsertRecord(KEYS.EVENTS, updated);

    return updated;

  }



  const result = await api.put(`/events/${eventId}`, {

    title: data.title,

    description: data.description,

    shortDescription: data.shortDescription,

    categoryId: data.categoryId,

    departmentId: data.departmentId,

    venueName: data.venueName,

    venueBuilding: data.venueBuilding,

    startAt: data.startAt,

    endAt: data.endAt,

    registrationOpensAt: data.registrationOpensAt,

    registrationClosesAt: data.registrationClosesAt,

    capacity: data.capacity,

    waitlistEnabled: data.waitlistEnabled,

    isPublished: data.isPublished,

    isFeatured: data.isFeatured,

    status: data.status,

    coverImageUrl: data.coverImageUrl,

    tags: data.tags,

    customFields: data.customFields,

  });

  return result.event;

}



export async function deleteEvent(eventId, actorId, isAdmin = false) {

  if (isLocalMode()) {

    const event = getRecord(KEYS.EVENTS, eventId);

    if (!event) throw new Error('Event not found');

    if (!isAdmin && event.organizerId !== actorId) throw new Error('Permission denied');

    setCollection(KEYS.EVENTS, getCollection(KEYS.EVENTS).filter((e) => e.id !== eventId));

    return;

  }

  await api.delete(`/events/${eventId}`);

}



export async function toggleFeatured(eventId, featured) {

  if (isLocalMode()) {

    return updateEvent(eventId, { isFeatured: featured }, null, true);

  }

  const result = await api.patch(`/events/${eventId}/featured`, { featured });

  return result.event;

}



export async function publishEvent(eventId, isPublished) {

  if (isLocalMode()) {

    return updateEvent(eventId, { isPublished }, null, false);

  }

  const result = await api.patch(`/events/${eventId}/publish`, { isPublished });

  return result.event;

}



export async function getRelatedEvents(eventId) {

  if (isLocalMode()) {

    const event = getRecord(KEYS.EVENTS, eventId);

    if (!event) return [];

    return getCollection(KEYS.EVENTS)

      .filter((e) => e.isPublished && e.id !== eventId && (e.categoryId === event.categoryId || e.departmentId === event.departmentId))

      .slice(0, 5);

  }

  const data = await api.get(`/events/${eventId}/related`, { auth: false });

  return data.events;

}



export async function duplicateEvent(eventId) {

  if (isLocalMode()) {

    const event = getRecord(KEYS.EVENTS, eventId);

    if (!event) throw new Error('Event not found');

    const copy = {

      ...event,

      id: createId('evt'),

      title: `${event.title} (Copy)`,

      slug: slugify(`${event.title} copy`),

      isPublished: false,

      status: 'draft',

      seatStats: seatStats(event.capacity),

      createdAt: nowIso(),

      updatedAt: nowIso(),

      publishedAt: null,

    };

    upsertRecord(KEYS.EVENTS, copy);

    return copy;

  }

  const data = await api.post(`/events/${eventId}/duplicate`);

  return data.event;

}



export async function getPlatformStats() {

  if (isLocalMode()) {

    const events = getCollection(KEYS.EVENTS);

    const registrations = getCollection(KEYS.REGISTRATIONS);

    const users = getCollection(KEYS.USERS);

    return {

      totalEvents: events.length,

      publishedEvents: events.filter((e) => e.isPublished).length,

      totalRegistrations: registrations.filter((r) => r.status === 'confirmed' || r.status === 'attended').length,

      totalUsers: users.filter((u) => u.status === 'active').length,

      departments: (await getDepartments()).length,

    };

  }

  return api.get('/admin/stats');

}


