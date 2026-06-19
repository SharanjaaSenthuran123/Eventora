import '../core/init.js';
import { initNavbar } from '../components/navbar.js';
import { requireRole } from '../core/guards.js';
import { getPublishedEvents } from '../services/event.service.js';

initNavbar();

requireRole(['student', 'organizer', 'admin']).then((session) => {
  if (!session) return;

  const calendarEl = document.getElementById('calendar');
  if (!calendarEl || typeof FullCalendar === 'undefined') return;

  const events = getPublishedEvents().map((e) => ({
    title: e.title,
    start: e.startAt,
    end: e.endAt,
    url: `/events/detail.html?id=${e.id}`,
    backgroundColor: '#6366f1',
    extendedProps: {
      description: e.shortDescription || e.description?.slice(0, 200) || '',
      venue: [e.venue?.name, e.venue?.building, e.venue?.room].filter(Boolean).join(', '),
    },
  }));

  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,listWeek' },
    events,
    height: 'auto',
    eventDidMount(info) {
      const { description, venue } = info.event.extendedProps;
      const parts = [info.event.title];
      if (venue) parts.push(venue);
      if (description) parts.push(description);
      info.el.title = parts.join(' — ');
    },
  });
  calendar.render();
});
