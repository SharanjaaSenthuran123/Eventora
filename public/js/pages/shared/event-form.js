import { getCategories, getDepartments } from '../../services/event.service.js';
import { escapeHtml } from '../../utils/dom.js';

export async function populateCategorySelect(select, selectedId = '') {
  if (!select) return;
  select.innerHTML = '<option value="">Select category</option>';
  const categories = await getCategories();
  categories.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.icon || ''} ${c.name}`.trim();
    if (c.id === selectedId) opt.selected = true;
    select.appendChild(opt);
  });
}

export async function populateDepartmentSelect(select, selectedId = '') {
  if (!select) return;
  select.innerHTML = '<option value="">Select department</option>';
  const departments = await getDepartments();
  departments.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.name} (${d.code})`;
    if (d.id === selectedId) opt.selected = true;
    select.appendChild(opt);
  });
}

export function readCustomFields(container) {
  const rows = container?.querySelectorAll('[data-custom-field]') || [];
  return Array.from(rows).map((row) => ({
    label: row.querySelector('[name="cf-label"]')?.value.trim() || '',
    type: row.querySelector('[name="cf-type"]')?.value || 'text',
    required: row.querySelector('[name="cf-required"]')?.checked || false,
  })).filter((f) => f.label);
}

export function renderCustomFields(container, fields = []) {
  if (!container) return;
  container.innerHTML = fields
    .map(
      (f, i) => `
    <div class="custom-field-row" data-custom-field>
      <div class="form-group" style="flex:1;margin:0">
        <label class="form-label" for="cf-label-${i}">Label</label>
        <input class="form-input" id="cf-label-${i}" name="cf-label" value="${escapeHtml(f.label)}" placeholder="e.g. Dietary requirements">
      </div>
      <div class="form-group" style="width:120px;margin:0">
        <label class="form-label" for="cf-type-${i}">Type</label>
        <select class="form-select" id="cf-type-${i}" name="cf-type">
          <option value="text" ${f.type === 'text' ? 'selected' : ''}>Text</option>
          <option value="select" ${f.type === 'select' ? 'selected' : ''}>Select</option>
        </select>
      </div>
      <label class="toggle-row" style="padding:0">
        <span class="form-label">Required</span>
        <span class="toggle"><input type="checkbox" name="cf-required" ${f.required ? 'checked' : ''}><span class="toggle__slider"></span></span>
      </label>
      <button type="button" class="btn btn--ghost btn--sm" data-remove-field aria-label="Remove field">✕</button>
    </div>`
    )
    .join('');

  container.querySelectorAll('[data-remove-field]').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-custom-field]')?.remove());
  });
}

export function bindAddCustomField(btn, container) {
  btn?.addEventListener('click', () => {
    const fields = readCustomFields(container);
    fields.push({ label: '', type: 'text', required: false });
    renderCustomFields(container, fields);
  });
}

export function readEventForm(form) {
  const startDate = form.startDate.value;
  const startTime = form.startTime.value || '10:00';
  const endDate = form.endDate.value || startDate;
  const endTime = form.endTime.value || '18:00';
  const startAt = new Date(`${startDate}T${startTime}`).toISOString();
  const endAt = new Date(`${endDate}T${endTime}`).toISOString();

  return {
    title: form.title.value,
    description: form.description.value,
    categoryId: form.categoryId.value,
    departmentId: form.departmentId.value,
    capacity: form.capacity.value,
    coverImageUrl: form.coverImageUrl.value,
    venueName: form.venueName.value,
    venueBuilding: form.venueBuilding.value,
    startAt,
    endAt,
    registrationOpensAt: form.registrationOpensAt.value
      ? new Date(form.registrationOpensAt.value).toISOString()
      : new Date().toISOString(),
    registrationClosesAt: form.registrationClosesAt.value
      ? new Date(form.registrationClosesAt.value).toISOString()
      : startAt,
    waitlistEnabled: form.waitlistEnabled.checked,
    isPublished: form.isPublished?.checked ?? false,
    customFields: readCustomFields(document.getElementById('custom-fields')),
  };
}

export function fillEventForm(form, event) {
  form.title.value = event.title;
  form.description.value = event.description;
  form.categoryId.value = event.categoryId;
  form.departmentId.value = event.departmentId;
  form.capacity.value = event.capacity;
  form.coverImageUrl.value = event.coverImageUrl || '';
  form.venueName.value = event.venue?.name || '';
  form.venueBuilding.value = event.venue?.building || '';

  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  form.startDate.value = start.toISOString().slice(0, 10);
  form.startTime.value = start.toTimeString().slice(0, 5);
  form.endDate.value = end.toISOString().slice(0, 10);
  form.endTime.value = end.toTimeString().slice(0, 5);

  if (form.registrationOpensAt) {
    form.registrationOpensAt.value = event.registrationOpensAt?.slice(0, 16) || '';
  }
  if (form.registrationClosesAt) {
    form.registrationClosesAt.value = event.registrationClosesAt?.slice(0, 16) || '';
  }
  if (form.waitlistEnabled) form.waitlistEnabled.checked = event.waitlistEnabled;
  if (form.isPublished) form.isPublished.checked = event.isPublished;

  renderCustomFields(document.getElementById('custom-fields'), event.customFields || []);
}
