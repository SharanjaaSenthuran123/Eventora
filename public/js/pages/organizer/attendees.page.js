import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getEventById } from '../../services/event.service.js';
import { getEventRegistrations, exportRegistrationsCsv } from '../../services/registration.service.js';
import { getUserById } from '../../services/auth.service.js';
import { escapeHtml, formatDateTime, downloadText, getQueryParam } from '../../utils/dom.js';
import { showToast } from '../../components/toast.js';

initNavbar();

const eventId = getQueryParam('eventId');
const tableBody = document.getElementById('attendees-tbody');
const filterSelect = document.getElementById('status-filter');
const exportBtn = document.getElementById('export-csv');
const emptyEl = document.getElementById('attendees-empty');

requireRole(['organizer']).then((session) => {
  if (!session || !eventId) {
    window.location.href = '/organizer/dashboard.html';
    return;
  }

  const event = getEventById(eventId);
  if (!event || event.organizerId !== session.user.uid) {
    showToast('Access denied.', 'error');
    window.location.href = '/organizer/dashboard.html';
    return;
  }

  document.getElementById('event-title').textContent = event.title;

  function render(statusFilter = '') {
    const regs = getEventRegistrations(eventId, statusFilter || null);
    if (!regs.length) {
      tableBody.innerHTML = '';
      emptyEl?.removeAttribute('hidden');
      return;
    }
    emptyEl?.setAttribute('hidden', '');
    tableBody.innerHTML = regs
      .map((r) => {
        const user = getUserById(r.userId);
        const badge =
          r.status === 'attended'
            ? 'badge--success'
            : r.status === 'waitlisted'
              ? 'badge--warning'
              : 'badge--info';
        return `<tr>
          <td>${escapeHtml(user?.displayName || '—')}</td>
          <td>${escapeHtml(user?.email || '—')}</td>
          <td><span class="badge ${badge}">${r.status}</span></td>
          <td><code>${escapeHtml(r.ticketId || '—')}</code></td>
          <td>${formatDateTime(r.registeredAt)}</td>
          <td>${r.waitlistPosition || '—'}</td>
        </tr>`;
      })
      .join('');
  }

  filterSelect?.addEventListener('change', () => render(filterSelect.value));
  exportBtn?.addEventListener('click', () => {
    const csv = exportRegistrationsCsv(eventId);
    downloadText(`${event.slug}-attendees.csv`, csv, 'text/csv');
    showToast('CSV downloaded.', 'success');
  });

  render();
});
