import { formatDateTime, escapeHtml } from '../utils/format.js';
import { getCategoryById, getDepartmentById, getSeatsLeft } from '../services/event.service.js';
import { renderSeatBadge } from './seat-badge.js';

export function renderEventCard(event, options = {}) {
  const { showFavorite = false, isFav = false, linkPrefix = '/events/detail.html' } = options;
  const cat = getCategoryById(event.categoryId);
  const dept = getDepartmentById(event.departmentId);
  const cover = event.coverImageUrl
    ? `<img class="event-card__cover" src="${escapeHtml(event.coverImageUrl)}" alt="" loading="lazy" width="400" height="200">`
    : `<div class="event-card__cover event-card__cover--placeholder" aria-hidden="true">${cat?.icon || '📅'}</div>`;

  const favBtn =
    showFavorite
      ? `<button type="button" class="event-card__fav${isFav ? ' event-card__fav--active' : ''}" data-fav="${event.id}" aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}">${isFav ? '♥' : '♡'}</button>`
      : '';

  return `
    <article class="event-card card">
      ${cover}
      <div class="event-card__body">
        <div class="event-card__header">
          <span class="event-card__category" style="--cat-color:${cat?.color || '#6366f1'}">${cat?.icon || ''} ${escapeHtml(cat?.name || 'Event')}</span>
          ${renderSeatBadge(event)}
        </div>
        <h2 class="event-card__title">${escapeHtml(event.title)}</h2>
        <p class="event-card__desc">${escapeHtml(event.shortDescription || event.description?.slice(0, 120) || '')}</p>
        <div class="event-card__meta">
          <time datetime="${event.startAt}">${formatDateTime(event.startAt)}</time>
          <span>${escapeHtml(dept?.code || '')} · ${escapeHtml(event.venue?.name || 'TBD')}</span>
        </div>
        <div class="event-card__actions">
          <a href="${linkPrefix}?id=${encodeURIComponent(event.id)}" class="btn btn--primary btn--block">View details</a>
          ${favBtn}
        </div>
      </div>
    </article>
  `;
}

export function renderEventCardSkeleton() {
  return `<article class="event-card card event-card--skeleton" aria-hidden="true"><div class="skeleton skeleton--cover"></div><div class="skeleton skeleton--title"></div><div class="skeleton skeleton--text"></div></article>`;
}
