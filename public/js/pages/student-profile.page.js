import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { updateUserProfile } from '../core/auth.js';
import { getDepartments } from '../services/event.service.js';
import { showToast } from '../components/toast.js';

initNavbar();

requireRole(['student']).then((session) => {
  if (!session) return;

  const form = document.getElementById('profile-form');
  const deptSelect = form?.department;

  getDepartments().forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    if (d.id === session.profile?.departmentId) opt.selected = true;
    deptSelect?.appendChild(opt);
  });

  form.displayName.value = session.profile?.displayName || '';
  form.email.value = session.user.email;
  form.studentId.value = session.profile?.studentId || '';
  form.phone.value = session.profile?.phone || '';

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    updateUserProfile(session.user.uid, {
      displayName: form.displayName.value.trim(),
      departmentId: form.department.value,
      studentId: form.studentId.value.trim(),
      phone: form.phone.value.trim(),
    });
    showToast('Profile updated.', 'success');
  });
});
