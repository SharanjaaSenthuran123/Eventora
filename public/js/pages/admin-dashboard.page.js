import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getAdminKpis, getAuditLogs } from '../services/admin.service.js';
import { formatRelativeTime } from '../utils/format.js';
import { formatAuditAction } from '../utils/audit-format.js';

initNavbar();

requireRole(['admin']).then(async (session) => {
  if (!session) return;

  document.getElementById('portal-user-name').textContent =
    session.profile?.displayName || session.user.email;

  async function render() {
    const [kpis, logs] = await Promise.all([getAdminKpis(), getAuditLogs(5)]);
    document.getElementById('kpi-events').textContent = kpis.totalEvents;
    document.getElementById('kpi-registrations').textContent = kpis.totalRegistrations;
    document.getElementById('kpi-users').textContent = kpis.totalUsers;
    document.getElementById('kpi-departments').textContent = kpis.departments;

    document.getElementById('recent-audit').innerHTML = logs.length
      ? logs
          .map(
            (l) =>
              `<li class="list-item"><span>${formatAuditAction(l)}</span><span class="text-muted">${formatRelativeTime(l.createdAt)}</span></li>`
          )
          .join('')
      : '<li class="text-muted">No administrative actions recorded yet. Actions like role changes and featured event toggles will appear here.</li>';
  }

  await render();
});
