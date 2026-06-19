const THEME_KEY = 'eventora-theme';

export function getStoredTheme() {
  return localStorage.getItem(THEME_KEY);
}

export function getPreferredTheme() {
  const stored = getStoredTheme();
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  document.querySelectorAll('[data-theme-icon]').forEach((el) => {
    el.textContent = theme === 'dark' ? '☀️' : '🌙';
  });
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || getPreferredTheme();
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  applyTheme(getPreferredTheme());
}

export function bindThemeToggle(selector = '[data-theme-toggle]') {
  document.querySelectorAll(selector).forEach((btn) => {
    btn.addEventListener('click', toggleTheme);
  });
}

// Prevent flash of wrong theme
initTheme();
