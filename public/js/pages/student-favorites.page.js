import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getFavoriteEventIds } from '../services/favorites.service.js';
import { getEventById } from '../services/event.service.js';
import { renderEventCard } from '../components/event-card.js';
import { toggleFavorite } from '../services/favorites.service.js';

initNavbar();

requireRole(['student']).then((session) => {
  if (!session) return;

  const grid = document.getElementById('favorites-grid');
  const empty = document.getElementById('favorites-empty');
  const ids = getFavoriteEventIds(session.user.uid);
  const events = ids.map(getEventById).filter(Boolean);

  if (!events.length) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  grid.innerHTML = events
    .map((e) => renderEventCard(e, { showFavorite: true, isFav: true }))
    .join('');

  grid.querySelectorAll('[data-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleFavorite(session.user.uid, btn.dataset.fav);
      window.location.reload();
    });
  });
});
