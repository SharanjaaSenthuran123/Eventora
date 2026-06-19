import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import {
  getEventById,
  updateEvent,
  publishEvent,
  getCategories,
  getDepartments,
} from '../services/event.service.js';
import { toInputDateTime } from '../utils/format.js';
import { showToast } from '../components/toast.js';

initNavbar();

const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');

requireRole(['organizer', 'admin']).then(async (session) => {
  if (!session) return;
  if (!eventId) {
    window.location.href = '/organizer/events.html';
    return;
  }

  const event = await getEventById(eventId);
  if (!event) {
    showToast('Event not found.', 'error');
    return;
  }
  const isAdmin = session.role === 'admin';
  if (!isAdmin && event.organizerId !== session.user.uid) {
    window.location.href = '/organizer/dashboard.html';
    return;
  }

  const form = document.getElementById('event-form');

  const [categories, departments] = await Promise.all([getCategories(), getDepartments()]);
  categories.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    if (c.id === event.categoryId) opt.selected = true;
    form.categoryId.appendChild(opt);
  });
  departments.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    if (d.id === event.departmentId) opt.selected = true;
    form.departmentId.appendChild(opt);
  });

  form.title.value = event.title;
  form.description.value = event.description;
  form.venueName.value = event.venue?.name || '';
  form.venueBuilding.value = event.venue?.building || '';
  form.startAt.value = toInputDateTime(event.startAt);
  form.endAt.value = toInputDateTime(event.endAt);
  form.capacity.value = event.capacity;
  form.waitlistEnabled.checked = event.waitlistEnabled;
  form.isPublished.checked = event.isPublished;
  form.coverImageUrl.value = event.coverImageUrl || '';
  form.tags.value = (event.tags || []).join(', ');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await updateEvent(
        eventId,
        {
          title: form.title.value,
          description: form.description.value,
          categoryId: form.categoryId.value,
          departmentId: form.departmentId.value,
          venueName: form.venueName.value,
          venueBuilding: form.venueBuilding.value,
          startAt: new Date(form.startAt.value).toISOString(),
          endAt: new Date(form.endAt.value).toISOString(),
          capacity: form.capacity.value,
          waitlistEnabled: form.waitlistEnabled.checked,
          isPublished: form.isPublished.checked,
          coverImageUrl: form.coverImageUrl.value,
          tags: form.tags.value.split(',').map((t) => t.trim()).filter(Boolean),
        },
        session.user.uid,
        isAdmin
      );
      showToast('Event saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('toggle-publish')?.addEventListener('click', async () => {
    const current = await getEventById(eventId);
    const next = !current.isPublished;
    await publishEvent(eventId, next);
    form.isPublished.checked = next;
    showToast(next ? 'Event published.' : 'Event unpublished.', 'success');
  });
});
