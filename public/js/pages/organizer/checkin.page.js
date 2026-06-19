import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getEventById } from '../../services/event.service.js';
import { listMyEvents } from '../../services/organizer.service.js';
import { checkInTicket } from '../../services/registration.service.js';
import { getUserById } from '../../services/auth.service.js';
import { escapeHtml, getQueryParam } from '../../utils/dom.js';
import { showToast } from '../../components/toast.js';

initNavbar();

const eventSelect = document.getElementById('event-select');
const manualForm = document.getElementById('manual-checkin');
const resultEl = document.getElementById('checkin-result');
const qrMount = document.getElementById('qr-reader');
let scanner = null;
let currentEventId = getQueryParam('eventId');

requireRole(['organizer']).then(async (session) => {
  if (!session) return;

  const events = listMyEvents(session.user.uid).filter((e) => e.isPublished);
  eventSelect.innerHTML =
    '<option value="">Select event</option>' +
    events.map((e) => `<option value="${e.id}" ${e.id === currentEventId ? 'selected' : ''}>${escapeHtml(e.title)}</option>`).join('');

  eventSelect.addEventListener('change', () => {
    currentEventId = eventSelect.value;
    restartScanner();
  });

  manualForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentEventId) {
      showToast('Select an event first.', 'error');
      return;
    }
    const ticketId = manualForm.ticketId.value.trim();
    handleCheckIn(ticketId, session.user.uid);
  });

  if (currentEventId) startScanner();
  else if (events.length) {
    currentEventId = events[0].id;
    eventSelect.value = currentEventId;
    startScanner();
  }
});

function handleCheckIn(ticketId, organizerId) {
  if (!ticketId) return;
  const result = checkInTicket(ticketId, currentEventId, organizerId);
  if (!result.ok) {
    showToast(result.code === 'INVALID_TICKET' ? 'Invalid ticket.' : 'Check-in failed.', 'error');
    resultEl.innerHTML = '';
    return;
  }

  const user = getUserById(result.registration.userId);
  const msg = result.alreadyCheckedIn ? 'Already checked in.' : 'Check-in successful!';
  showToast(msg, result.alreadyCheckedIn ? 'info' : 'success');
  showToast('Email notification would be sent', 'info');

  resultEl.innerHTML = `
    <div class="card certificate no-print" id="cert-area">
      <h2 class="certificate__title">Certificate of Attendance</h2>
      <p>This certifies that</p>
      <p class="certificate__name">${escapeHtml(user?.displayName || 'Attendee')}</p>
      <p>attended <strong>${escapeHtml(getEventById(currentEventId)?.title || '')}</strong></p>
      <p class="form-hint">Ticket: ${escapeHtml(result.registration.ticketId)}</p>
      <div style="margin-top:var(--space-4)" class="no-print">
        <button type="button" class="btn btn--secondary" id="print-cert">Print Certificate</button>
        <button type="button" class="btn btn--primary" id="download-pdf">Download PDF</button>
      </div>
    </div>
  `;

  document.getElementById('print-cert')?.addEventListener('click', () => window.print());
  document.getElementById('download-pdf')?.addEventListener('click', downloadCertificate);
}

async function startScanner() {
  if (!currentEventId || !qrMount) return;
  qrMount.innerHTML = '';

  try {
    const { Html5Qrcode } = await import('https://unpkg.com/html5-qrcode@2.3.8/esm/html5-qrcode.js');
    scanner = new Html5Qrcode('qr-reader');
    await scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 250 } },
      (decoded) => {
        const session = requireRole(['organizer']);
        session.then((s) => s && handleCheckIn(decoded, s.user.uid));
      },
      () => {}
    );
  } catch {
    qrMount.innerHTML = '<p class="form-hint">Camera unavailable — use manual ticket entry below.</p>';
  }
}

function restartScanner() {
  if (scanner) {
    scanner.stop().catch(() => {}).finally(() => {
      scanner = null;
      startScanner();
    });
  } else {
    startScanner();
  }
}

async function downloadCertificate() {
  const el = document.getElementById('cert-area');
  if (!el) return;
  try {
    const { jsPDF } = await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.es.min.js');
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text('Certificate of Attendance', 105, 40, { align: 'center' });
    doc.setFontSize(14);
    doc.text(el.querySelector('.certificate__name')?.textContent || '', 105, 80, { align: 'center' });
    doc.save('eventora-certificate.pdf');
    showToast('PDF downloaded.', 'success');
  } catch {
    showToast('PDF export failed — use Print instead.', 'error');
  }
}
