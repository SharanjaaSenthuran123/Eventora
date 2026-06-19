import { getSeatsLeft } from '../services/event.service.js';
import { escapeHtml } from '../utils/format.js';

export function renderSeatBadge(event) {
  const left = getSeatsLeft(event);
  const capacity = event.capacity;
  let variant = 'success';
  if (left === 0) variant = 'error';
  else if (left <= capacity * 0.2) variant = 'warning';

  const label =
    left === 0
      ? event.waitlistEnabled
        ? 'Full — waitlist open'
        : 'Sold out'
      : `${left} seat${left === 1 ? '' : 's'} left`;

  return `<span class="badge badge--${variant}" aria-label="${escapeHtml(label)}">${escapeHtml(label)}</span>`;
}
