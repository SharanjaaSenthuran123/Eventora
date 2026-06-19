function pad(n) {
  return String(n).padStart(2, '0');
}

function toIcsDate(iso) {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export function downloadIcsFile(event) {
  const uid = `${event.id}@eventora.local`;
  const location = [event.venue?.name, event.venue?.building].filter(Boolean).join(', ');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Eventora//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsDate(new Date().toISOString())}`,
    `DTSTART:${toIcsDate(event.startAt)}`,
    `DTEND:${toIcsDate(event.endAt)}`,
    `SUMMARY:${event.title.replace(/[,;\\]/g, '')}`,
    `DESCRIPTION:${(event.shortDescription || event.description || '').slice(0, 200).replace(/\n/g, '\\n')}`,
    location ? `LOCATION:${location.replace(/[,;\\]/g, '')}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.slug || event.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function googleCalendarUrl(event) {
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: (event.shortDescription || event.description || '').slice(0, 300),
    location: [event.venue?.name, event.venue?.building].filter(Boolean).join(', '),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export async function shareEvent(event) {
  const url = `${window.location.origin}/events/detail.html?id=${event.id}`;
  const shareData = {
    title: event.title,
    text: event.shortDescription || event.title,
    url,
  };
  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return { method: 'share' };
    } catch { /* fall through */ }
  }
  await navigator.clipboard.writeText(url);
  return { method: 'clipboard' };
}
