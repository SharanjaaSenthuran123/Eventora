import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getAuditLogs } from '../services/admin.service.js';
import { formatDateTime } from '../utils/format.js';
import { formatAuditAction } from '../utils/audit-format.js';

initNavbar();

requireRole(['admin']).then(() => {
  const tbody = document.getElementById('audit-body');
  const logs = getAuditLogs(100);

  tbody.innerHTML = logs.length
    ? logs
        .map(
          (l) => `<tr>
        <td>${formatDateTime(l.createdAt)}</td>
        <td>${l.actorRole}</td>
        <td>${formatAuditAction(l)}</td>
        <td>${l.targetType}: ${l.targetId}</td>
        <td class="text-muted">${l.metadata?.summary ? '' : JSON.stringify(l.metadata || {})}</td>
      </tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="text-muted">No audit logs.</td></tr>';
});
