// Event times are typed by admins in India, so they mean the same moment for every visitor.
const ZONE = 'Asia/Kolkata';

export function toDate(value) {
  if (!value) return null;
  return new Date(value.length === 10 ? `${value}T00:00:00+05:30` : `${value}:00+05:30`);
}

export function statusOf(event, now = Date.now()) {
  const start = toDate(event.startAt)?.getTime();
  if (!start) return 'upcoming';
  const end = toDate(event.endAt)?.getTime() ?? start + 24 * 3600 * 1000;
  if (now < start) return 'upcoming';
  return now <= end ? 'live' : 'past';
}

/**
 * The timer of an event. It counts to the moment the admin picked, or else to the start of the event.
 * `home` says where the home page shows it on its own: '' (only inside the cover card), 'events' or 'top'.
 */
export function timerOf(event, now = Date.now()) {
  const { on = true, endAt = '', title = '', home = '' } = event.timer ?? {};
  const end = toDate(endAt || event.startAt)?.getTime() ?? null;
  return { on, home, end, own: Boolean(endAt), title: title || (endAt ? 'Time left' : ''), running: on && end !== null && now < end };
}

/** Which sign-up buttons are open. Both close by themselves once the event is over. */
export function opensNow(event) {
  const over = statusOf(event) === 'past';
  return {
    register: !over && event.registerOpen !== false && Boolean(event.registerUrl),
    final: !over && event.finalOpen !== false && Boolean(event.finalUrl),
  };
}

/** The website an event has of its own, if the admin chose that over the built-in page. */
export const ownSiteOf = (event) => (event.ownSite && event.website) || '';

/** Where a click on an event leads. */
export const linkTo = (event) => ownSiteOf(event) || `/${event.slug}`;

/** Dark text on light colours, white text on dark ones. */
function inkFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 130 ? '#02093d' : '#ffffff';
}

/** Recolours everything inside an element with the event's own two colours. */
export const eventColors = ({ theme }) => ({
  '--color-primary': theme.accent, '--color-yellow': theme.second, '--ink': inkFor(theme.accent), '--ink-2': inkFor(theme.second),
});

const format = (date, options) => new Intl.DateTimeFormat('en-IN', { timeZone: ZONE, ...options }).format(date);

export function dateLabel(event) {
  if (event.dateText) return event.dateText;
  const start = toDate(event.startAt);
  if (!start) return 'Date to be announced';
  const day = { day: 'numeric', month: 'short', year: 'numeric' };
  const end = toDate(event.endAt);
  const from = format(start, day);
  const to = end && format(end, day);
  return to && to !== from ? `${from} to ${to}` : from;
}

/** "Sat, 25 Apr" */
export const shortDate = (value) => (value ? format(toDate(value), { weekday: 'short', day: 'numeric', month: 'short' }) : '');

export const longDate = (value) => (value ? format(toDate(value), { day: 'numeric', month: 'long', year: 'numeric' }) : '');

/** Upcoming and live events soonest first, past events newest first. */
export function sortEvents(events) {
  const time = (e) => toDate(e.startAt)?.getTime() ?? Infinity;
  const withStatus = events.map((event) => ({ event, status: statusOf(event) }));
  const pick = (names) => withStatus.filter((x) => names.includes(x.status)).map((x) => x.event);
  return {
    current: pick(['live', 'upcoming']).sort((a, b) => time(a) - time(b)),
    past: pick(['past']).sort((a, b) => time(b) - time(a)),
  };
}
