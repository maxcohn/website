// Made-up events, shown until something is imported.
//
// Every event source provides these two methods, so the app doesn't care
// where the data comes from:
//   getCalendars() -> Promise of [{ id, name, color }]
//   getEvents(year) -> Promise of events (see core/event-layout.js) that
//                      overlap that year

const CALENDARS = [
  { id: 'personal', name: 'Personal', color: '#1a73e8' },
  { id: 'travel', name: 'Travel', color: '#188038' },
  { id: 'birthdays', name: 'Birthdays', color: '#a142f4' },
];

// [calendarId, title, start 'MM-DD', end 'MM-DD', other event fields]
const TEMPLATE = [
  ['travel', 'Ski trip', '01-15', '01-19'],
  ['birthdays', 'Alex\'s birthday', '02-09', '02-09'],
  ['travel', 'Lisbon', '03-27', '04-06'],
  ['personal', 'Conference', '05-11', '05-13', {
    location: 'Convention center',
    description: 'Badge pickup opens at 8.',
  }],
  ['travel', 'Summer vacation', '07-03', '07-17'],
  ['personal', 'House guests', '07-10', '07-14'],
  ['birthdays', 'Sam\'s birthday', '07-12', '07-12'],
  ['personal', 'Moving week', '09-07', '09-12'],
  ['birthdays', 'Robin\'s birthday', '10-31', '10-31'],
];

export const sampleSource = {
  async getCalendars() {
    return CALENDARS;
  },

  async getEvents(year) {
    const events = TEMPLATE.map(([calendarId, title, start, end, extra], index) => ({
      id: `${year}-${index}`,
      calendarId,
      title,
      start: `${year}-${start}`,
      end: `${year}-${end}`,
      ...extra,
    }));
    events.push({
      id: `${year}-holidays`,
      calendarId: 'travel',
      title: 'Holidays with family',
      start: `${year}-12-23`,
      end: `${year + 1}-01-02`,
    });
    return events;
  },
};
