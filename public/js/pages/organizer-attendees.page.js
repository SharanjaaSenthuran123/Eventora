import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getEventById } from '../services/event.service.js';
import { getEventRegistrations, exportRegistrationsCsv } from '../services/registration.service.js';
import { formatDateTime } from '../utils/format.js';
import { showToast } from '../components/toast.js';

initNavbar();

const params = new URLSearchParams(window.location.search);
const eventId = params.get('eventId');

requireRole(['organizer', 'admin']).then(async (session) => {
  if (!session) return;
  if (!eventId) {
    window.location.href = '/organizer/events.html';
    return;
  }

  const event = await getEventById(eventId);
  if (!event) return;
  const isAdmin = session.role === 'admin';
  if (!isAdmin && event.organizerId !== session.user.uid) {
    window.location.href = '/organizer/dashboard.html';
    return;
  }

  document.getElementById('event-title').textContent = event.title;
  const statusFilter = document.getElementById('status-filter');
  const tbody = document.getElementById('attendees-body');

  async function render(filter = '') {
    let regs = await getEventRegistrations(eventId, filter || null);
    tbody.innerHTML = regs.length
      ? regs
          .map((r) => `<tr>
            <td>${r.userDisplayName || '—'}</td>
            <td>${r.userEmail || '—'}</td>
            <td><span class="badge">${r.status}</span></td>
            <td>${r.ticketId || '—'}</td>
            <td>${formatDateTime(r.registeredAt)}</td>
          </tr>`)
          .join('')
      : '<tr><td colspan="5" class="text-muted">No attendees match this filter.</td></tr>';
  }

  await render();
  statusFilter?.addEventListener('change', (e) => render(e.target.value));

  document.getElementById('export-csv')?.addEventListener('click', async () => {
    const csv = await exportRegistrationsCsv(eventId);
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${event.slug || 'event'}-attendees.csv`;
    a.click();
    showToast('CSV exported.', 'success');
  });
});
