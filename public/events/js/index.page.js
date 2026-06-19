/**
 * Events list — central localStorage services.
 */
import { initNavbar } from '../../js/components/navbar.js';
import { getPublishedEvents, getSeatsLeft, getCategoryById } from '../../js/services/event.service.js';
import { getCurrentUser } from '../../js/core/auth.js';
import { isFavorite, toggleFavorite } from '../../js/services/favorites.service.js';
import { escapeHtml, formatDate, renderSkeletonCards } from '../../js/utils/dom.js';

initNavbar();

const grid = document.getElementById('events-grid');
const emptyState = document.getElementById('events-empty');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');

let allEvents = [];
let userId = null;

import('../../js/core/auth.js').then(({ subscribeAuth }) => {
  subscribeAuth((user) => {
    userId = user?.uid || null;
    renderEvents(allEvents);
  });
});

function seatsBadgeClass(seatsLeft, capacity) {
  if (seatsLeft === 0) return 'badge--error';
  if (seatsLeft <= capacity * 0.2) return 'badge--warning';
  return 'badge--success';
}

function renderEventCard(event) {
  const seatsLeft = getSeatsLeft(event);
  const badgeClass = seatsBadgeClass(seatsLeft, event.capacity);
  const cat = getCategoryById(event.categoryId);
  const fav = userId && isFavorite(userId, event.id);
  const cover = event.coverImageUrl
    ? `<img class="event-card__cover" src="${escapeHtml(event.coverImageUrl)}" alt="" loading="lazy">`
    : '';

  return `
    <article class="card event-card">
      ${cover}
      <div class="event-card__header">
        <time datetime="${event.startAt}">${formatDate(event.startAt)}</time>
        <span class="badge ${badgeClass}">${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left</span>
      </div>
      ${event.isFeatured ? '<span class="badge badge--primary">Featured</span> ' : ''}
      <span class="badge badge--info">${escapeHtml(cat?.name || 'Event')}</span>
      <h2 class="event-card__title">${escapeHtml(event.title)}</h2>
      <p class="event-card__desc">${escapeHtml((event.shortDescription || event.description).slice(0, 120))}…</p>
      <div class="event-card__footer">
        <a href="/events/event.html?id=${encodeURIComponent(event.id)}" class="btn btn--primary" style="flex:1">View Event</a>
        ${userId ? `<button type="button" class="fav-btn${fav ? ' fav-btn--active' : ''}" data-fav="${event.id}" aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}">${fav ? '❤️' : '🤍'}</button>` : ''}
      </div>
    </article>
  `;
}

function renderEvents(events) {
  if (!grid || !emptyState) return;

  if (events.length === 0) {
    grid.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  grid.innerHTML = events.map(renderEventCard).join('');

  grid.querySelectorAll('[data-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!userId) return;
      toggleFavorite(userId, btn.dataset.fav);
      renderEvents(
        allEvents.filter((e) => {
          const q = searchInput?.value.trim().toLowerCase();
          const cat = categoryFilter?.value;
          if (cat && e.categoryId !== cat) return false;
          if (!q) return true;
          return e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q);
        })
      );
    });
  });
}

function filterEvents() {
  const q = searchInput?.value.trim().toLowerCase() || '';
  const cat = categoryFilter?.value || '';
  let filtered = allEvents;
  if (cat) filtered = filtered.filter((e) => e.categoryId === cat);
  if (q) {
    filtered = filtered.filter(
      (e) => e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)
    );
  }
  renderEvents(filtered);
}

function init() {
  if (grid) grid.innerHTML = renderSkeletonCards(6);
  setTimeout(() => {
    allEvents = getPublishedEvents();
    if (categoryFilter) {
      const cats = [...new Map(allEvents.map((e) => [e.categoryId, getCategoryById(e.categoryId)])).values()].filter(Boolean);
      categoryFilter.innerHTML =
        '<option value="">All categories</option>' +
        cats.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }
    filterEvents();
  }, 200);
}

searchInput?.addEventListener('input', filterEvents);
categoryFilter?.addEventListener('change', filterEvents);
init();
