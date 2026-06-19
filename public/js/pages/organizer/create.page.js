import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { createOrganizerEvent } from '../../services/organizer.service.js';
import {
  populateCategorySelect,
  populateDepartmentSelect,
  bindAddCustomField,
  readEventForm,
  renderCustomFields,
} from '../shared/event-form.js';
import { showToast } from '../../components/toast.js';

initNavbar();

const form = document.getElementById('event-form');
const addFieldBtn = document.getElementById('add-custom-field');

requireRole(['organizer']).then((session) => {
  if (!session) return;
  populateCategorySelect(form?.categoryId);
  populateDepartmentSelect(form?.departmentId);
  renderCustomFields(document.getElementById('custom-fields'), []);
  bindAddCustomField(addFieldBtn, document.getElementById('custom-fields'));

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const data = readEventForm(form);
      if (!data.title || !data.categoryId || !data.departmentId) {
        showToast('Please fill required fields.', 'error');
        return;
      }
      const event = createOrganizerEvent(data, session.user.uid);
      showToast('Event created!', 'success');
      window.location.href = `/organizer/edit.html?id=${event.id}`;
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});
