import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireAuth } from '../core/guards.js';
import {
  getEventById,
  getCategoryById,
  getDepartmentById,
  getSeatsLeft,
} from '../services/event.service.js';
import {
  getRegistration,
  registerForEvent,
  cancelRegistration,
} from '../services/registration.service.js';
import { renderCountdown } from '../components/countdown.js';
import { renderSeatBadge } from '../components/seat-badge.js';
import { formatDateTime, escapeHtml } from '../utils/format.js';
import { showToast } from '../components/toast.js';
import { getCurrentUser } from '../core/auth.js';
import { getUserById } from '../services/auth.service.js';
import { isFavorite, toggleFavorite } from '../services/favorites.service.js';

initNavbar();

const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');

const loadingEl = document.getElementById('event-loading');
const notFoundEl = document.getElementById('event-not-found');
const detailEl = document.getElementById('event-detail');
const registerBtn = document.getElementById('register-btn');
const cancelBtn = document.getElementById('cancel-btn');
const favBtn = document.getElementById('fav-btn');
const successEl = document.getElementById('registration-success');
const seatBadgeEl = document.getElementById('seat-badge-mount');

let currentEvent;
let stopCountdown = () => {};

function showNotFound() {
  loadingEl.hidden = true;
  detailEl.hidden = true;
  notFoundEl.hidden = false;
}

