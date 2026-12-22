/*
 * O contorno do ícone de tema (D288). Sol e lua são o mesmo desenho: um arco grande
 * e um arco menor que o fecha. No sol, o menor completa o círculo; a caminho da
 * lua, ele se achata e vira a mordida, enquanto o círculo cresce. Sem DOM: o
 * ThemeToggle.astro usa no build e o theme.ts, na animação.
 */
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
export const round = (value: number) => Math.round(value * 100) / 100;

const SPREAD = (50 * Math.PI) / 180; // meia abertura da mordida
const TOWARD = -Math.PI / 4; // para onde ela olha: em cima, à direita

/** O contorno entre o sol (0) e a lua (1), no viewBox de 24. */
export function themeGlyph(t: number): string {
  const radius = mix(4, 8, t);
  const chord = radius * Math.sin(SPREAD); // meia corda da mordida
  const bend = mix(Math.sin(SPREAD), -0.97, t); // > 0: completa o círculo; < 0: morde
  const point = (angle: number) =>
    `${round(12 + radius * Math.cos(angle))} ${round(12 + radius * Math.sin(angle))}`;
  const start = point(TOWARD + SPREAD);
  const end = point(TOWARD - SPREAD);
  const close =
    Math.abs(bend) < 0.02
      ? `L${start}`
      : `A${round(chord / Math.abs(bend))} ${round(chord / Math.abs(bend))} 0 0 ${bend > 0 ? 1 : 0} ${start}`;
  return `M${start}A${round(radius)} ${round(radius)} 0 1 1 ${end}${close}Z`;
}
