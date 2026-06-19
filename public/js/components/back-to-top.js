export function initBackToTop() {
  if (document.getElementById('back-to-top')) return;

  const btn = document.createElement('button');
  btn.id = 'back-to-top';
  btn.type = 'button';
  btn.className = 'back-to-top';
  btn.hidden = true;
  btn.setAttribute('aria-label', 'Back to top');
  btn.textContent = '↑';

  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  const onScroll = () => {
    btn.hidden = window.scrollY < 400;
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  document.body.appendChild(btn);
}
