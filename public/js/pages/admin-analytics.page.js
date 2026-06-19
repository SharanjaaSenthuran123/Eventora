import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getRegistrationTrends, getDepartmentParticipation } from '../services/analytics.service.js';

initNavbar();

requireRole(['admin']).then(async () => {
  const [trends, deptData] = await Promise.all([
    getRegistrationTrends(14),
    getDepartmentParticipation(),
  ]);

  const trendCtx = document.getElementById('chart-trends');
  const deptCtx = document.getElementById('chart-departments');

  if (trendCtx && typeof Chart !== 'undefined') {
    new Chart(trendCtx, {
      type: 'line',
      data: {
        labels: trends.map((t) => t.date.slice(5)),
        datasets: [
          {
            label: 'Daily registrations',
            data: trends.map((t) => t.count),
            borderColor: '#6366f1',
            tension: 0.3,
            fill: false,
          },
        ],
      },
      options: { responsive: true, plugins: { legend: { display: true, position: 'bottom' } } },
    });
  }

  if (deptCtx && typeof Chart !== 'undefined') {
    new Chart(deptCtx, {
      type: 'bar',
      data: {
        labels: deptData.map((d) => d.code),
        datasets: [
          {
            label: 'Registrations by department',
            data: deptData.map((d) => d.count),
            backgroundColor: '#8b5cf6',
          },
        ],
      },
      options: { responsive: true, plugins: { legend: { display: true, position: 'bottom' } } },
    });
  }
});
