import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { getFeaturedEvents, getPlatformStats, getPublishedEvents, getCategories } from '../services/event.service.js';
import { renderEventCard } from '../components/event-card.js';

initNavbar();

const featuredGrid = document.getElementById('featured-events');
const statsEl = document.getElementById('stats-strip');
const searchInput = document.getElementById('event-search');
const categoryFiltersContainer = document.getElementById('category-filters');

let currentCategory = 'all';
let searchQuery = '';

async function renderFeatured() {
  const events = await getFeaturedEvents(3);
  if (featuredGrid) {
    featuredGrid.innerHTML = events.length
      ? events.map((e) => renderEventCard(e)).join('')
      : '<p class="text-muted">No featured events right now. Check the full catalog for upcoming workshops, career fairs, and campus activities.</p>';
  }
}

async function renderStats() {
  const stats = await getPlatformStats();
  if (!statsEl) return;
  statsEl.innerHTML = `
    <div class="stats-strip__item"><span class="stats-strip__num">${stats.publishedEvents}</span><span class="stats-strip__lbl">Published events</span></div>
    <div class="stats-strip__item"><span class="stats-strip__num">${stats.totalRegistrations}</span><span class="stats-strip__lbl">Student registrations</span></div>
    <div class="stats-strip__item"><span class="stats-strip__num">${stats.departments}</span><span class="stats-strip__lbl">Academic departments</span></div>
    <div class="stats-strip__item"><span class="stats-strip__num">${stats.totalUsers}</span><span class="stats-strip__lbl">Active community members</span></div>
  `;
}

async function renderCategoryFilters() {
  if (!categoryFiltersContainer) return;
  
  const categories = await getCategories();
  const filters = [
    { id: 'all', name: 'All', icon: '🎯' },
    ...categories.map(c => ({ id: c.id, name: c.name, icon: c.icon }))
  ];
  
  categoryFiltersContainer.innerHTML = filters.map(f => `
    <button type="button" class="category-filter ${f.id === currentCategory ? 'category-filter--active' : ''}" data-category="${f.id}">
      ${f.icon} ${f.name}
    </button>
  `).join('');
  
  // Add click handlers
  categoryFiltersContainer.querySelectorAll('.category-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.category;
      renderCategoryFilters();
      filterAndRenderEvents();
    });
  });
}

async function filterAndRenderEvents() {
  if (!featuredGrid) return;
  
  const filters = {};
  if (currentCategory !== 'all') {
    filters.categoryId = currentCategory;
  }
  if (searchQuery) {
    filters.search = searchQuery;
  }
  
  const events = await getPublishedEvents(filters);
  
  featuredGrid.innerHTML = events.length
    ? events.map((e) => renderEventCard(e)).join('')
    : '<p class="text-muted">No events match your criteria. Try adjusting your search or filters.</p>';
}

// Initialize search functionality
if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    filterAndRenderEvents();
  });
}

// Initialize
renderFeatured();
renderStats();
renderCategoryFilters();
