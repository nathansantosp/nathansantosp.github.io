/*
 * A especificação de um elemento, lida do código: a etiqueta do hero em spec
 * (hero-spec.ts, D136) e a da faixa do processo (ink-band.ts, D305).
 */
import { parseColor } from './xray-analysis';

const px = (value: string) => Math.round(Number.parseFloat(value));

/** "rgba(243, 243, 255, 0.64)" → "#F3F3FF 64%". */
export function colorLabel(value: string): string {
  const [r, g, b, a] = parseColor(value);
  const hex = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  return a < 1 ? `${hex} ${Math.round(a * 100)}%` : hex;
}

/** Tracking em em, como nos tokens: "-19.7px" em 493px → "−0.04em". */
function tracking(style: CSSStyleDeclaration): string {
  const size = Number.parseFloat(style.fontSize);
  const spacing = Number.parseFloat(style.letterSpacing);
  if (!size || !Number.isFinite(spacing)) return '0em';
  const em = Math.round((spacing / size) * 100) / 100;
  return `${em}em`.replace('-', '−');
}

/**
 * A especificação de um elemento, no mesmo formato para todos: o nome do estilo
 * (--spec-name, declarado no componente junto da regra que aplica o estilo) ·
 * tamanho/entrelinha · peso · tracking · cor e, quando não é o começo, o
 * alinhamento. A curta (celular, janela pequena) fica com o nome e o tamanho.
 */
export function specOf(element: HTMLElement): { full: string; short: string } {
  const style = getComputedStyle(element);
  const name = style.getPropertyValue('--spec-name').trim() || 'p';
  const size = `${px(style.fontSize)}/${px(style.lineHeight)}`;
  // Texto só em contorno (o "404", D245): a espessura e a cor do traço no lugar da cor.
  const stroke = Number.parseFloat(style.getPropertyValue('-webkit-text-stroke-width'));
  const color =
    stroke > 0 && parseColor(style.color)[3] === 0
      ? `stroke ${Math.round(stroke)} ${colorLabel(style.getPropertyValue('-webkit-text-stroke-color'))}`
      : colorLabel(style.color);
  const parts = [name, size, style.fontWeight, tracking(style), color];
  if (style.textAlign === 'end' || style.textAlign === 'right') parts.push('end');
  return { full: parts.join(' · '), short: `${name} · ${size}` };
}
