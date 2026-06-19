import '../core/init.js';
import { signIn } from '../core/auth.js';
import { redirectIfAuthenticated, getDashboardForRole } from '../core/guards.js';
import { getUserProfile } from '../core/firestore.js';
import { getAuthErrorMessage } from '../core/errors.js';
import { showToast } from '../components/toast.js';
import { initNavbar } from '../components/navbar.js';

initNavbar();

const form = document.getElementById('login-form');
const submitBtn = document.getElementById('login-submit');

redirectIfAuthenticated();

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.email.value.trim();
  const password = form.password.value;

  if (!email || !password) {
    showToast('Please fill in all fields.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner"></span> Signing in…';

  try {
    const user = await signIn(email, password);
    const profile = await getUserProfile(user.uid);
    const role = profile?.role || 'student';
    const params = new URLSearchParams(window.location.search);
    const returnUrl = params.get('returnUrl');
    window.location.href = returnUrl || getDashboardForRole(role);
  } catch (error) {
    showToast(getAuthErrorMessage(error), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign in';
  }
});
