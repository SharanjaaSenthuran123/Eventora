import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getEvents } from '../services/event.service.js';
import { adminToggleFeatured, adminDeleteEvent } from '../services/admin.service.js';
import { formatDateTime } from '../utils/format.js';
import { showToast } from '../components/toast.js';

initNavbar();

requireRole(['admin']).then((session) => {
  if (!session) return;

  const tbody = document.getElementById('events-body');

  function render() {
    const events = getEvents().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    tbody.innerHTML = events
      .map(
        (e) => `<tr>
        <td><a href="/events/detail.html?id=${e.id}">${e.title}</a></td>
        <td>${formatDateTime(e.startAt)}</td>
        <td>${e.seatStats.registered}/${e.capacity}</td>
        <td><span class="badge badge--${e.isPublished ? 'success' : 'warning'}">${e.isPublished ? 'Live' : 'Draft'}</span></td>
        <td>
          <button type="button" class="btn btn--ghost btn--sm" data-featured="${e.id}" aria-pressed="${e.isFeatured}">
            ${e.isFeatured ? '★ Featured' : '☆ Feature'}
          </button>
          <button type="button" class="btn btn--ghost btn--sm text-error" data-delete="${e.id}">Delete</button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-featured]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const event = getEvents().find((x) => x.id === btn.dataset.featured);
        adminToggleFeatured(session.user.uid, btn.dataset.featured, !event?.isFeatured);
        showToast('Featured status updated.', 'success');
        render();
      });
    });

    tbody.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('Delete this event?')) return;
        adminDeleteEvent(session.user.uid, btn.dataset.delete);
        showToast('Event deleted.', 'success');
        render();
      });
    });
  }

  render();
});
