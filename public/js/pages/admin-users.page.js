import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { searchUsers, assignRole } from '../services/admin.service.js';
import { showToast } from '../components/toast.js';

initNavbar();

requireRole(['admin']).then(async (session) => {
  if (!session) return;

  const searchInput = document.getElementById('user-search');
  const tbody = document.getElementById('users-body');

  async function render(query = '') {
    const users = await searchUsers(query);
    tbody.innerHTML = users
      .map(
        (u) => `<tr>
        <td>${u.displayName}</td>
        <td>${u.email}</td>
        <td><span class="badge badge--${u.role}">${u.role}</span></td>
        <td>
          <select data-user-id="${u.id}" class="form-select form-select--sm" aria-label="Change role for ${u.displayName}">
            <option value="student" ${u.role === 'student' ? 'selected' : ''}>Student</option>
            <option value="organizer" ${u.role === 'organizer' ? 'selected' : ''}>Organizer</option>
            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
          </select>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await assignRole(session.user.uid, sel.dataset.userId, sel.value);
          showToast('Role updated.', 'success');
        } catch (err) {
          showToast(err.message, 'error');
          await render(searchInput?.value);
        }
      });
    });
  }

  await render();
  searchInput?.addEventListener('input', (e) => render(e.target.value));
});
