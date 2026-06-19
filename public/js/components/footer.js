export function renderFooter() {
  const year = new Date().getFullYear();
  return `
    <footer class="site-footer" role="contentinfo">
      <div class="container site-footer__inner">
        <div class="site-footer__col">
          <strong class="site-footer__brand">Eventora</strong>
          <p class="form-hint">The official event platform for Eventora State University.</p>
          <div class="site-footer__social">
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">𝕏</a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">📷</a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">in</a>
          </div>
        </div>
        <div class="site-footer__col">
          <h3 class="site-footer__heading">Quick links</h3>
          <nav class="site-footer__links" aria-label="Footer navigation">
            <a href="/events/index.html">Browse events</a>
            <a href="/about.html">About</a>
            <a href="/contact.html">Contact</a>
            <a href="/auth/register.html">Create account</a>
          </nav>
        </div>
        <div class="site-footer__col">
          <h3 class="site-footer__heading">Student portal</h3>
          <nav class="site-footer__links">
            <a href="/student/dashboard.html">Dashboard</a>
            <a href="/student/tickets.html">My tickets</a>
            <a href="/student/calendar.html">Calendar</a>
          </nav>
        </div>
        <div class="site-footer__col">
          <h3 class="site-footer__heading">Contact</h3>
          <p class="form-hint">events@esu.edu<br>(555) 234-0000</p>
        </div>
      </div>
      <p class="site-footer__copy">&copy; ${year} Eventora · Eventora State University · 1200 University Drive, Springfield, ES 02115</p>
    </footer>`;
}

export function initFooter(mountId = 'footer-root') {
  const mount = document.getElementById(mountId);
  if (mount) {
    mount.innerHTML = renderFooter();
    return;
  }
  if (!document.querySelector('.site-footer')) {
    const el = document.createElement('div');
    el.id = 'footer-root';
    el.innerHTML = renderFooter();
    document.body.appendChild(el);
  }
}
