import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getRegistrations } from '../services/registration.service.js';
import { getEventById } from '../services/event.service.js';
import { getUserById } from '../services/auth.service.js';
import { formatDateTime } from '../utils/format.js';

initNavbar();

const params = new URLSearchParams(window.location.search);
const regId = params.get('reg');

requireRole(['student']).then(async (session) => {
  if (!session || !regId) return;

  const reg = getRegistrations().find((r) => r.id === regId && r.userId === session.user.uid);
  if (!reg || reg.status !== 'attended') {
    document.getElementById('cert-content').innerHTML =
      '<p class="text-error">Certificate available only for attended events.</p>';
    return;
  }

  const event = getEventById(reg.eventId);
  const user = getUserById(session.user.uid);

  document.getElementById('cert-name').textContent = user?.displayName || '';
  document.getElementById('cert-event').textContent = event?.title || reg.eventTitle;
  document.getElementById('cert-date').textContent = formatDateTime(event?.startAt || reg.eventStartAt);

  document.getElementById('download-pdf')?.addEventListener('click', () => {
    if (typeof jspdf === 'undefined' && typeof window.jspdf === 'undefined') {
      window.print();
      return;
    }
    const { jsPDF } = window.jspdf || jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(28);
    doc.text('Certificate of Attendance', 105, 50, { align: 'center' });
    doc.setFontSize(16);
    doc.text(`Awarded to ${user?.displayName}`, 105, 80, { align: 'center' });
    doc.text(`For attending: ${event?.title}`, 105, 100, { align: 'center' });
    doc.text(formatDateTime(event?.startAt), 105, 115, { align: 'center' });
    doc.save(`eventora-certificate-${reg.ticketId}.pdf`);
  });
});
