import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getUserRegistrations } from '../services/registration.service.js';
import { getEventById } from '../services/event.service.js';
import { formatDateTime } from '../utils/format.js';

initNavbar();

requireRole(['student']).then((session) => {
  if (!session) return;

  const regs = getUserRegistrations(session.user.uid);
  const tbody = document.getElementById('history-body');
  const empty = document.getElementById('history-empty');

  if (!regs.length) {
    tbody.innerHTML = '';
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  tbody.innerHTML = regs
    .map((r) => {
      const e = getEventById(r.eventId);
      return `<tr>
        <td>${e?.title || r.eventTitle}</td>
        <td>${formatDateTime(e?.startAt || r.eventStartAt)}</td>
        <td><span class="badge badge--${r.status === 'attended' ? 'success' : 'primary'}">${r.status}</span></td>
        <td>${r.ticketId || '—'}</td>
      </tr>`;
    })
    .join('');
});