function updateButtons(event, registration, user) {
  if (!registerBtn) return;
  const seatsLeft = getSeatsLeft(event);
  const isOpen =
    Date.now() >= new Date(event.registrationOpensAt).getTime() &&
    Date.now() <= new Date(event.registrationClosesAt).getTime();

  if (!user) {
    registerBtn.textContent = 'Sign in to register';
    registerBtn.disabled = false;
    registerBtn.onclick = () => {
      window.location.href = `/auth/login.html?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    };
    if (cancelBtn) cancelBtn.hidden = true;
    return;
  }

  if (user.role !== 'student') {
    registerBtn.hidden = true;
    if (cancelBtn) cancelBtn.hidden = true;
    return;
  }

  registerBtn.hidden = false;
  registerBtn.onclick = null;

  if (registration) {
    registerBtn.hidden = true;
    if (cancelBtn) {
      cancelBtn.hidden = registration.status === 'attended';
      cancelBtn.textContent =
        registration.status === 'waitlisted' ? 'Leave waitlist' : 'Cancel registration';
    }
    return;
  }

  if (cancelBtn) cancelBtn.hidden = true;
  registerBtn.disabled = !isOpen || (seatsLeft === 0 && !event.waitlistEnabled);
  if (!isOpen) registerBtn.textContent = 'Registration closed';
  else if (seatsLeft === 0 && event.waitlistEnabled) registerBtn.textContent = 'Join waitlist';
  else if (seatsLeft === 0) registerBtn.textContent = 'Event full';
  else registerBtn.textContent = 'Register now';
}

function renderRegistrationState(registration) {
  if (!registration || !successEl) return;
  successEl.hidden = false;
  const statusLabel =
    registration.status === 'waitlisted'
      ? `Waitlisted — position #${registration.waitlistPosition}`
      : registration.status === 'confirmed'
        ? `Confirmed — Ticket: ${registration.ticketId}`
        : registration.status;
  successEl.innerHTML = `
    <p class="registration-success__title">${registration.status === 'waitlisted' ? 'On waitlist' : 'Registration confirmed'}</p>
    <p>${escapeHtml(statusLabel)}</p>
    ${registration.ticketId ? `<a href="/student/tickets.html" class="btn btn--secondary btn--sm">View ticket</a>` : ''}
  `;
}

function renderExtraSections(event) {
  const extraEl = document.getElementById('event-extra');
  if (!extraEl) return;

  const sections = [];

  if (event.agenda?.length) {
    sections.push(`
      <section class="event-detail__section">
        <h2 class="event-detail__section-title">Schedule</h2>
        <ol class="event-detail__agenda">
          ${event.agenda.map((item) => `
            <li class="event-detail__agenda-item">
              <strong>${escapeHtml(item.time)}</strong> — ${escapeHtml(item.title)}
              ${item.description ? `<p class="form-hint">${escapeHtml(item.description)}</p>` : ''}
            </li>`).join('')}
        </ol>
      </section>`);
  }

  if (event.speakers?.length) {
    sections.push(`
      <section class="event-detail__section">
        <h2 class="event-detail__section-title">Speakers &amp; guests</h2>
        <ul class="event-detail__speakers">
          ${event.speakers.map((s) => `
            <li class="event-detail__speaker">
              <strong>${escapeHtml(s.name)}</strong>
              <span class="form-hint">${escapeHtml(s.title)}</span>
              ${s.bio ? `<p>${escapeHtml(s.bio)}</p>` : ''}
            </li>`).join('')}
        </ul>
      </section>`);
  }

  if (event.requirements?.length) {
    sections.push(`
      <section class="event-detail__section">
        <h2 class="event-detail__section-title">Requirements</h2>
        <ul>${event.requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      </section>`);
  }

  if (event.whatToBring?.length) {
    sections.push(`
      <section class="event-detail__section">
        <h2 class="event-detail__section-title">What to bring</h2>
        <ul>${event.whatToBring.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      </section>`);
  }

  const org = event.organizerInfo;
  if (org) {
    sections.push(`
      <section class="event-detail__section">
        <h2 class="event-detail__section-title">Organizer</h2>
        <p><strong>${escapeHtml(org.name)}</strong></p>
        ${org.email ? `<p class="form-hint">Email: <a href="mailto:${escapeHtml(org.email)}">${escapeHtml(org.email)}</a></p>` : ''}
        ${org.phone ? `<p class="form-hint">Phone: ${escapeHtml(org.phone)}</p>` : ''}
        ${org.office ? `<p class="form-hint">Office: ${escapeHtml(org.office)}</p>` : ''}
      </section>`);
  } else if (event.organizerId) {
    const user = getUserById(event.organizerId);
    if (user) {
      sections.push(`
        <section class="event-detail__section">
          <h2 class="event-detail__section-title">Organizer</h2>
          <p><strong>${escapeHtml(user.displayName)}</strong></p>
          <p class="form-hint">${escapeHtml(user.email)}</p>
        </section>`);
    }
  }

  extraEl.innerHTML = sections.join('');
}

async function renderEvent(event) {
  const [cat, dept] = await Promise.all([
    getCategoryById(event.categoryId),
    getDepartmentById(event.departmentId),
  ]);
  const user = getCurrentUser();
  let registration = user ? getRegistration(event.id, user.uid) : null;
  if (user && !registration) {
    const { getUserRegistrations } = await import('../services/registration.service.js');
    const regs = await getUserRegistrations(user.uid);
    registration = regs.find((r) => r.eventId === event.id && r.status !== 'cancelled') || null;
  }

  document.getElementById('event-title').textContent = event.title;
  document.getElementById('event-description').textContent = event.description;
  document.getElementById('event-datetime').textContent = formatDateTime(event.startAt);
  document.getElementById('event-venue').textContent = `${event.venue?.name || 'TBD'}${event.venue?.building ? `, ${event.venue.building}` : ''}`;
  const roomEl = document.getElementById('event-room');
  if (roomEl) roomEl.textContent = event.venue?.room || '—';
  document.getElementById('event-category').textContent = cat?.name || '—';
  document.getElementById('event-department').textContent = dept?.name || '—';
  document.getElementById('event-capacity').textContent = String(event.capacity);

  if (seatBadgeEl) seatBadgeEl.innerHTML = renderSeatBadge(event);

  const cover = document.getElementById('event-cover');
  if (cover && event.coverImageUrl) {
    cover.src = event.coverImageUrl;
    cover.alt = event.title;
    cover.hidden = false;
  }

  renderExtraSections(event);

  stopCountdown();
  stopCountdown = renderCountdown(event.startAt, 'countdown');

  if (favBtn && user) {
    favBtn.hidden = false;
    const fav = await isFavorite(user.uid, event.id);
    favBtn.textContent = fav ? '♥ Favorited' : '♡ Add to favorites';
    favBtn.classList.toggle('btn--primary', fav);
  }

  updateButtons(event, registration, user);
  if (registration) renderRegistrationState(registration);
  else if (successEl) successEl.hidden = true;
}

async function load() {
  if (!eventId) {
    showNotFound();
    return;
  }
  const event = await getEventById(eventId);
  if (!event || !event.isPublished) {
    showNotFound();
    return;
  }
  loadingEl.hidden = true;
  notFoundEl.hidden = true;
  detailEl.hidden = false;
  currentEvent = event;
  await renderEvent(event);
}

registerBtn?.addEventListener('click', async () => {
  const session = await requireAuth();
  if (!session || !currentEvent) return;
  if (session.role !== 'student') {
    showToast('Only students can register for events.', 'info');
    return;
  }

  registerBtn.disabled = true;
  const result = await registerForEvent(currentEvent.id, session.user.uid);
  if (!result.ok) {
    const msgs = {
      ALREADY_REGISTERED: 'You are already registered.',
      EVENT_FULL: 'This event is full.',
      REGISTRATION_CLOSED: 'Registration is closed.',
      REGISTRATION_NOT_OPEN: 'Registration has not opened yet.',
    };
    showToast(msgs[result.code] || 'Registration failed.', 'error');
    currentEvent = await getEventById(currentEvent.id);
    await renderEvent(currentEvent);
    return;
  }

  currentEvent = result.event;
  showToast(
    result.registration.status === 'waitlisted' ? 'Added to waitlist!' : 'Registration confirmed!',
    'success'
  );
  await renderEvent(currentEvent);
});

cancelBtn?.addEventListener('click', async () => {
  const session = await requireAuth();
  if (!session || !currentEvent) return;
  const result = await cancelRegistration(currentEvent.id, session.user.uid);
  if (result.ok) {
    showToast('Registration cancelled.', 'info');
    currentEvent = await getEventById(currentEvent.id);
    await renderEvent(currentEvent);
  }
});

favBtn?.addEventListener('click', async () => {
  const user = getCurrentUser();
  if (!user || !currentEvent) return;
  await toggleFavorite(user.uid, currentEvent.id);
  await renderEvent(currentEvent);
});

load();
