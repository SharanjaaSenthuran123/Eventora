import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { showToast } from '../components/toast.js';

initNavbar();

document.getElementById('contact-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  showToast('Thank you — your message has been received. Our team typically responds within one business day.', 'success');
  e.target.reset();
});
