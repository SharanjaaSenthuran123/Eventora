import { requireAuth } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getNotifications, markAsRead, markAllRead } from '../../services/notification.service.js';
import { escapeHtml, formatDateTime } from '../../utils/dom.js';

initNavbar();

requireAuth().then((session) => {
  if (!session) return;

  const listEl = document.getElementById('notifications-list');
  const emptyEl = document.getElementById('notifications-empty');

  function render() {
    const items = getNotifications(session.user.uid);
    if (!items.length) {
      listEl.innerHTML = '';
      emptyEl?.removeAttribute('hidden');
      return;
    }
    emptyEl?.setAttribute('hidden', '');
    listEl.innerHTML = items
      .map(
        (n) => `<article class="notification-item ${n.read ? '' : 'notification-item--unread'}" data-id="${n.id}">
          <div class="notification-item__title">${escapeHtml(n.title)}</div>
          <div class="notification-item__body">${escapeHtml(n.body)}</div>
          <div class="notification-item__time">${formatDateTime(n.createdAt)}</div>
          ${n.actionUrl ? `<a href="${n.actionUrl}" class="btn btn--ghost btn--sm" style="margin-top:var(--space-2)">View</a>` : ''}
        </article>`
      )
      .join('');

    listEl.querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        markAsRead(el.dataset.id, session.user.uid);
        el.classList.remove('notification-item--unread');
      });
    });
  }

  document.getElementById('mark-all-read')?.addEventListener('click', () => {
    markAllRead(session.user.uid);
    render();
  });

  render();
});
