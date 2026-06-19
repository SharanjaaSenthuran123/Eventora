/**
 * Lightweight navbar for events pages (no Firebase).
 */
import { bindThemeToggle } from '../../js/core/theme.js';

const LINKS = [
  { href: '/events/index.html', label: 'Events' },
  { href: '/events/admin.html', label: 'Create Event' },
  { href: '/', label: 'Home' },
];

function renderNavbar() {
  const currentPath = window.location.pathname;

  const links = LINKS.map((link) => {
    const active =
      currentPath === link.href ||
      (link.href !== '/' && currentPath.startsWith(link.href.replace('.html', '')));
    return `<a href="${link.href}" class="navbar__link${active ? ' navbar__link--active' : ''}">${link.label}</a>`;
  }).join('');

  return `
    <nav class="navbar" role="navigation" aria-label="Main">
      <div class="container navbar__inner">
        <a href="/events/index.html" class="navbar__brand">
          <span class="navbar__brand-icon">E</span>
          Eventora
        </a>
        <div class="navbar__nav">${links}</div>
        <div class="navbar__actions">
          <button type="button" class="theme-toggle" data-theme-toggle aria-label="Toggle theme">
            <span data-theme-icon>🌙</span>
          </button>
        </div>
      </div>
    </nav>
  `;
}

export function initEventsNavbar(mountId = 'navbar-root') {
  const mount = document.getElementById(mountId);
  if (!mount) return;

  mount.innerHTML = renderNavbar();
  bindThemeToggle();
}
