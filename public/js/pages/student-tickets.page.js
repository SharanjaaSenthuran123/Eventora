import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getUserRegistrations } from '../services/registration.service.js';
import { getEventById } from '../services/event.service.js';
import { formatDateTime } from '../utils/format.js';
import { loadQrLibrary, renderQrCode } from '../components/qr-display.js';

initNavbar();

requireRole(['student']).then(async (session) => {
  if (!session) return;

  await loadQrLibrary().catch(() => {});

  const regs = (await getUserRegistrations(session.user.uid)).filter((r) => r.ticketId);
  const grid = document.getElementById('tickets-grid');
  const empty = document.getElementById('tickets-empty');

  if (!regs.length) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  const events = await Promise.all(regs.map((r) => getEventById(r.eventId)));

  grid.innerHTML = regs
    .map((r, i) => {
      const e = events[i];
      return `
      <article class="card ticket-card" data-ticket="${r.ticketId}">
        <h3>${e?.title || r.eventTitle}</h3>
        <p class="text-muted">${formatDateTime(e?.startAt || r.eventStartAt)}</p>
        <p class="ticket-card__id"><code>${r.ticketId}</code></p>
        <div class="ticket-card__qr" id="qr-${r.id}"></div>
        <span class="badge badge--${r.status === 'attended' ? 'success' : 'primary'}">${r.status}</span>
        ${r.status === 'attended' ? `<a href="/student/certificate.html?reg=${r.id}" class="btn btn--secondary btn--sm">Certificate</a>` : ''}
      </article>
    `;
    })
    .join('');

  for (const r of regs) {
    const el = document.getElementById(`qr-${r.id}`);
    if (el) await renderQrCode(el, r.ticketToken || r.ticketId);
  }
});
