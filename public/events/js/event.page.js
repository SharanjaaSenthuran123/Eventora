/**
 * Event detail — register with auth + waitlist support.
 */
import { initNavbar } from '../../js/components/navbar.js';
import { getEventById, getSeatsLeft, getCategoryById, getDepartmentById } from '../../js/services/event.service.js';
import { getRegistration, registerForEvent, cancelRegistration } from '../../js/services/registration.service.js';
import { getCurrentUser, subscribeAuth } from '../../js/core/auth.js';
import { isFavorite, toggleFavorite } from '../../js/services/favorites.service.js';
import { escapeHtml, formatDateTime } from '../../js/utils/dom.js';
import { showToast } from '../../js/components/toast.js';

initNavbar();

const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');

const loadingEl = document.getElementById('event-loading');
const notFoundEl = document.getElementById('event-not-found');
const detailEl = document.getElementById('event-detail');
const registerBtn = document.getElementById('register-btn');
const cancelBtn = document.getElementById('cancel-btn');
const successEl = document.getElementById('registration-success');
const ticketEl = document.getElementById('ticket-id');
const favBtn = document.getElementById('fav-btn');

let currentEvent;
let currentUserId = getCurrentUser()?.uid;

subscribeAuth((user) => {
  currentUserId = user?.uid || null;
  if (currentEvent) updateUI(currentEvent);
});

function showRegistrationSuccess(registration) {
  if (successEl) successEl.hidden = false;
  if (ticketEl) ticketEl.textContent = registration.ticketId || 'Waitlisted — no ticket yet';
}

function updateUI(event) {
  const reg = currentUserId ? getRegistration(event.id, currentUserId) : null;
  const seatsLeft = getSeatsLeft(event);

  if (registerBtn) {
    if (!currentUserId) {
      registerBtn.textContent = 'Sign in to register';
      registerBtn.disabled = false;
      registerBtn.onclick = () => {
        window.location.href = `/auth/login.html?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      };
    } else if (reg) {
      registerBtn.textContent = reg.status === 'waitlisted' ? 'On waitlist' : 'Registered';
      registerBtn.disabled = true;
    } else if (seatsLeft === 0 && !event.waitlistEnabled) {
      registerBtn.textContent = 'Event full';
      registerBtn.disabled = true;
    } else if (seatsLeft === 0) {
      registerBtn.textContent = 'Join waitlist';
      registerBtn.disabled = false;
      registerBtn.onclick = handleRegister;
    } else {
      registerBtn.textContent = 'Register';
      registerBtn.disabled = false;
      registerBtn.onclick = handleRegister;
    }
  }

  if (cancelBtn) {
    cancelBtn.hidden = !reg;
    cancelBtn.onclick = () => {
      const result = cancelRegistration(event.id, currentUserId);
      if (result.ok) {
        showToast('Registration cancelled.', 'success');
        showToast('Email notification would be sent', 'info');
        if (successEl) successEl.hidden = true;
        currentEvent = getEventById(event.id);
        updateUI(currentEvent);
      }
    };
  }

  if (favBtn && currentUserId) {
    const fav = isFavorite(currentUserId, event.id);
    favBtn.hidden = false;
    favBtn.textContent = fav ? '❤️ Favorited' : '🤍 Add to favorites';
    favBtn.classList.toggle('fav-btn--active', fav);
    favBtn.onclick = () => {
      toggleFavorite(currentUserId, event.id);
      updateUI(event);
    };
  } else if (favBtn) {
    favBtn.hidden = true;
  }

  if (reg && reg.status === 'confirmed') showRegistrationSuccess(reg);
}

function handleRegister() {
  if (!currentUserId || !currentEvent) return;
  const result = registerForEvent(currentEvent.id, currentUserId);
  if (!result.ok) {
    const msgs = {
      ALREADY_REGISTERED: 'Already registered.',
      EVENT_FULL: 'Event is full.',
      REGISTRATION_CLOSED: 'Registration is closed.',
      REGISTRATION_NOT_OPEN: 'Registration not open yet.',
    };
    showToast(msgs[result.code] || 'Registration failed.', 'error');
    return;
  }
  currentEvent = result.event;
  renderEvent(currentEvent);
  showRegistrationSuccess(result.registration);
  showToast(
    result.registration.status === 'waitlisted' ? 'Added to waitlist!' : `Registered! Ticket: ${result.registration.ticketId}`,
    'success'
  );
  if (result.registration.status === 'confirmed') {
    showToast('Email notification would be sent', 'info');
  }
  updateUI(currentEvent);
}

function renderEvent(event) {
  const seatsLeft = getSeatsLeft(event);
  const cat = getCategoryById(event.categoryId);
  const dept = getDepartmentById(event.departmentId);

  document.getElementById('event-title').textContent = event.title;
  document.getElementById('event-description').textContent = event.description;
  document.getElementById('event-date').textContent = formatDateTime(event.startAt);
  document.getElementById('event-capacity').textContent = String(event.capacity);
  document.getElementById('event-seats').textContent = String(seatsLeft);
  document.getElementById('event-venue').textContent = `${event.venue?.name || ''} ${event.venue?.building ? `· ${event.venue.building}` : ''}`;
  document.getElementById('event-meta').textContent = `${cat?.name || ''} · ${dept?.name || ''}`;

  const cover = document.getElementById('event-cover');
  if (cover && event.coverImageUrl) {
    cover.src = event.coverImageUrl;
    cover.alt = event.title;
    cover.loading = 'lazy';
    cover.hidden = false;
  }

  updateUI(event);
}

function showDetail(event) {
  loadingEl.hidden = true;
  notFoundEl.hidden = true;
  detailEl.hidden = false;
  currentEvent = event;
  renderEvent(event);
}

function showNotFound() {
  loadingEl.hidden = true;
  detailEl.hidden = true;
  notFoundEl.hidden = false;
}

function init() {
  if (!eventId) {
    showNotFound();
    return;
  }
  const event = getEventById(eventId);
  if (!event || !event.isPublished) {
    showNotFound();
    return;
  }
  showDetail(event);
}

init();
