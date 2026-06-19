import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { getPublishedEvents } from '../services/event.service.js';
import { escapeHtml } from '../utils/format.js';

initNavbar();

const grid = document.getElementById('gallery-grid');
const events = getPublishedEvents().filter((e) => e.coverImageUrl || (e.gallery && e.gallery.length));

function renderGalleryItem(e, imgUrl, caption) {
  const text = caption || e.shortDescription || e.description?.slice(0, 120) || '';
  return `
    <a href="/events/detail.html?id=${e.id}" class="gallery-item card">
      <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(e.title)}" loading="lazy" width="320" height="200">
      <span class="gallery-item__title">${escapeHtml(e.title)}</span>
      ${text ? `<span class="gallery-item__caption form-hint">${escapeHtml(text)}</span>` : ''}
    </a>`;
}

const items = [];
for (const e of events) {
  if (e.gallery?.length) {
    for (const g of e.gallery) {
      items.push(renderGalleryItem(e, g.url, g.caption));
    }
  } else if (e.coverImageUrl) {
    items.push(renderGalleryItem(e, e.coverImageUrl, null));
  }
}

grid.innerHTML = items.length
  ? items.join('')
  : '<p class="text-muted">Event photos will appear here as organizers upload gallery images from campus events.</p>';
