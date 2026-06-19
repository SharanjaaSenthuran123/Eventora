import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireAuth } from '../core/guards.js';
import {
  getNotifications,
  markAsRead,
  markAllRead,
} from '../services/notification.service.js';
import { formatRelativeTime } from '../utils/format.js';

initNavbar();

requireAuth().then((session) => {
  if (!session) return;

  const list = document.getElementById('notifications-list');
  const empty = document.getElementById('notifications-empty');

  function render() {
    const items = getNotifications(session.user.uid);
    if (!items.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.innerHTML = items
      .map(
        (n) => `
      <article class="card notification-item${n.read ? '' : ' notification-item--unread'}" data-id="${n.id}">
        <div class="notification-item__header">
          <strong>${n.title}</strong>
          <span class="text-muted">${formatRelativeTime(n.createdAt)}</span>
        </div>
        <p>${n.body}</p>
        ${n.actionUrl ? `<a href="${n.actionUrl}" class="btn btn--ghost btn--sm">View</a>` : ''}
        ${!n.read ? `<button type="button" class="btn btn--ghost btn--sm" data-mark-read="${n.id}">Mark read</button>` : ''}
      </article>`
      )
      .join('');

    list.querySelectorAll('[data-mark-read]').forEach((btn) => {
      btn.addEventListener('click', () => {
        markAsRead(btn.dataset.markRead, session.user.uid);
        render();
      });
    });
  }

  render();
  document.getElementById('mark-all-read')?.addEventListener('click', () => {
    markAllRead(session.user.uid);
    render();
  });
});
