// Splits events into per-month bar segments and stacks overlapping ones.
//
// An event is { id, calendarId, title, start, end }, where start and end are
// 'YYYY-MM-DD' keys and end is the last day the event covers (inclusive).
import { toKey } from './dates.js';

// Returns the segments of `events` that fall within `month` (from buildYear).
export function layoutMonth(month, events) {
  const first = toKey(month.year, month.month, 1);
  const last = toKey(month.year, month.month, month.length);

  // Earliest first, then longest first, so long events take the top lanes.
  // Date keys sort correctly as plain strings.
  const visible = events
    .filter((event) => event.start <= last && event.end >= first)
    .sort(
      (a, b) =>
        a.start.localeCompare(b.start) ||
        b.end.localeCompare(a.end) ||
        a.title.localeCompare(b.title),
    );

  const laneEnds = []; // last day used in each lane
  return visible.map((event) => {
    const continuesBefore = event.start < first;
    const continuesAfter = event.end > last;
    const startDay = continuesBefore ? 1 : Number(event.start.slice(8));
    const endDay = continuesAfter ? month.length : Number(event.end.slice(8));

    let lane = laneEnds.findIndex((used) => used < startDay);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = endDay;

    return {
      event,
      lane,
      column: month.offset + startDay - 1,
      span: endDay - startDay + 1,
      continuesBefore,
      continuesAfter,
    };
  });
}
