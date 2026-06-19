/**
 * Auth facade — JWT API auth (default) or localStorage fallback.
 */
import * as authService from '../services/auth.service.js';

function wrapUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    uid: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

export function subscribeAuth(callback) {
  return authService.subscribeAuth((user) => callback(wrapUser(user)));
}

export async function signUp(data) {
  const user = await authService.signUp(data);
  return wrapUser(user);
}

export async function signIn(email, password) {
  const user = await authService.signIn(email, password);
  return wrapUser(user);
}

export async function logOut() {
  authService.logOut();
}

export async function resetPassword(email) {
  return authService.resetPassword(email);
}

export function getCurrentUser() {
  return wrapUser(authService.getCurrentUser());
}
