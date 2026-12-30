// Draws the year layout into a DOM element.
import { toKey } from '../core/dates.js';
import { layoutMonth } from '../core/event-layout.js';
import { textColorOn } from '../core/color.js';
import { COLUMNS, buildYear } from '../core/year-layout.js';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function cell(className, text) {
  const el = document.createElement('div');
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

const isWeekend = (column) => column % 7 === 0 || column % 7 === 6;

function headerRow(columns) {
  const row = cell('row header');
  row.append(cell('month-label'));
  for (let column = 0; column < columns; column++) {
    const weekend = isWeekend(column) ? ' weekend' : '';
    row.append(cell('weekday' + weekend, WEEKDAYS[column % 7]));
  }
  return row;
}

// Grid column 1 is the month label, so day column 0 is grid column 2.
const gridColumn = (column) => column + 2;

function eventBar({ event, lane, column, span, continuesBefore, continuesAfter }, color, onSelect) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'event';
  el.textContent = event.title;
  el.addEventListener('click', () => onSelect(event));
  if (continuesBefore) el.classList.add('continues-before');
  if (continuesAfter) el.classList.add('continues-after');
  el.style.gridColumn = `${gridColumn(column)} / span ${span}`;
  el.style.setProperty('--lane', lane);
  el.style.setProperty('--color', color);
  el.style.setProperty('--text-on-color', textColorOn(color));
  el.title = event.start === event.end
    ? `${event.title}\n${event.start}`
    : `${event.title}\n${event.start} to ${event.end}`;
  return el;
}

function monthRow(month, columns, todayKey, events, colors, onSelect) {
  const row = cell('row month');
  row.append(cell('month-label', MONTHS[month.month]));

  for (let column = 0; column < columns; column++) {
    const day = column - month.offset + 1;
    const inMonth = day >= 1 && day <= month.length;
    const el = cell(inMonth ? 'day' : 'blank', inMonth ? day : undefined);
    if (isWeekend(column)) el.classList.add('weekend');
    if (inMonth) {
      el.dataset.date = toKey(month.year, month.month, day);
      if (el.dataset.date === todayKey) el.classList.add('today');
    }
    el.style.gridColumn = gridColumn(column);
    row.append(el);
  }

  for (const segment of layoutMonth(month, events)) {
    const color = colors.get(segment.event.calendarId);
    row.append(eventBar(segment, color, onSelect));
  }
  return row;
}

export function renderYearGrid(container, { year, todayKey, calendars, events, onSelect }) {
  const colors = new Map(calendars.map(({ id, color }) => [id, color]));
  container.style.setProperty('--columns', COLUMNS);
  container.replaceChildren(
    headerRow(COLUMNS),
    ...buildYear(year).map((month) =>
      monthRow(month, COLUMNS, todayKey, events, colors, onSelect),
    ),
  );
}
