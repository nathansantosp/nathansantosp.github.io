/*
 * Raio-x provisório das capas da timeline (4c-2, D16, D109, D122): enquanto
 * Nathan não gera a imagem manual de cada capa (campo xray em src/data/home.ts),
 * o lado raio-x do slider de comparação sai da própria imagem, em tempo de
 * execução, como uma planta ("blueprint") em P/B:
 *
 *   - A imagem reduzida a EDGE_WIDTH px de largura, em luminância, passa por um
 *     filtro de Sobel; a força da borda vira a opacidade do contorno (abaixo de
 *     EDGE_FLOOR, nada).
 *   - drawBlueprint pinta, num canvas do tamanho da imagem reduzida: o fundo da
 *     página, um eco bem fraco da imagem (--xray-image-brightness), os
 *     contornos (--color-xray-edge) e uma grade de construção quadrada
 *     alinhada à arte (--xray-grid-columns módulos na largura, --color-xray-grid).
 *
 * Custo: uma vez por imagem (cache), em momentos livres (requestIdleCallback)
 * depois de a imagem decodificar, nunca no scroll. A redução da imagem grande
 * roda fora da thread principal (createImageBitmap com resize). O Sobel roda em
 * SOBEL_BANDS faixas, cada uma num momento livre. O tempo de cada etapa fica em
 * ms (Analysis.steps).
 *
 * As funções de apoio (parseColor, idle, decoded) servem também ao halftone da
 * foto do Sobre (photo-xray.ts).
 */

/** Largura da imagem reduzida para os contornos (px). */
const EDGE_WIDTH = 960;
/** Força mínima da borda (0 a 255) para virar contorno. */
const EDGE_FLOOR = 40;
/** Em quantas faixas o Sobel roda (uma por momento livre). */
const SOBEL_BANDS = 4;

export interface Analysis {
  /** Largura e altura da imagem reduzida e a força da borda de cada pixel. */
  edgeWidth: number;
  edgeHeight: number;
  edges: Uint8Array;
  /** Luminância da imagem reduzida (0 a 255): o eco da imagem na planta. */
  luma: Uint8Array;
  /** Tempo de cada etapa da análise, em ms (ler a imagem e cada faixa do Sobel). */
  steps: number[];
}

/** "rgb(243, 243, 255)", "rgba(…, 0.64)" ou "color(srgb 0.95 0.95 1 / 0.64)" em [r, g, b, a]. */
export function parseColor(value: string): [number, number, number, number] {
  const srgb = value.startsWith('color(');
  const parts =
    (srgb ? value.replace(/^color\(\s*[\w-]+/, '') : value).match(/[\d.]+/g)?.map(Number) ?? [];
  const scale = srgb ? 255 : 1;
  const [r = 0, g = 0, b = 0] = parts.map((n) => n * scale);
  return [Math.round(r), Math.round(g), Math.round(b), parts[3] ?? 1];
}

/** Espera um momento livre do navegador (ou um quadro, onde não há requestIdleCallback). */
export function idle(timeout = 1200): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout });
    } else {
      setTimeout(resolve, 32);
    }
  });
}

/** A imagem pronta para desenhar (carregada e decodificada). */
export async function decoded(image: HTMLImageElement): Promise<void> {
  if (!image.complete || !image.naturalWidth) {
    await new Promise<void>((resolve, reject) => {
      image.addEventListener('load', () => resolve(), { once: true });
      image.addEventListener('error', () => reject(new Error('imagem')), { once: true });
    });
  }
  await image.decode?.().catch(() => undefined);
}

