import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getDepartmentParticipation, getRegistrationTrends } from '../../services/analytics.service.js';

initNavbar();

requireRole(['admin']).then(async (session) => {
  if (!session) return;

  const { Chart, registerables } = await import('https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.esm.js');
  Chart.register(...registerables);

  const deptData = getDepartmentParticipation();
  const trendData = getRegistrationTrends(14);

  new Chart(document.getElementById('dept-chart'), {
    type: 'bar',
    data: {
      labels: deptData.map((d) => d.code),
      datasets: [{
        label: 'Registrations',
        data: deptData.map((d) => d.count),
        backgroundColor: 'rgba(99, 102, 241, 0.7)',
      }],
    },
    options: { responsive: true, maintainAspectRatio: false },
  });

  new Chart(document.getElementById('trend-chart'), {
    type: 'line',
    data: {
      labels: trendData.map((d) => d.date.slice(5)),
      datasets: [{
        label: 'Daily registrations',
        data: trendData.map((d) => d.count),
        borderColor: 'rgb(6, 182, 212)',
        tension: 0.3,
      }],
    },
    options: { responsive: true, maintainAspectRatio: false },
  });
});
