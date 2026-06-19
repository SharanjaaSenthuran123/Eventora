import { subscribeAuth } from './auth.js';
import { getUserProfile } from './firestore.js';

const ROLE_ROUTES = {
  student: '/student/dashboard.html',
  organizer: '/organizer/dashboard.html',
  admin: '/admin/dashboard.html',
};

export function getDashboardForRole(role) {
  return ROLE_ROUTES[role] || ROLE_ROUTES.student;
}

export async function waitForAuth() {
  return new Promise((resolve) => {
    const unsub = subscribeAuth(async (user) => {
      unsub();
      if (!user) {
        resolve({ user: null, profile: null });
        return;
      }
      const profile = await getUserProfile(user.uid);
      resolve({ user: { uid: user.uid, id: user.uid, email: user.email, displayName: user.displayName }, profile });
    });
  });
}

export async function requireAuth(redirectTo = '/auth/login.html') {
  const { user, profile } = await waitForAuth();
  if (!user) {
    const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `${redirectTo}?returnUrl=${returnUrl}`;
    return null;
  }
  return { user, profile };
}

export async function requireRole(allowedRoles, redirectTo = '/') {
  const session = await requireAuth();
  if (!session) return null;

  const role = session.profile?.role || 'student';
  if (!allowedRoles.includes(role)) {
    window.location.href = getDashboardForRole(role);
    return null;
  }
  return { ...session, role };
}

export async function redirectIfAuthenticated() {
  const { user, profile } = await waitForAuth();
  if (user) {
    const role = profile?.role || 'student';
    window.location.href = getDashboardForRole(role);
    return true;
  }
  return false;
}

export async function requireStudent() {
  return requireRole(['student']);
}

export async function requireOrganizer() {
  return requireRole(['organizer', 'admin']);
}

export async function requireAdmin() {
  return requireRole(['admin']);
}
