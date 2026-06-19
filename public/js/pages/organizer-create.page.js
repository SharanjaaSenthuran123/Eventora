import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { createEvent, getCategories, getDepartments } from '../services/event.service.js';
import { toInputDateTime } from '../utils/format.js';
import { showToast } from '../components/toast.js';

initNavbar();

requireRole(['organizer', 'admin']).then(async (session) => {
  if (!session) return;

  const form = document.getElementById('event-form');

  const [categories, departments] = await Promise.all([getCategories(), getDepartments()]);
  categories.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    form.categoryId.appendChild(opt);
  });
  departments.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    form.departmentId.appendChild(opt);
  });

  const defaultStart = new Date();
  defaultStart.setDate(defaultStart.getDate() + 14);
  form.startAt.value = toInputDateTime(defaultStart.toISOString());
  form.endAt.value = toInputDateTime(new Date(defaultStart.getTime() + 3 * 3600000).toISOString());

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const event = await createEvent(
        {
          title: form.title.value,
          description: form.description.value,
          shortDescription: form.description.value.slice(0, 160),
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
        session.user.uid
      );
      showToast('Event created!', 'success');
      window.location.href = `/organizer/edit.html?id=${event.id}`;
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});
