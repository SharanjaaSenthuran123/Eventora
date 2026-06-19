import '../core/init.js';
import { subscribeAuth, logOut } from '../core/auth.js';
import { getUserProfile } from '../core/firestore.js';
import { getDashboardForRole } from '../core/guards.js';
import { bindThemeToggle } from '../core/theme.js';
import { getUnreadCount } from '../services/notification.service.js';

const NAV_LINKS = {
  public: [
    { href: '/', label: 'Home' },
    { href: '/events/index.html', label: 'Events', phase: 1 },
    { href: '/about.html', label: 'About', phase: 1 },
    { href: '/contact.html', label: 'Contact', phase: 1 },
  ],
  student: [
    { href: '/student/dashboard.html', label: 'Dashboard' },
    { href: '/student/tickets.html', label: 'Tickets', phase: 2 },
    { href: '/student/calendar.html', label: 'Calendar', phase: 5 },
    { href: '/student/favorites.html', label: 'Favorites', phase: 5 },
    { href: '/events/index.html', label: 'Browse', phase: 1 },
  ],
  organizer: [
    { href: '/organizer/dashboard.html', label: 'Dashboard' },
    { href: '/organizer/events.html', label: 'My Events', phase: 3 },
    { href: '/organizer/create.html', label: 'Create', phase: 3 },
    { href: '/organizer/scanner.html', label: 'Scanner', phase: 3 },
  ],
  admin: [
    { href: '/admin/dashboard.html', label: 'Dashboard' },
    { href: '/admin/users.html', label: 'Users', phase: 4 },
    { href: '/admin/events.html', label: 'Events', phase: 4 },
    { href: '/admin/analytics.html', label: 'Analytics', phase: 4 },
    { href: '/admin/audit.html', label: 'Audit', phase: 4 },
  ],
};

export const CURRENT_PHASE = 6;

function userId(user) {
  return user?.id || user?.uid;
}

function renderLinks(links, currentPath) {
  return links
    .filter((link) => !link.phase || link.phase <= CURRENT_PHASE)
    .map((link) => {
      const hrefPath = link.href.replace(/\/$/, '') || '/';
      const active =
        currentPath === hrefPath ||
        (link.href !== '/' && currentPath.includes(link.href.replace('.html', '')));
      return `<a href="${link.href}" class="navbar__link${active ? ' navbar__link--active' : ''}">${link.label}</a>`;
    })
    .join('');
}

function renderNavbar({ user, profile, unread = 0 }) {
  const currentPath = window.location.pathname;
  const role = profile?.role || 'student';
  const links = user ? NAV_LINKS[role] || NAV_LINKS.student : NAV_LINKS.public;

  const notifLink = user
    ? `<a href="/student/notifications.html" class="navbar__notif" aria-label="Notifications${unread ? `, ${unread} unread` : ''}">
        <span aria-hidden="true">🔔</span>
        ${unread > 0 ? `<span class="navbar__notif-badge">${unread > 9 ? '9+' : unread}</span>` : ''}
      </a>`
    : '';

  const authSection = user
    ? `
      <div class="navbar__user">
        <span class="badge badge--${role}">${role}</span>
        <span class="navbar__user-name">${profile?.displayName || user.email}</span>
      </div>
      <button type="button" class="btn btn--ghost btn--sm" data-logout aria-label="Sign out">Sign out</button>
    `
    : `
      <a href="/auth/login.html" class="btn btn--ghost btn--sm">Sign in</a>
      <a href="/auth/register.html" class="btn btn--primary btn--sm">Get started</a>
    `;

  return `
    <nav class="navbar" role="navigation" aria-label="Main navigation">
      <div class="container navbar__inner">
        <a href="/" class="navbar__brand" aria-label="Eventora home">
          <span class="navbar__brand-icon" aria-hidden="true">E</span>
          Eventora
        </a>
        <div class="navbar__nav">${renderLinks(links, currentPath)}</div>
        <div class="navbar__actions">
          ${notifLink}
          <button type="button" class="theme-toggle" data-theme-toggle aria-label="Toggle dark mode">
            <span data-theme-icon aria-hidden="true">🌙</span>
          </button>
          ${authSection}
        </div>
      </div>
    </nav>
  `;
}

export function initNavbar(mountId = 'navbar-root') {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  const update = async (user) => {
    const uid = userId(user);
    const profile = uid ? await getUserProfile(uid) : null;
    const unread = uid ? getUnreadCount(uid) : 0;
    mount.innerHTML = renderNavbar({ user, profile, unread });
    bindThemeToggle();

    mount.querySelector('[data-logout]')?.addEventListener('click', async () => {
      await logOut();
      window.location.href = '/';
    });
  };

  subscribeAuth(update);

  window.addEventListener('eventora:storage', () => {
    import('../core/auth.js').then(({ getCurrentUser }) => {
      update(getCurrentUser());
    });
  });
}

export { getDashboardForRole };
