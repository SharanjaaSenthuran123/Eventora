import { isApiMode } from '../config/api.config.js';
import { healthCheck } from '../core/api.js';
import { refreshCurrentUser } from '../services/auth.service.js';
import { getCategories, getDepartments } from '../services/event.service.js';
import { initAppData as initLocalData } from '../services/seed.service.js';
import { initGlobalUx } from '../core/ux.js';

export async function initApp() {
  initGlobalUx();
  if (isApiMode()) {
    try {
      await healthCheck();
      await Promise.all([getCategories(), getDepartments()]);
      await refreshCurrentUser();
    } catch (err) {
      console.warn('[Eventora] API unavailable:', err.message);
    }
  } else {
    initLocalData();
  }
}

initApp();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
