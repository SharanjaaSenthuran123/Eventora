import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getAdminKpis } from '../../services/admin.service.js';
import { getAuditLogs } from '../../services/admin.service.js';
import { escapeHtml, formatDateTime } from '../../utils/dom.js';

initNavbar();

requireRole(['admin']).then((session) => {
  if (!session) return;
  document.getElementById('portal-user-name').textContent =
    session.profile?.displayName || session.user.email;

  const kpis = getAdminKpis();
  document.getElementById('admin-kpis').innerHTML = `
    <div class="card kpi-card"><div class="kpi-card__value">${kpis.totalEvents}</div><div class="kpi-card__label">Events</div></div>
    <div class="card kpi-card"><div class="kpi-card__value">${kpis.totalRegistrations}</div><div class="kpi-card__label">Registrations</div></div>
    <div class="card kpi-card"><div class="kpi-card__value">${kpis.totalUsers}</div><div class="kpi-card__label">Users</div></div>
    <div class="card kpi-card"><div class="kpi-card__value">${kpis.departments}</div><div class="kpi-card__label">Departments</div></div>
    <div class="card kpi-card"><div class="kpi-card__value">${kpis.attended}</div><div class="kpi-card__label">Checked in</div></div>
  `;

  const logs = getAuditLogs(5);
  const logEl = document.getElementById('recent-audit');
  if (logs.length) {
    logEl.innerHTML = logs
      .map(
        (l) => `<li class="notification-item">
          <div class="notification-item__title">${escapeHtml(l.action)}</div>
          <div class="notification-item__body">${escapeHtml(l.targetType)} · ${escapeHtml(l.targetId)}</div>
          <div class="notification-item__time">${formatDateTime(l.createdAt)}</div>
        </li>`
      )
      .join('');
  } else {
    logEl.innerHTML = '<li class="form-hint">No audit entries yet.</li>';
  }
});
