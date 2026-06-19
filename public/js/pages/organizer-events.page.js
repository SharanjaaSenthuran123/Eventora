import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getPublishedEvents } from '../services/event.service.js';
import { formatDateTime } from '../utils/format.js';

initNavbar();

requireRole(['organizer', 'admin']).then(async (session) => {
  if (!session) return;

  const events = await getPublishedEvents({ organizerId: session.user.uid });
  const tbody = document.getElementById('events-body');

  tbody.innerHTML = events.length
    ? events
        .map(
          (e) => `<tr>
        <td><a href="/events/detail.html?id=${e.id}">${e.title}</a></td>
        <td>${formatDateTime(e.startAt)}</td>
        <td>${e.seatStats.registered}/${e.capacity}</td>
        <td><span class="badge badge--${e.isPublished ? 'success' : 'warning'}">${e.isPublished ? 'Live' : 'Draft'}</span></td>
        <td>
          <a href="/organizer/edit.html?id=${e.id}" class="btn btn--ghost btn--sm">Edit</a>
          <a href="/organizer/attendees.html?eventId=${e.id}" class="btn btn--ghost btn--sm">Attendees</a>
        </td>
      </tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="text-muted">No events. <a href="/organizer/create.html">Create event</a></td></tr>';
});
