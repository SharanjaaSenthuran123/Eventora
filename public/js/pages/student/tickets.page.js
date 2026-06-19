import { requireAuth } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getUserRegistrations } from '../../services/registration.service.js';
import { getEventById } from '../../services/event.service.js';
import { escapeHtml, formatDateTime } from '../../utils/dom.js';

initNavbar();

requireAuth().then(async (session) => {
  if (!session) return;

  const listEl = document.getElementById('tickets-list');
  const emptyEl = document.getElementById('tickets-empty');
  const regs = getUserRegistrations(session.user.uid).filter((r) => r.ticketId);

  if (!regs.length) {
    emptyEl?.removeAttribute('hidden');
    return;
  }
  emptyEl?.setAttribute('hidden', '');

  let QRCode;
  try {
    QRCode = (await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.esm.js')).default;
  } catch { /* fallback */ }

  listEl.innerHTML = await Promise.all(
    regs.map(async (r) => {
      const event = getEventById(r.eventId);
      let qrSvg = '';
      if (QRCode) {
        qrSvg = await QRCode.toString(r.ticketId, { type: 'svg', margin: 1, width: 160 });
      }
      return `<article class="card" style="margin-bottom:var(--space-6);text-align:center">
        <h3>${escapeHtml(event?.title || r.eventTitle)}</h3>
        <p class="form-hint">${formatDateTime(r.eventStartAt)}</p>
        <div aria-label="QR code for ticket">${qrSvg}</div>
        <p><code>${escapeHtml(r.ticketId)}</code></p>
        <span class="badge badge--${r.status === 'attended' ? 'success' : 'info'}">${r.status}</span>
      </article>`;
    })
  ).then((html) => html.join(''));
});
