/*
 * O desenho das letras de um texto (sem o respiro da fonte), em px, na fonte e no
 * tamanho do elemento: as linhas do grid em volta do nome (grid-background.ts) e a
 * caixa dele em spec (hero-spec.ts) saem daqui, então caem no mesmo lugar (D287).
 *
 * O measureText arredonda para fora: ao px até 256px e a 1/64 do tamanho acima
 * disso (no "404", 13px). Por isso mede em vários tamanhos pequenos e fica com o
 * menor valor de cada lado, que é o mais perto do desenho.
 */
const SIZES = [256, 251, 239, 227, 211, 199];

let pen: CanvasRenderingContext2D | null = null;

export interface GlyphInk {
  /** Do ponto de origem do texto até cada lado do desenho, com o contorno. */
  left: number;
  right: number;
  /** Da linha de base até o topo e o pé do desenho, com o contorno. */
  ascent: number;
  descent: number;
}

export function glyphInk(text: string, style: CSSStyleDeclaration): GlyphInk | null {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return null;
  const size = Number.parseFloat(style.fontSize);
  // O texto em contorno (o "404"): metade do traço passa da letra.
  const stroke = Number.parseFloat(style.getPropertyValue('-webkit-text-stroke-width')) / 2 || 0;
  const ink = { left: Infinity, right: Infinity, ascent: Infinity, descent: Infinity };
  for (const probe of SIZES) {
    pen.font = `${style.fontStyle} ${style.fontWeight} ${probe}px ${style.fontFamily}`;
    const metrics = pen.measureText(text);
    const scale = size / probe;
    ink.left = Math.min(ink.left, metrics.actualBoundingBoxLeft * scale + stroke);
    ink.right = Math.min(ink.right, metrics.actualBoundingBoxRight * scale + stroke);
    ink.ascent = Math.min(ink.ascent, metrics.actualBoundingBoxAscent * scale + stroke);
    ink.descent = Math.min(ink.descent, metrics.actualBoundingBoxDescent * scale + stroke);
  }
  return ink;
}

/** Da borda de cima da linha de texto (a do Range) até a linha de base. */
export function fontAscent(style: CSSStyleDeclaration): number {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return 0;
  pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return pen.measureText('n').fontBoundingBoxAscent;
}
