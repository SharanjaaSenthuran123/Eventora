import { requireRole } from '../core/guards.js';
import { initNavbar } from '../components/navbar.js';

const config = window.PORTAL_CONFIG || { role: 'student', title: 'Dashboard' };

initNavbar();

requireRole([config.role]).then((session) => {
  if (!session) return;

  const nameEl = document.getElementById('portal-user-name');
  const roleEl = document.getElementById('portal-role-badge');
  if (nameEl) nameEl.textContent = session.profile?.displayName || session.user.email;
  if (roleEl) {
    roleEl.textContent = session.role;
    roleEl.className = `badge badge--${session.role}`;
  }
});
