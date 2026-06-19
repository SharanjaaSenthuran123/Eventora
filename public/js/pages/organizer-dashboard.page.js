import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getOrganizerStats } from '../services/analytics.service.js';
import { formatDateTime } from '../utils/format.js';

initNavbar();

requireRole(['organizer', 'admin']).then(async (session) => {
  if (!session) return;

  document.getElementById('portal-user-name').textContent =
    session.profile?.displayName || session.user.email;

  async function render() {
    const stats = await getOrganizerStats(session.user.uid);
    document.getElementById('stat-events').textContent = stats.eventCount;
    document.getElementById('stat-registrations').textContent = stats.totalRegistrations;
    document.getElementById('stat-waitlist').textContent = stats.waitlisted;

    const list = document.getElementById('events-list');
    list.innerHTML = stats.events.length
      ? stats.events
          .map(
            (e) => `
        <li class="list-item">
          <div>
            <a href="/organizer/attendees.html?eventId=${e.id}"><strong>${e.title}</strong></a>
            <span class="text-muted">${formatDateTime(e.startAt)}</span>
          </div>
          <span class="badge badge--${e.isPublished ? 'success' : 'warning'}">${e.isPublished ? 'Published' : 'Draft'}</span>
          <span>${e.seatStats.registered}/${e.capacity} registered</span>
        </li>`
          )
          .join('')
      : '<li class="text-muted">You haven\'t created any events yet. <a href="/organizer/create.html">Create your first event</a> to start accepting registrations.</li>';
  }

  await render();
});
