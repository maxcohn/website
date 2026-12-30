// Fills and opens the dialog for one event.
import { formatWhen } from '../core/format.js';

// Descriptions often contain HTML. Keep only the text; a parsed document
// never runs scripts or loads anything.
function plainText(html) {
  const withBreaks = html.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '$&\n');
  return new DOMParser().parseFromString(withBreaks, 'text/html').body.textContent.trim();
}

export function showEventDetails(dialog, event, calendar) {
  const fields = {
    title: event.title,
    when: formatWhen(event),
    calendar: calendar.name,
    location: event.location ?? '',
    description: plainText(event.description ?? ''),
  };
  for (const [name, text] of Object.entries(fields)) {
    const el = dialog.querySelector(`[data-field="${name}"]`);
    el.textContent = text;
    el.hidden = !text;
  }
  dialog.style.setProperty('--color', calendar.color);
  // Clicking the backdrop closes the dialog.
  dialog.onclick = ({ target }) => {
    if (target === dialog) dialog.close();
  };
  dialog.showModal();
}
