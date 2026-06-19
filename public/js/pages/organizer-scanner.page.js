import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getPublishedEvents } from '../services/event.service.js';
import { checkInTicket } from '../services/registration.service.js';
import { showToast } from '../components/toast.js';

initNavbar();

requireRole(['organizer', 'admin']).then(async (session) => {
  if (!session) return;

  const eventSelect = document.getElementById('event-select');
  const manualInput = document.getElementById('manual-ticket');
  const checkInBtn = document.getElementById('checkin-btn');
  const resultEl = document.getElementById('scan-result');
  const readerEl = document.getElementById('qr-reader');

  const events = getPublishedEvents({
    organizerId: session.role === 'admin' ? undefined : session.user.uid,
  });
  if (session.role === 'admin') {
    const { getEvents } = await import('../services/event.service.js');
    getEvents()
      .filter((e) => e.isPublished)
      .forEach((e) => {
        const opt = document.createElement('option');
        opt.value = e.id;
        opt.textContent = e.title;
        eventSelect.appendChild(opt);
      });
  } else {
    events.forEach((e) => {
      const opt = document.createElement('option');
      opt.value = e.id;
      opt.textContent = e.title;
      eventSelect.appendChild(opt);
    });
  }

  function handleCheckIn(ticketValue) {
    const eventId = eventSelect.value;
    if (!eventId || !ticketValue) {
      showToast('Select an event and enter a ticket ID.', 'error');
      return;
    }
    const result = checkInTicket(ticketValue.trim(), eventId, session.user.uid);
    if (!result.ok) {
      resultEl.innerHTML = `<p class="text-error">Check-in failed: ${result.code}</p>`;
      showToast('Invalid ticket for this event.', 'error');
      return;
    }
    const msg = result.alreadyCheckedIn ? 'Already checked in.' : 'Check-in successful!';
    resultEl.innerHTML = `<p class="text-success">${msg}</p>`;
    showToast(
      result.alreadyCheckedIn ? 'This attendee was already checked in.' : 'Check-in recorded — attendee marked as present.',
      result.alreadyCheckedIn ? 'info' : 'success'
    );
  }

  checkInBtn?.addEventListener('click', () => handleCheckIn(manualInput.value));

  if (typeof Html5Qrcode !== 'undefined' && readerEl) {
    const scanner = new Html5Qrcode('qr-reader');
    document.getElementById('start-scanner')?.addEventListener('click', async () => {
      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: 250 },
          (decoded) => {
            handleCheckIn(decoded);
            scanner.pause();
          }
        );
      } catch {
        showToast('Camera access denied. Use manual entry.', 'error');
      }
    });
    document.getElementById('stop-scanner')?.addEventListener('click', () => {
      scanner.stop().catch(() => {});
    });
  }
});
