// Per-calendar display choices: { [calendarId]: { hidden, color } }.

const KEY = 'linear-calendar:calendars';

export function loadPreferences() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export function savePreferences(preferences) {
  localStorage.setItem(KEY, JSON.stringify(preferences));
}
