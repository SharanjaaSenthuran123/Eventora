import { requireAuth } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getUserRegistrations } from '../../services/registration.service.js';
import { getEventById } from '../../services/event.service.js';
import { getFavoriteEventIds } from '../../services/favorites.service.js';
import { escapeHtml, formatDateTime } from '../../utils/dom.js';

initNavbar();

requireAuth().then((session) => {
  if (!session) return;
  document.getElementById('portal-user-name').textContent =
    session.profile?.displayName || session.user.email;

  const regs = getUserRegistrations(session.user.uid);
  const favIds = new Set(getFavoriteEventIds(session.user.uid));

  document.getElementById('student-kpis').innerHTML = `
    <div class="card kpi-card"><div class="kpi-card__value">${regs.length}</div><div class="kpi-card__label">Registrations</div></div>
    <div class="card kpi-card"><div class="kpi-card__value">${regs.filter((r) => r.status === 'attended').length}</div><div class="kpi-card__label">Attended</div></div>
    <div class="card kpi-card"><div class="kpi-card__value">${favIds.size}</div><div class="kpi-card__label">Favorites</div></div>
  `;

  const listEl = document.getElementById('upcoming-list');
  const upcoming = regs.filter((r) => r.status === 'confirmed' || r.status === 'waitlisted');
  if (!upcoming.length) {
    listEl.innerHTML = '<p class="form-hint">No upcoming registrations. <a href="/events/index.html">Browse events</a></p>';
    return;
  }
  listEl.innerHTML = upcoming
    .map((r) => {
      const event = getEventById(r.eventId);
      return `<article class="card" style="margin-bottom:var(--space-4)">
        <h3>${escapeHtml(event?.title || r.eventTitle)}</h3>
        <p class="form-hint">${formatDateTime(r.eventStartAt)} · <span class="badge badge--info">${r.status}</span></p>
        <a href="/events/event.html?id=${r.eventId}" class="btn btn--secondary btn--sm">View event</a>
      </article>`;
    })
    .join('');
});
