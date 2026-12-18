/** Medida de token ("1.5rem" ou "24px") em px. */
export function toPx(value: string): number {
  const text = value.trim();
  const number = Number.parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  if (text.endsWith('rem')) {
    return number * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  }
  return number;
}

/** Duração de token ("600ms" ou "2.5s") em ms; `fallback` se não for número. */
export function toMs(value: string, fallback: number): number {
  const text = value.trim();
  const number = Number.parseFloat(text);
  if (!Number.isFinite(number)) return fallback;
  return text.endsWith('ms') ? number : text.endsWith('s') ? number * 1000 : number;
}
