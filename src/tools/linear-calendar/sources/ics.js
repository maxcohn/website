// Event source backed by .ics files, as exported by Google Calendar, Apple
// Calendar, Outlook and others.
//
// Only events that matter at year scale are returned: all-day events, and
// timed events that run past midnight into another day.
import ICAL from '../vendor/ical.js/ical.js';
import { toKey } from '../core/dates.js';

const PALETTE = [
  '#1a73e8', '#188038', '#a142f4', '#d93025', '#b06000',
  '#007b83', '#c5221f', '#3f51b5', '#8d6e63', '#c2185b',
];

// Guards against a broken or absurdly frequent repeat rule.
const MAX_OCCURRENCES = 50000;

// All-day dates have no time zone, so read their fields directly. Timed events
// are shown on the viewer's local date.
function startKey(time) {
  if (time.isDate) return toKey(time.year, time.month - 1, time.day);
  return localKey(time.toJSDate());
}

// The last day covered. In .ics files the end is exclusive.
function endKey(start, end) {
  if (end.compare(start) <= 0) return startKey(start);
  if (end.isDate) {
    const last = end.clone();
    last.day -= 1;
    return startKey(last);
  }
  return localKey(new Date(end.toJSDate().getTime() - 1));
}

function localKey(date) {
  return toKey(date.getFullYear(), date.getMonth(), date.getDate());
}

const spansDays = (start, end) =>
  start.isDate || startKey(start) !== endKey(start, end);

const isCancelled = (event) =>
  event.component.getFirstPropertyValue('status') === 'CANCELLED';

// Parses one file into a calendar. Throws if the text isn't valid .ics.
export function parseCalendar(text, fileName) {
  const root = new ICAL.Component(ICAL.parse(text));
  if (root.name !== 'vcalendar') throw new Error('Not a calendar file');

  for (const zone of root.getAllSubcomponents('vtimezone')) {
    ICAL.TimezoneService.register(zone);
  }

  // A repeating event and its edited occurrences share a UID.
  const series = new Map();
  for (const component of root.getAllSubcomponents('vevent')) {
    if (!component.hasProperty('dtstart')) continue;
    const event = new ICAL.Event(component, { exceptions: [] });
    if (!series.has(event.uid)) series.set(event.uid, { masters: [], edits: [] });
    const group = series.get(event.uid);
    (event.isRecurrenceException() ? group.edits : group.masters).push(event);
  }

  const name =
    root.getFirstPropertyValue('x-wr-calname') || fileName.replace(/\.ics$/i, '');
  return { id: `${name}|${fileName}`, name, series: [...series.values()] };
}

// Appends the events from one series that overlap first..last.
function collect({ masters, edits }, calendarId, first, last, out) {
  function add(event, start, end) {
    if (isCancelled(event) || !spansDays(start, end)) return;
    const from = startKey(start);
    const to = endKey(start, end);
    if (from > last || to < first) return;
    out.push({
      id: `${calendarId}|${event.uid}|${from}`,
      calendarId,
      title: event.summary || '(No title)',
      start: from,
      end: to,
      location: event.location || '',
      description: event.description || '',
      ...(!start.isDate && {
        times: { from: start.toJSDate(), to: end.toJSDate() },
      }),
    });
  }

  // Edited occurrences carry their own dates, which may have moved.
  for (const edit of edits) add(edit, edit.startDate, edit.endDate);
  const replaced = new Set(edits.map((edit) => edit.recurrenceId.toUnixTime()));

  for (const master of masters) {
    if (!master.isRecurring()) {
      add(master, master.startDate, master.endDate);
      continue;
    }
    // Skip expanding short timed repeats (weekly meetings and the like).
    if (!spansDays(master.startDate, master.endDate)) continue;

    const iterator = master.iterator();
    for (let count = 0; count < MAX_OCCURRENCES; count++) {
      const occurrence = iterator.next();
      // A day of slack covers time zones ahead of the viewer's.
      if (!occurrence || startKey(occurrence) > last) break;
      if (replaced.has(occurrence.toUnixTime())) continue;
      const end = occurrence.clone();
      end.addDuration(master.duration);
      add(master, occurrence, end);
    }
  }
}

// `calendars` come from parseCalendar.
export function createIcsSource(calendars) {
  const sorted = [...calendars].sort((a, b) => a.name.localeCompare(b.name));
  return {
    async getCalendars() {
      return sorted.map(({ id, name }, index) => ({
        id,
        name,
        color: PALETTE[index % PALETTE.length],
      }));
    },

    async getEvents(year) {
      const events = [];
      for (const calendar of sorted) {
        for (const series of calendar.series) {
          collect(series, calendar.id, `${year}-01-01`, `${year}-12-31`, events);
        }
      }
      return events;
    },
  };
}
