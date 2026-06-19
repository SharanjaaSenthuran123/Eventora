import { requireRole } from '../../core/guards.js';
import { initNavbar } from '../../components/navbar.js';
import { searchUsers, assignRole } from '../../services/admin.service.js';
import { escapeHtml } from '../../utils/dom.js';
import { showToast } from '../../components/toast.js';
import { debounce } from '../../utils/dom.js';

initNavbar();

const tbody = document.getElementById('users-tbody');
const searchInput = document.getElementById('user-search');
const emptyEl = document.getElementById('users-empty');

requireRole(['admin']).then((session) => {
  if (!session) return;

  function render(query = '') {
    const users = searchUsers(query);
    if (!users.length) {
      tbody.innerHTML = '';
      emptyEl?.removeAttribute('hidden');
      return;
    }
    emptyEl?.setAttribute('hidden', '');
    tbody.innerHTML = users
      .map(
        (u) => `<tr>
        <td>${escapeHtml(u.displayName)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>
          <select class="form-select" data-user-role="${u.id}" aria-label="Role for ${escapeHtml(u.displayName)}">
            <option value="student" ${u.role === 'student' ? 'selected' : ''}>Student</option>
            <option value="organizer" ${u.role === 'organizer' ? 'selected' : ''}>Organizer</option>
            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
          </select>
        </td>
        <td><span class="badge badge--${u.status === 'active' ? 'success' : 'error'}">${u.status}</span></td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-user-role]').forEach((sel) => {
      sel.addEventListener('change', () => {
        try {
          assignRole(session.user.uid, sel.dataset.userRole, sel.value);
          showToast('Role updated.', 'success');
        } catch (err) {
          showToast(err.message, 'error');
          render(query);
        }
      });
    });
  }

  searchInput?.addEventListener('input', debounce((e) => render(e.target.value)));
  render();
});
