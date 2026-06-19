import { escapeHtml } from '../utils/format.js';

/** @param {{ label: string, href?: string }[]} items */
export function renderBreadcrumbs(items) {
  if (!items?.length) return '';
  const crumbs = items.map((item, i) => {
    const isLast = i === items.length - 1;
    if (isLast || !item.href) {
      return `<span class="breadcrumb__current" aria-current="page">${escapeHtml(item.label)}</span>`;
    }
    return `<a href="${escapeHtml(item.href)}" class="breadcrumb__link">${escapeHtml(item.label)}</a>`;
  });
  return `<nav class="breadcrumb" aria-label="Breadcrumb"><ol class="breadcrumb__list">${crumbs.map((c) => `<li>${c}</li>`).join('')}</ol></nav>`;
}

export function mountBreadcrumbs(mountId, items) {
  const el = document.getElementById(mountId);
  if (el) el.innerHTML = renderBreadcrumbs(items);
}
