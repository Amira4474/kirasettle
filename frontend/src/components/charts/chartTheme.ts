/**
 * Chart colours. SVG attributes need real colour values, so these mirror the
 * Tailwind tokens in index.css.
 *
 * The single series uses the brand teal (validated: inside the lightness band,
 * above the chroma floor, >= 3:1 contrast on white). Charts here are all
 * single-series, so there is no legend box: the card title names the series.
 */
export const chartTheme = {
  series: '#0d9488', // brand-600
  seriesHover: '#0f766e', // brand-700: the hovered bar "lifts"
  grid: '#e2e8f0', // slate-200: one step off the surface, recessive
  axisText: '#64748b', // slate-500: text tokens, never the series colour
}
