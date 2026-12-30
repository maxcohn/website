// Pure date helpers. No DOM and no calendar backend, so any host can reuse them.
// Months are 0-based (0 = January), matching the built-in Date.
// UTC keeps these calculations independent of time zones and DST.
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

// 0 = Sunday ... 6 = Saturday.
export function weekdayOf(year, month, day) {
  return new Date(Date.UTC(year, month, day)).getUTCDay();
}

// 'YYYY-MM-DD'
export function toKey(year, month, day) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

// The key for a Date's day in the viewer's time zone.
export function dateToKey(date) {
  return toKey(date.getFullYear(), date.getMonth(), date.getDate());
}
