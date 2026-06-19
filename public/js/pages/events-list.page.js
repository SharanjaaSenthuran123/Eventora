import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import {
  getPublishedEvents,
  getCategories,
  getDepartments,
} from '../services/event.service.js';
import { renderEventCard } from '../components/event-card.js';
import { renderSkeletonCards } from '../components/skeleton.js';
import { EVENTS_PER_PAGE } from '../utils/constants.js';
import { getCurrentUser } from '../core/auth.js';
import { isFavorite, toggleFavorite } from '../services/favorites.service.js';

initNavbar();

const grid = document.getElementById('events-grid');
const emptyState = document.getElementById('events-empty');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('filter-category');
const deptFilter = document.getElementById('filter-department');
const paginationEl = document.getElementById('pagination');
const resultsCount = document.getElementById('results-count');

let page = 1;
let filters = { search: '', categoryId: '', departmentId: '' };
let favoriteIds = new Set();

async function populateFilters() {
  const [categories, departments] = await Promise.all([getCategories(), getDepartments()]);
  categories.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    categoryFilter?.appendChild(opt);
  });
  departments.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    deptFilter?.appendChild(opt);
  });
}

async function loadFavorites(user) {
  favoriteIds = new Set();
  if (!user) return;
  const { getFavoriteEventIds } = await import('../services/favorites.service.js');
  const ids = await getFavoriteEventIds(user.uid);
  favoriteIds = new Set(ids);
}

async function render() {
  const user = getCurrentUser();
  await loadFavorites(user);

  const events = await getPublishedEvents({
    search: filters.search,
    categoryId: filters.categoryId || undefined,
    departmentId: filters.departmentId || undefined,
  });

  const total = events.length;
  const start = (page - 1) * EVENTS_PER_PAGE;
  const pageEvents = events.slice(start, start + EVENTS_PER_PAGE);

  if (resultsCount) resultsCount.textContent = `${total} event${total === 1 ? '' : 's'}`;

  if (!pageEvents.length) {
    grid.innerHTML = '';
    emptyState.hidden = false;
    paginationEl.innerHTML = '';
    return;
  }

  emptyState.hidden = true;
  grid.innerHTML = pageEvents
    .map((e) =>
      renderEventCard(e, {
        showFavorite: Boolean(user),
        isFav: user ? favoriteIds.has(e.id) : false,
      })
    )
    .join('');

  grid.querySelectorAll('[data-fav]').forEach((btn) => {
    btn.addEventListener('click', async (ev) => {
      ev.preventDefault();
      if (!user) return;
      await toggleFavorite(user.uid, btn.dataset.fav);
      await render();
    });
  });

  const totalPages = Math.ceil(total / EVENTS_PER_PAGE);
  paginationEl.innerHTML =
    totalPages <= 1
      ? ''
      : `
    <button class="btn btn--ghost btn--sm" data-page="prev" ${page <= 1 ? 'disabled' : ''}>Previous</button>
    <span class="pagination__info">Page ${page} of ${totalPages}</span>
    <button class="btn btn--ghost btn--sm" data-page="next" ${page >= totalPages ? 'disabled' : ''}>Next</button>
  `;

  paginationEl.querySelector('[data-page="prev"]')?.addEventListener('click', () => {
    page = Math.max(1, page - 1);
    render();
  });
  paginationEl.querySelector('[data-page="next"]')?.addEventListener('click', () => {
    page += 1;
    render();
  });
}

async function init() {
  renderSkeletonCards(6);
  await populateFilters();
  await render();
}

searchInput?.addEventListener('input', (e) => {
  filters.search = e.target.value;
  page = 1;
  render();
});
categoryFilter?.addEventListener('change', (e) => {
  filters.categoryId = e.target.value;
  page = 1;
  render();
});
deptFilter?.addEventListener('change', (e) => {
  filters.departmentId = e.target.value;
  page = 1;
  render();
});

init();