async function run(image: HTMLImageElement): Promise<Analysis> {
  const steps: number[] = [];
  let start = performance.now();
  const pause = async () => {
    steps.push(Math.round((performance.now() - start) * 10) / 10);
    await idle();
    start = performance.now();
  };
  const naturalW = image.naturalWidth;
  const naturalH = image.naturalHeight;
  const w = Math.max(1, Math.min(EDGE_WIDTH, naturalW));
  const h = Math.max(1, Math.round((w * naturalH) / naturalW));

  // A redução da imagem grande roda fora da thread principal, onde há
  // createImageBitmap com resize (Chromium, Firefox, Safari 17+). Sem ele, o
  // drawImage reduz aqui mesmo.
  let source: CanvasImageSource = image;
  let bitmap: ImageBitmap | null = null;
  if (typeof window.createImageBitmap === 'function') {
    bitmap = await window
      .createImageBitmap(image, { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' })
      .catch(() => null);
    if (bitmap) source = bitmap;
  }
  start = performance.now();

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('canvas');
  context.drawImage(source, 0, 0, w, h);
  bitmap?.close();
  const data = context.getImageData(0, 0, w, h).data;

  // Luminância (0 a 255, inteira: 54/183/19 em 256 avos, a mesma de Rec. 709).
  const luma = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
    luma[i] = (54 * data[p]! + 183 * data[p + 1]! + 19 * data[p + 2]!) >> 8;
  }
  await pause();

  // Sobel: a força da borda em cada pixel (a moldura de 1px fica em 0). A
  // comparação com o piso é feita no quadrado, sem raiz para o que fica abaixo.
  const edges = new Uint8Array(w * h);
  const floor = (EDGE_FLOOR * 4) ** 2;
  const sobel = (from: number, to: number) => {
    for (let y = from; y < to; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        const tl = luma[i - w - 1]!;
        const tr = luma[i - w + 1]!;
        const bl = luma[i + w - 1]!;
        const br = luma[i + w + 1]!;
        const gx = tr + 2 * luma[i + 1]! + br - tl - 2 * luma[i - 1]! - bl;
        const gy = bl + 2 * luma[i + w]! + br - tl - 2 * luma[i - w]! - tr;
        const square = gx * gx + gy * gy;
        if (square < floor) continue;
        edges[i] = Math.min(255, (Math.sqrt(square) / 4 - EDGE_FLOOR) * 3 + 64);
      }
    }
  };
  const band = Math.ceil((h - 2) / SOBEL_BANDS);
  for (let from = 1; from < h - 1; from += band) {
    sobel(from, Math.min(h - 1, from + band));
    if (from + band < h - 1) await pause();
  }

  return {
    edgeWidth: w,
    edgeHeight: h,
    edges,
    luma,
    steps: [...steps, Math.round((performance.now() - start) * 10) / 10],
  };
}

const cache = new WeakMap<HTMLImageElement, Promise<Analysis>>();

/** Analisa a imagem uma vez (cache): espera ela decodificar e um momento livre. */
export function analyze(image: HTMLImageElement): Promise<Analysis> {
  let result = cache.get(image);
  if (!result) {
    result = decoded(image)
      .then(() => idle())
      .then(() => run(image));
    cache.set(image, result);
  }
  return result;
}

export interface BlueprintColors {
  /** Fundo (o da página). */
  background: string;
  /** Contornos. */
  edge: string;
  /** Grade de construção. */
  grid: string;
  /** Brilho do eco da imagem sobre o fundo (0 a 1). */
  brightness: number;
  /** Módulos da grade na largura da arte. */
  columns: number;
}

/**
 * Pinta a planta num canvas do tamanho da imagem reduzida: o fundo, o eco
 * fraco da imagem, os contornos e a grade quadrada por cima. O canvas é
 * mostrado com object-fit: cover, como a capa (mesma proporção). Devolve o
 * tempo em ms.
 */
export function drawBlueprint(
  canvas: HTMLCanvasElement,
  analysis: Analysis,
  colors: BlueprintColors,
): number {
  const start = performance.now();
  const { edgeWidth: w, edgeHeight: h, edges, luma } = analysis;
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) return 0;
  const [br, bg, bb] = parseColor(colors.background);
  const [er, eg, eb, ea] = parseColor(colors.edge);
  // No fundo claro (D288), o eco escurece o papel onde a arte é escura.
  const light = br + bg + bb > 382;
  const image = context.createImageData(w, h);
  const out = image.data;
  for (let i = 0, p = 0; i < edges.length; i++, p += 4) {
    const echo = ((luma[i] ?? 0) - (light ? 255 : 0)) * colors.brightness;
    const r = br + echo;
    const g = bg + echo;
    const b = bb + echo;
    const k = ((edges[i] ?? 0) * ea) / 255;
    out[p] = r + (er - r) * k;
    out[p + 1] = g + (eg - g) * k;
    out[p + 2] = b + (eb - b) * k;
    out[p + 3] = 255;
  }
  context.putImageData(image, 0, 0);

  // Grade quadrada alinhada à arte, de 1px, por cima.
  const [gr, gg, gb, ga] = parseColor(colors.grid);
  context.fillStyle = `rgb(${gr} ${gg} ${gb} / ${ga})`;
  const module = w / Math.max(1, colors.columns);
  for (let x = module; x < w - 0.5; x += module) context.fillRect(Math.round(x), 0, 1, h);
  for (let y = module; y < h - 0.5; y += module) context.fillRect(0, Math.round(y), w, 1);
  return Math.round((performance.now() - start) * 10) / 10;
}
