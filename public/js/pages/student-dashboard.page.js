import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getUserRegistrations } from '../services/registration.service.js';
import { getEventById } from '../services/event.service.js';
import { formatDateTime } from '../utils/format.js';

initNavbar();

requireRole(['student']).then(async (session) => {
  if (!session) return;

  const nameEl = document.getElementById('portal-user-name');
  if (nameEl) nameEl.textContent = session.profile?.displayName || session.user.email;

  const regs = await getUserRegistrations(session.user.uid);
  const eventCache = new Map();

  async function eventFor(reg) {
    if (eventCache.has(reg.eventId)) return eventCache.get(reg.eventId);
    const e = await getEventById(reg.eventId);
    eventCache.set(reg.eventId, e);
    return e;
  }

  const enriched = await Promise.all(regs.map(async (r) => ({ reg: r, event: await eventFor(r) })));

  const upcoming = enriched.filter(({ reg, event }) =>
    event && new Date(event.startAt) > Date.now() && reg.status !== 'cancelled'
  );

  document.getElementById('stat-upcoming').textContent = upcoming.length;
  document.getElementById('stat-tickets').textContent = regs.filter((r) => r.ticketId).length;
  document.getElementById('stat-attended').textContent = regs.filter((r) => r.status === 'attended').length;

  const list = document.getElementById('upcoming-list');
  if (list) {
    list.innerHTML = upcoming.length
      ? upcoming
          .slice(0, 5)
          .map(({ reg, event }) =>
            `<li class="list-item"><a href="/events/detail.html?id=${reg.eventId}">${event?.title || reg.eventTitle}</a><span class="text-muted">${formatDateTime(event?.startAt || reg.eventStartAt)}</span></li>`
          )
          .join('')
      : '<li class="text-muted">No upcoming events on your calendar. <a href="/events/index.html">Browse the event catalog</a> to find workshops, career fairs, and more.</li>';
  }
});
