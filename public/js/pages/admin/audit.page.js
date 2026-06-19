import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getAuditLogs } from '../../services/admin.service.js';
import { getUserById } from '../../services/auth.service.js';
import { escapeHtml, formatDateTime } from '../../utils/dom.js';

initNavbar();

const listEl = document.getElementById('audit-list');
const emptyEl = document.getElementById('audit-empty');

requireRole(['admin']).then((session) => {
  if (!session) return;

  const logs = getAuditLogs(100);
  if (!logs.length) {
    emptyEl?.removeAttribute('hidden');
    return;
  }
  emptyEl?.setAttribute('hidden', '');
  listEl.innerHTML = logs
    .map((l) => {
      const actor = getUserById(l.actorId);
      return `<article class="card notification-item">
        <div class="notification-item__title">${escapeHtml(l.action)}</div>
        <div class="notification-item__body">
          ${escapeHtml(actor?.displayName || l.actorId)} (${escapeHtml(l.actorRole)}) →
          ${escapeHtml(l.targetType)} <code>${escapeHtml(l.targetId)}</code>
        </div>
        <div class="notification-item__time">${formatDateTime(l.createdAt)}</div>
      </article>`;
    })
    .join('');
});
