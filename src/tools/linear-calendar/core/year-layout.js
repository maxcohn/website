// Describes where each day of a year sits in a weekday-aligned grid.
import { daysInMonth, weekdayOf } from './dates.js';

// Widest possible row: a 31-day month that starts on Saturday (6 + 31).
export const COLUMNS = 37;

// offset is the column (0-based) holding the 1st. Columns start on Sunday.
export function buildYear(year) {
  return Array.from({ length: 12 }, (_, month) => ({
    year,
    month,
    offset: weekdayOf(year, month, 1),
    length: daysInMonth(year, month),
  }));
}
