import { isLocalMode } from '../config/api.config.js';

import { api, getCachedUser, setCachedUser, setToken } from '../core/api.js';

import {

  KEYS,

  createId,

  getCollection,

  getItem,

  nowIso,

  setItem,

  upsertRecord,

} from '../core/storage.js';



/** Demo-only password encoding — local mode fallback only. */

export function hashPassword(password) {

  let hash = 0;

  for (let i = 0; i < password.length; i++) {

    hash = (hash << 5) - hash + password.charCodeAt(i);

    hash |= 0;

  }

  return `demo_${Math.abs(hash)}`;

}



export function verifyPassword(password, hash) {

  return hashPassword(password) === hash;

}



const authListeners = new Set();



function notifyAuth() {

  const user = getCurrentUser();

  authListeners.forEach((cb) => cb(user));

}



export function subscribeAuth(callback) {

  callback(getCurrentUser());

  authListeners.add(callback);

  return () => authListeners.delete(callback);

}



// --- local mode helpers ---



function localGetUsers() {

  return getCollection(KEYS.USERS);

}



function localGetUserById(id) {

  return localGetUsers().find((u) => u.id === id) || null;

}



function localGetUserByEmail(email) {

  return localGetUsers().find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;

}



function localSetSession(userId) {

  if (userId) setItem(KEYS.SESSION, userId);

  else localStorage.removeItem(KEYS.SESSION);

}



// --- public API ---



export function getUsers() {

  if (isLocalMode()) return localGetUsers();

  return [];

}



export function getUserById(id) {

  if (isLocalMode()) return localGetUserById(id);

  const cached = getCachedUser();

  if (cached?.id === id) return cached;

  return null;

}



export function getUserByEmail(email) {

  if (isLocalMode()) return localGetUserByEmail(email);

  return null;

}



export function getSessionUserId() {

  if (isLocalMode()) return getItem(KEYS.SESSION, null);

  return getCachedUser()?.id || null;

}



export function getCurrentUser() {

  if (isLocalMode()) {

    const id = getSessionUserId();

    return id ? localGetUserById(id) : null;

  }

  return getCachedUser();

}



export async function signUp({ email, password, displayName, departmentId, role = 'student' }) {

  if (isLocalMode()) {

    if (localGetUserByEmail(email)) {

      const err = new Error('An account with this email already exists.');

      err.code = 'auth/email-already-in-use';

      throw err;

    }

    const user = {

      id: createId('usr'),

      email: email.trim().toLowerCase(),

      displayName: displayName.trim(),

      role,

      departmentId: departmentId || null,

      passwordHash: hashPassword(password),

      status: 'active',

      preferences: { theme: 'system', emailNotifications: true },

      stats: { eventsRegistered: 0, eventsAttended: 0 },

      createdAt: nowIso(),

      updatedAt: nowIso(),

    };

    upsertRecord(KEYS.USERS, user);

    localSetSession(user.id);

    notifyAuth();

    return user;

  }



  const data = await api.post('/auth/register', {

    email,

    password,

    displayName,

    departmentId,

    role,

  }, { auth: false });



  setToken(data.token);

  setCachedUser(data.user);

  notifyAuth();

  return data.user;

}



export async function signIn(email, password) {

  if (isLocalMode()) {

    const user = localGetUserByEmail(email);

    if (!user) {

      const err = new Error('No account found with this email.');

      err.code = 'auth/user-not-found';

      throw err;

    }

    if (user.status === 'disabled') {

      const err = new Error('This account has been disabled.');

      err.code = 'auth/user-disabled';

      throw err;

    }

    if (!verifyPassword(password, user.passwordHash)) {

      const err = new Error('Incorrect password.');

      err.code = 'auth/wrong-password';

      throw err;

    }

    localSetSession(user.id);

    notifyAuth();

    return user;

  }



  const data = await api.post('/auth/login', { email, password }, { auth: false });

  setToken(data.token);

  setCachedUser(data.user);

  notifyAuth();

  return data.user;

}



export function logOut() {

  if (isLocalMode()) {

    localSetSession(null);

  } else {

    setToken(null);

    setCachedUser(null);

  }

  notifyAuth();

}



export async function resetPassword(email) {

  if (isLocalMode()) {

    const user = localGetUserByEmail(email);

    if (!user) {

      const err = new Error('No account found with this email.');

      err.code = 'auth/user-not-found';

      throw err;

    }

    return { message: 'If an account exists, a reset link would be sent. (Demo: password reset is not implemented.)' };

  }

  return api.post('/auth/forgot-password', { email }, { auth: false });

}



export async function refreshCurrentUser() {

  if (isLocalMode()) return getCurrentUser();

  try {

    const data = await api.get('/auth/me');

    setCachedUser(data.user);

    notifyAuth();

    return data.user;

  } catch {

    logOut();

    return null;

  }

}



export async function updateUserProfile(userId, data) {

  if (isLocalMode()) {

    const user = localGetUserById(userId);

    if (!user) throw new Error('User not found');

    const updated = {

      ...user,

      ...(data.displayName !== undefined && { displayName: data.displayName }),

      ...(data.departmentId !== undefined && { departmentId: data.departmentId }),

      ...(data.preferences !== undefined && { preferences: { ...user.preferences, ...data.preferences } }),

      ...(data.studentId !== undefined && { studentId: data.studentId }),

      ...(data.phone !== undefined && { phone: data.phone }),

      updatedAt: nowIso(),

    };

    upsertRecord(KEYS.USERS, updated);

    notifyAuth();

    return updated;

  }



  const result = await api.patch('/auth/me', data);

  if (getCachedUser()?.id === userId) {

    setCachedUser(result.user);

    notifyAuth();

  }

  return result.user;

}



export async function setUserRole(actorId, targetUserId, newRole) {

  if (isLocalMode()) {

    const actor = localGetUserById(actorId);

    if (!actor || actor.role !== 'admin') throw new Error('Permission denied');

    const admins = localGetUsers().filter((u) => u.role === 'admin' && u.status === 'active');

    const target = localGetUserById(targetUserId);

    if (!target) throw new Error('User not found');

    if (target.role === 'admin' && newRole !== 'admin' && admins.length <= 1) {

      throw new Error('Cannot demote the last admin account.');

    }

    const updated = { ...target, role: newRole, updatedAt: nowIso() };

    upsertRecord(KEYS.USERS, updated);

    return updated;

  }



  const result = await api.patch(`/admin/users/${targetUserId}/role`, { role: newRole });

  return result.user;

}



export async function getUserProfile(uid) {

  if (isLocalMode()) {

    const user = localGetUserById(uid);

    if (!user) return null;

    const { passwordHash, ...profile } = user;

    return { ...profile, id: user.id };

  }



  if (getCachedUser()?.id === uid) {

    const { passwordHash, ...profile } = getCachedUser();

    return profile;

  }



  const data = await api.get(`/users/${uid}`);

  return data.user;

}



export async function updateUserProfileAsync(uid, data) {

  return updateUserProfile(uid, data);

}



export async function fetchAllUsers(query = '') {

  if (isLocalMode()) {

    const q = query.toLowerCase();

    return localGetUsers().filter(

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


