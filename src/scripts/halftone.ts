/*
 * Grade do halftone (4c-2), comum à foto do Sobre (photo-xray.ts) e ao halftone do
 * fundo da hero (hero-halftone.ts, D143): um ponto a cada --xray-halftone, com
 * as fileiras deslocadas meio passo (como na impressão), desenhada num canvas.
 */
import { toPx } from './units';

/** Distância entre os pontos (--xray-halftone), em px. */
export const halftonePitch = (style: CSSStyleDeclaration): number =>
  Math.max(2, toPx(style.getPropertyValue('--xray-halftone')) || 8);

/** Altura das fileiras de um padrão hexagonal, em frações do passo. */
const HEX_ROW = 0.866;

export interface Lattice {
  pitch: number;
  rowHeight: number;
  cols: number;
  rows: number;
}

/** A grade que cobre width × height (uma coluna e uma fileira a mais, para as bordas). */
export function lattice(
  width: number,
  height: number,
  pitch: number,
  rowHeight = pitch * HEX_ROW,
): Lattice {
  return {
    pitch,
    rowHeight,
    cols: Math.ceil(width / pitch) + 1,
    rows: Math.ceil(height / rowHeight) + 1,
  };
}

/** Visita o centro de cada ponto; as fileiras ímpares andam meio passo. */
export function forEachDot(
  grid: Lattice,
  visit: (x: number, y: number, col: number, row: number) => void,
): void {
  const { pitch, rowHeight, cols, rows } = grid;
  for (let row = 0; row < rows; row++) {
    const y = row * rowHeight + rowHeight / 2;
    const shift = row % 2 ? pitch / 2 : 0;
    for (let col = 0; col < cols; col++) visit(col * pitch + pitch / 2 + shift, y, col, row);
  }
}

/**
 * Prepara o canvas para desenhar em px CSS, na densidade da tela (até 2x), e o
 * limpa. Devolve o contexto. Com readBack, o canvas fica fora da placa de vídeo:
 * para o que é desenhado uma vez e lido de volta (toBlob), é bem mais rápido.
 */
export function canvasContext(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  readBack = false,
): CanvasRenderingContext2D | null {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d', { willReadFrequently: readBack });
  if (!context) return null;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  return context;
}
