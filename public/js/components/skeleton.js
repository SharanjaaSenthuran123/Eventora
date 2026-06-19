export function renderSkeletonCards(count = 6, gridId = 'events-grid') {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  grid.innerHTML = Array(count)
    .fill(0)
    .map(
      () =>
        `<article class="card skeleton-card" aria-hidden="true"><div class="skeleton skeleton--cover"></div><div class="skeleton skeleton--title"></div><div class="skeleton skeleton--text"></div></article>`
    )
    .join('');
}

export function renderEmptyState({ icon = '📭', title, message, actionHtml = '' }) {
  return `
    <section class="card empty-state">
      <div class="empty-state__icon" aria-hidden="true">${icon}</div>
      <h2 class="empty-state__title">${title}</h2>
      <p class="empty-state__text">${message}</p>
      ${actionHtml}
    </section>
  `;
}
