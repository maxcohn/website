// Human-readable dates for the event details.

const DAY = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
const TIME = { hour: 'numeric', minute: '2-digit' };

// Date keys are calendar days, so format them in UTC to avoid shifting.
const day = (key, locale) =>
  new Date(`${key}T00:00:00Z`).toLocaleDateString(locale, { ...DAY, timeZone: 'UTC' });

// `times` is only present on timed events.
export function formatWhen({ start, end, times }, locale) {
  if (times) {
    const moment = (date) => date.toLocaleString(locale, { ...DAY, ...TIME });
    return `${moment(times.from)} – ${moment(times.to)}`;
  }
  return start === end ? day(start, locale) : `${day(start, locale)} – ${day(end, locale)}`;
}
