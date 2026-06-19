/**
 * Admin page — create new events.
 */
import { initEventsNavbar } from './navbar.js';
import { addEvent } from './storage.js';
import { showToast } from '../../js/components/toast.js';

initEventsNavbar();

const form = document.getElementById('create-event-form');
const submitBtn = document.getElementById('submit-btn');

form?.addEventListener('submit', (e) => {
  e.preventDefault();

  const title = form.title.value.trim();
  const description = form.description.value.trim();
  const date = form.date.value;
  const capacity = Number(form.capacity.value);

  if (!title || !description || !date || !capacity || capacity < 1) {
    showToast('Please fill in all fields with valid values.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating…';

  addEvent({ title, description, date, capacity });
  showToast('Event created! Redirecting…', 'success');

  setTimeout(() => {
    window.location.href = '/events/index.html';
  }, 600);
});
