import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getEvents, getCategoryById } from '../../services/event.service.js';
import { adminToggleFeatured, adminDeleteEvent } from '../../services/admin.service.js';
import { escapeHtml, formatDateTime } from '../../utils/dom.js';
import { showToast } from '../../components/toast.js';

initNavbar();

const tbody = document.getElementById('events-tbody');
const emptyEl = document.getElementById('events-empty');

requireRole(['admin']).then((session) => {
  if (!session) return;

  function render() {
    const events = getEvents().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    if (!events.length) {
      tbody.innerHTML = '';
      emptyEl?.removeAttribute('hidden');
      return;
    }
    emptyEl?.setAttribute('hidden', '');
    tbody.innerHTML = events
      .map((e) => {
        const cat = getCategoryById(e.categoryId);
        return `<tr>
          <td>${escapeHtml(e.title)}</td>
          <td>${escapeHtml(cat?.name || '—')}</td>
          <td>${formatDateTime(e.startAt)}</td>
          <td><span class="badge ${e.isPublished ? 'badge--success' : 'badge--warning'}">${e.isPublished ? 'Published' : 'Draft'}</span></td>
          <td>
            <label class="toggle-row" style="padding:0;margin:0">
              <span class="sr-only">Featured</span>
              <span class="toggle"><input type="checkbox" data-featured="${e.id}" ${e.isFeatured ? 'checked' : ''} aria-label="Toggle featured for ${escapeHtml(e.title)}"><span class="toggle__slider"></span></span>
            </label>
          </td>
          <td>
            <button type="button" class="btn btn--ghost btn--sm" data-delete="${e.id}" aria-label="Delete ${escapeHtml(e.title)}">Delete</button>
          </td>
        </tr>`;
      })
      .join('');

    tbody.querySelectorAll('[data-featured]').forEach((cb) => {
      cb.addEventListener('change', () => {
        adminToggleFeatured(session.user.uid, cb.dataset.featured, cb.checked);
        showToast(cb.checked ? 'Event featured' : 'Feature removed', 'success');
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
