import { isLocalMode } from '../config/api.config.js';
import { api } from '../core/api.js';
import { KEYS, createId, getCollection, getItem, nowIso, setItem, upsertRecord } from '../core/storage.js';
import { getUserById, getUsers, setUserRole } from './auth.service.js';
import { deleteEvent, getEvents, toggleFeatured } from './event.service.js';
import { getRegistrations } from './registration.service.js';

export function writeAuditLog(actorId, action, targetType, targetId, metadata = {}) {
  if (!isLocalMode()) return null;
  const actor = getUserById(actorId);
  const log = {
    id: createId('log'),
    actorId,
    actorRole: actor?.role || 'unknown',
    action,
    targetType,
    targetId,
    metadata,
    createdAt: nowIso(),
  };
  upsertRecord(KEYS.AUDIT_LOGS, log);
  return log;
}

export async function getAuditLogs(limit = 50) {
  if (isLocalMode()) {
    return getCollection(KEYS.AUDIT_LOGS)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  }
  const data = await api.get('/admin/audit', { params: { limit } });
  return data.logs;
}

export async function assignRole(adminId, targetUserId, newRole) {
  if (isLocalMode()) {
    const target = getUserById(targetUserId);
    const fromRole = target?.role;
    const updated = await setUserRole(adminId, targetUserId, newRole);
    writeAuditLog(adminId, 'USER_ROLE_CHANGED', 'user', targetUserId, { from: fromRole, to: newRole });
    return updated;
  }
  const result = await api.patch(`/admin/users/${targetUserId}/role`, { role: newRole });
  return result.user;
}

export async function adminToggleFeatured(adminId, eventId, featured) {
  const event = await toggleFeatured(eventId, featured);
  if (isLocalMode()) writeAuditLog(adminId, 'EVENT_FEATURED_TOGGLED', 'event', eventId, { featured });
  return event;
}

export async function adminDeleteEvent(adminId, eventId) {
  await deleteEvent(eventId, adminId, true);
  if (isLocalMode()) writeAuditLog(adminId, 'EVENT_DELETED', 'event', eventId);
}

export async function getAdminKpis() {
  if (isLocalMode()) {
    const events = getEvents();
    const users = getUsers();
    const regs = getRegistrations();
    const confirmed = regs.filter((r) => r.status === 'confirmed' || r.status === 'attended');
    return {
      totalEvents: events.length,
      publishedEvents: events.filter((e) => e.isPublished).length,
      totalRegistrations: confirmed.length,
      totalUsers: users.length,
      students: users.filter((u) => u.role === 'student').length,
      organizers: users.filter((u) => u.role === 'organizer').length,
      admins: users.filter((u) => u.role === 'admin').length,
      departments: getCollection(KEYS.DEPARTMENTS).length,
      waitlisted: regs.filter((r) => r.status === 'waitlisted').length,
      attended: regs.filter((r) => r.status === 'attended').length,
    };
  }
  return api.get('/admin/stats');
}

export function getSettings() {
  return getItem(KEYS.SETTINGS, {
    platformName: 'Eventora',
    registrationDomain: '@university.edu',
    allowPublicRegistration: true,
    features: { waitlist: true, certificates: true, pwa: true },
  });
}

export async function updateSettings(adminId, data) {
  const current = getSettings();
  const updated = { ...current, ...data, updatedAt: nowIso() };
  setItem(KEYS.SETTINGS, updated);
  if (isLocalMode()) writeAuditLog(adminId, 'SETTINGS_UPDATED', 'settings', 'platform', data);
  return updated;
}

export async function searchUsers(query) {
  if (isLocalMode()) {
    const q = (query || '').toLowerCase();
    return getUsers().filter(
      (u) =>
        !q ||
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.role.includes(q)
    );
  }
  const data = await api.get('/admin/users', { params: { q: query } });
  return data.users;
}

export async function setUserStatus(adminId, userId, status) {
  if (isLocalMode()) {
    const { getUserById } = await import('./auth.service.js');
    const target = getUserById(userId);
    if (!target) throw new Error('User not found');
    upsertRecord(KEYS.USERS, { ...target, status, updatedAt: nowIso() });
    writeAuditLog(adminId, 'USER_STATUS_CHANGED', 'user', userId, { from: target.status, to: status });
    return { ...target, status };
  }
  const result = await api.patch(`/admin/users/${userId}/status`, { status });
  return result.user;
}

export async function exportUsersCsv() {
  if (isLocalMode()) {
    const users = getUsers();
    const header = 'Name,Email,Role,Department,Status,Student ID,Created At\n';
    const rows = users.map((u) =>
      [u.displayName, u.email, u.role, u.departmentId || '', u.status, u.studentId || '', u.createdAt]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
    );
    return header + rows.join('\n');
  }
  const { API_CONFIG } = await import('../config/api.config.js');
  const { getToken } = await import('../core/api.js');
  const res = await fetch(`${API_CONFIG.baseUrl}/admin/users/export`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) throw new Error('Export failed');
  return res.text();
}

export async function getDepartmentLeaderboard() {
  if (isLocalMode()) {
    const { getDepartmentParticipation } = await import('./analytics.service.js');
    const data = await getDepartmentParticipation();
    return data.sort((a, b) => b.count - a.count);
  }
  const data = await api.get('/admin/leaderboard/departments');
  return data.participation;
}

export async function updateSettingsApi(adminId, data) {
  if (isLocalMode()) return updateSettings(adminId, data);
  const result = await api.patch('/settings', data);
  return result.settings;
}
