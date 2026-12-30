// Wires the toolbar to the grid.
import { toKey } from './core/dates.js';
import { renderYearGrid } from './ui/year-grid.js';
import { sampleSource } from './sources/sample.js';
import { createIcsSource, parseCalendar } from './sources/ics.js';
import { loadImports, saveImports, clearImports } from './storage.js';
import { loadPreferences, savePreferences } from './preferences.js';
import { renderCalendarPicker } from './ui/calendar-picker.js';
import { showEventDetails } from './ui/event-details.js';

const grid = document.getElementById('grid');
const title = document.getElementById('year');
const status = document.getElementById('status');
const fileInput = document.getElementById('files');
const clearButton = document.getElementById('clear');
let year = new Date().getFullYear();
const calendarList = document.getElementById('calendar-list');
const details = document.getElementById('details');
let source = sampleSource;
const preferences = loadPreferences();
// Expanding repeats takes a moment, so remember the last result.
let cache = {};

function load(from, requested) {
  if (cache.source !== from || cache.year !== requested) {
    cache = {
      source: from,
      year: requested,
      data: Promise.all([from.getCalendars(), from.getEvents(requested)]),
    };
  }
  return cache.data;
}

async function draw() {
  const requested = year;
  const from = source;
  title.textContent = requested;
  const [found, events] = await load(from, requested);
  // The year or the data may have changed while we were waiting.
  if (requested !== year || from !== source) return;

  // The user's choices override the source's defaults.
  const calendars = found.map((calendar) => ({
    ...calendar,
    ...preferences[calendar.id],
  }));
  const byId = new Map(calendars.map((calendar) => [calendar.id, calendar]));

  const now = new Date();
  const todayKey = toKey(now.getFullYear(), now.getMonth(), now.getDate());
  renderYearGrid(grid, {
    year,
    todayKey,
    calendars,
    events: events.filter((event) => !byId.get(event.calendarId).hidden),
    onSelect: (event) =>
      showEventDetails(details, event, byId.get(event.calendarId)),
  });
  renderCalendarPicker(calendarList, calendars, (id, change) => {
    updatePreferences([id], change);
  });
}

function updatePreferences(ids, change) {
  for (const id of ids) preferences[id] = { ...preferences[id], ...change };
  savePreferences(preferences);
  draw();
}

async function showAll(visible) {
  const calendars = await source.getCalendars();
  updatePreferences(calendars.map(({ id }) => id), { hidden: !visible });
}

function go(nextYear) {
  year = nextYear;
  draw();
}

// Rebuilds the source from whatever is saved, then redraws.
async function reload(problems = []) {
  const calendars = [];
  for (const { fileName, text } of await loadImports()) {
    calendars.push(parseCalendar(text, fileName));
  }
  source = calendars.length ? createIcsSource(calendars) : sampleSource;
  clearButton.hidden = !calendars.length;
  const summary = calendars.length
    ? `${calendars.length} calendar${calendars.length === 1 ? '' : 's'} imported`
    : 'Showing sample data';
  status.textContent = [summary, ...problems].join('. ');
  await draw();
}

async function importFiles(files) {
  const records = [];
  const problems = [];
  for (const file of files) {
    try {
      const text = await file.text();
      const { id } = parseCalendar(text, file.name);
      records.push({ id, fileName: file.name, text });
    } catch {
      problems.push(`Couldn’t read ${file.name} (expected an .ics file)`);
    }
  }
  try {
    await saveImports(records);
    await reload(problems);
  } catch (error) {
    status.textContent = `Import failed: ${error.message}`;
  }
}

document.getElementById('prev').addEventListener('click', () => go(year - 1));
document.getElementById('next').addEventListener('click', () => go(year + 1));
document
  .getElementById('this-year')
  .addEventListener('click', () => go(new Date().getFullYear()));

document
  .getElementById('import')
  .addEventListener('click', () => fileInput.click());
document.getElementById('show-all').addEventListener('click', () => showAll(true));
document.getElementById('show-none').addEventListener('click', () => showAll(false));

// Clicking the backdrop closes the details.
details.addEventListener('click', (event) => {
  if (event.target === details) details.close();
});

fileInput.addEventListener('change', async () => {
  await importFiles([...fileInput.files]);
  fileInput.value = ''; // so the same files can be picked again
});

// Files can also be dropped anywhere on the page.
document.addEventListener('dragover', (event) => event.preventDefault());
document.addEventListener('drop', (event) => {
  event.preventDefault();
  if (event.dataTransfer.files.length) importFiles([...event.dataTransfer.files]);
});

clearButton.addEventListener('click', async () => {
  if (!confirm('Remove all imported calendars from this browser?')) return;
  await clearImports();
  await reload();
});

reload().catch((error) => {
  status.textContent = `Couldn’t load saved calendars: ${error.message}`;
  draw();
});
