import { initFooter } from '../components/footer.js';
import { initBackToTop } from '../components/back-to-top.js';

export function initGlobalUx() {
  initFooter();
  initBackToTop();
}

export function initSearchShortcut(inputId = 'search-input') {
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const input = document.getElementById(inputId);
    if (input) {
      e.preventDefault();
      input.focus();
    }
  });
}

export function setButtonLoading(btn, loading, label = 'Loading…') {
  if (!btn) return;
  if (loading) {
    btn.dataset.prevText = btn.textContent;
    btn.disabled = true;
    btn.classList.add('btn--loading');
    btn.innerHTML = `<span class="spinner spinner--sm" aria-hidden="true"></span> ${label}`;
  } else {
    btn.disabled = false;
    btn.classList.remove('btn--loading');
    btn.textContent = btn.dataset.prevText || btn.textContent;
  }
}
