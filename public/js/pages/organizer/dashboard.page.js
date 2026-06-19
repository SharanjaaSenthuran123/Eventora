import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { listMyEvents, getAttendeeSummary } from '../../services/organizer.service.js';
import { escapeHtml, formatDateTime, renderSkeletonCards } from '../../utils/dom.js';
import { getCategoryById } from '../../services/event.service.js';

initNavbar();

const grid = document.getElementById('events-grid');
const emptyEl = document.getElementById('events-empty');
const kpiEl = document.getElementById('organizer-kpis');

requireRole(['organizer']).then((session) => {
  if (!session) return;

  document.getElementById('portal-user-name').textContent =
    session.profile?.displayName || session.user.email;

  if (grid) grid.innerHTML = renderSkeletonCards(3);

  setTimeout(() => render(session.user.uid), 300);
});

function render(organizerId) {
  const events = listMyEvents(organizerId);
  const totalRegs = events.reduce((s, e) => s + (e.seatStats?.registered || 0), 0);

  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="card kpi-card"><div class="kpi-card__value">${events.length}</div><div class="kpi-card__label">My Events</div></div>
      <div class="card kpi-card"><div class="kpi-card__value">${events.filter((e) => e.isPublished).length}</div><div class="kpi-card__label">Published</div></div>
      <div class="card kpi-card"><div class="kpi-card__value">${totalRegs}</div><div class="kpi-card__label">Registrations</div></div>
    `;
  }

  if (!events.length) {
    if (grid) grid.innerHTML = '';
    emptyEl?.removeAttribute('hidden');
    return;
  }

  emptyEl?.setAttribute('hidden', '');
  if (!grid) return;

  grid.innerHTML = events
    .map((event) => {
      const summary = getAttendeeSummary(event.id);
      const cat = getCategoryById(event.categoryId);
      const cover = event.coverImageUrl
        ? `<img class="event-card__cover" src="${escapeHtml(event.coverImageUrl)}" alt="" loading="lazy">`
        : '';

      return `
        <article class="card event-card">
          ${cover}
          <div class="event-card__header">
            <span class="badge ${event.isPublished ? 'badge--success' : 'badge--warning'}">${event.isPublished ? 'Published' : 'Draft'}</span>
            <span class="badge badge--info">${escapeHtml(cat?.name || 'Event')}</span>
          </div>
          <h2 class="event-card__title">${escapeHtml(event.title)}</h2>
          <p class="event-card__desc">${escapeHtml(event.shortDescription || event.description.slice(0, 100))}</p>
          <p class="form-hint">${formatDateTime(event.startAt)}</p>
          <p class="form-hint">${summary.confirmed} confirmed · ${summary.waitlisted} waitlisted · ${summary.attended} checked in</p>
          <div class="event-card__footer" style="margin-top:var(--space-4)">
            <a href="/organizer/attendees.html?eventId=${event.id}" class="btn btn--secondary btn--sm">Attendees</a>
            <a href="/organizer/edit.html?id=${event.id}" class="btn btn--ghost btn--sm">Edit</a>
            <a href="/organizer/checkin.html?eventId=${event.id}" class="btn btn--primary btn--sm">Check-in</a>
          </div>
        </article>
      `;
    })
    .join('');
}
