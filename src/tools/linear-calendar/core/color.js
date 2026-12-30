// Picks readable text for a '#rrggbb' background.
export function textColorOn(background) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(background.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // The crossover where dark text starts to contrast better than white.
  return luminance > 0.3 ? '#202124' : '#ffffff';
}
