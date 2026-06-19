import '../core/init.js';
import { resetPassword } from '../core/auth.js';
import { getAuthErrorMessage } from '../core/errors.js';
import { showToast } from '../components/toast.js';
import { initNavbar } from '../components/navbar.js';

initNavbar();

const form = document.getElementById('forgot-form');
const submitBtn = document.getElementById('forgot-submit');

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.email.value.trim();

  if (!email) {
    showToast('Please enter your email address.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner"></span> Sending…';

  try {
    const result = await resetPassword(email);
    showToast(result?.message || 'Password reset email sent. Check your inbox.', 'success');
    form.reset();
  } catch (error) {
    showToast(getAuthErrorMessage(error), 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send reset link';
  }
});
