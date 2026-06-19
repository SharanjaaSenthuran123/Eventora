import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { getEventById } from '../../services/event.service.js';
import { updateOrganizerEvent, togglePublish } from '../../services/organizer.service.js';
import {
  populateCategorySelect,
  populateDepartmentSelect,
  bindAddCustomField,
  readEventForm,
  fillEventForm,
  renderCustomFields,
} from '../shared/event-form.js';
import { showToast } from '../../components/toast.js';
import { getQueryParam } from '../../utils/dom.js';

initNavbar();

const form = document.getElementById('event-form');
const publishToggle = document.getElementById('publish-toggle');
const eventId = getQueryParam('id');

requireRole(['organizer']).then((session) => {
  if (!session || !eventId) {
    if (!eventId) window.location.href = '/organizer/dashboard.html';
    return;
  }

  const event = getEventById(eventId);
  if (!event || event.organizerId !== session.user.uid) {
    showToast('Event not found.', 'error');
    window.location.href = '/organizer/dashboard.html';
    return;
  }

  document.getElementById('page-title').textContent = `Edit: ${event.title}`;
  populateCategorySelect(form.categoryId, event.categoryId);
  populateDepartmentSelect(form.departmentId, event.departmentId);
  fillEventForm(form, event);
  bindAddCustomField(document.getElementById('add-custom-field'), document.getElementById('custom-fields'));

  if (publishToggle) {
    publishToggle.checked = event.isPublished;
    publishToggle.addEventListener('change', () => {
      try {
        togglePublish(eventId, session.user.uid, publishToggle.checked);
        showToast(publishToggle.checked ? 'Event published' : 'Event unpublished', 'success');
      } catch (err) {
        publishToggle.checked = !publishToggle.checked;
        showToast(err.message, 'error');
      }
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const data = readEventForm(form);
      updateOrganizerEvent(eventId, data, session.user.uid);
      showToast('Event saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});
