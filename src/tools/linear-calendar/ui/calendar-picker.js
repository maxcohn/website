// The list of calendars, each with a visibility checkbox and a color.

// onChange(calendarId, { hidden } or { color })
export function renderCalendarPicker(list, calendars, onChange) {
  list.replaceChildren(
    ...calendars.map(({ id, name, color, hidden }) => {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = !hidden;
      checkbox.addEventListener('change', () =>
        onChange(id, { hidden: !checkbox.checked }),
      );

      const label = document.createElement('label');
      label.append(checkbox, name);

      const swatch = document.createElement('input');
      swatch.type = 'color';
      swatch.value = color;
      swatch.setAttribute('aria-label', `Color for ${name}`);
      swatch.addEventListener('change', () => onChange(id, { color: swatch.value }));

      const item = document.createElement('li');
      item.append(label, swatch);
      return item;
    }),
  );
}
