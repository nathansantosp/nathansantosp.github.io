/*
 * Raio-x da foto do Sobre (4c-2, D19, D109): fora da lente, a foto em P/B (CSS,
 * existe sem JavaScript); dentro da lente de vidro (Lens.astro, opaca), a mesma
 * foto colorida com um halftone leve por cima (D157: a foto em --xray-photo-base,
 * os pontos em --xray-dots-opacity), gerada aqui num canvas, sem imagem extra (D16).
 *
 * Halftone: uma grade de pontos a cada --xray-halftone (4px), com as fileiras
 * deslocadas meio passo (como na impressão; a grade vem de halftone.ts, a
 * mesma do teste do fundo da hero, D143). A lente tem o tamanho da do hero
 * (D122).
 * Cada ponto tem a cor média da área dele na foto (a foto reduzida a uma
 * célula por ponto, num canvas pequeno, clareada nos tons escuros) e o raio
 * cresce com a luz da área, com um mínimo. O
 * que é mais escuro que o fundo da página (--color-bg) não ganha ponto: o fundo
 * da foto, mais escuro e azulado que o #111111, some dentro da lente. Fora
 * dela, o mesmo fundo fica no #111111 pelo mix-blend-mode: lighten do CSS
 * (About.astro).
 *
 * Custo: o desenho roda uma vez, num momento livre depois de a foto
 * decodificar, e de novo só quando o tamanho da foto muda (ResizeObserver da
 * lente); nada por quadro além dos dois transforms da lente.
 */
import { canvasContext, forEachDot, halftonePitch, lattice } from './halftone';
import { setupLens } from './lens';
import { decoded, idle, parseColor } from './xray-analysis';

/** Posição do object-position ("50% 30%") em frações. */
function position(value: string): [number, number] {
  const [x = '50%', y = '50%'] = value.split(' ');
  const fraction = (part: string) => (part.endsWith('%') ? Number.parseFloat(part) / 100 : 0.5);
  return [fraction(x), fraction(y)];
}

/** Um token numérico (0 a 1) do anfitrião; o padrão se faltar. */
function numberToken(style: CSSStyleDeclaration, name: string, fallback: number): number {
  const value = Number.parseFloat(style.getPropertyValue(name));
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

const luma = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/**
 * A foto que a página escolheu no srcset, sem o srcset: o naturalWidth dela é o
 * do arquivo (o da foto com srcset é corrigido pela densidade, e o drawImage
 * recorta em pixels do arquivo). Vem do cache, sem pedido novo.
 */
async function plain(image: HTMLImageElement): Promise<HTMLImageElement> {
  const source = new Image();
  source.src = image.currentSrc || image.src;
  await decoded(source);
  return source;
}

/**
 * Desenha o halftone no canvas, no tamanho do anfitrião. A foto é a da página
 * (para o object-position) e a fonte é a mesma foto sem srcset. Devolve o
 * tempo em ms.
 */
export function drawHalftone(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  host: HTMLElement,
  source: HTMLImageElement = image,
): number {
  const start = performance.now();
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height || !source.naturalWidth) return 0;
  const style = getComputedStyle(host);
  const pitch = halftonePitch(style);
  // O fundo do anfitrião é o da página (--color-bg): a luz conta a partir dele.
  const [bgR, bgG, bgB, bgA] = parseColor(style.backgroundColor);
  const floor = bgA > 0 ? luma(bgR, bgG, bgB) : 0;
  const imageStyle = getComputedStyle(image);
  const [px, py] = position(imageStyle.objectPosition);

  // D157: a foto colorida por baixo (--xray-photo-base) e os pontos por cima, com
  // menos peso (--xray-dots-opacity): o rosto continua reconhecível.
  const base = numberToken(style, '--xray-photo-base', 0);
  const dots = numberToken(style, '--xray-dots-opacity', 1);

  const context = canvasContext(canvas, width, height);
  if (!context) return 0;

  // object-fit: cover, com o object-position da foto.
  const scale = Math.max(width / source.naturalWidth, height / source.naturalHeight);
  const drawnW = source.naturalWidth * scale;
  const drawnH = source.naturalHeight * scale;
  const offsetX = (width - drawnW) * px;
  const offsetY = (height - drawnH) * py;

  // Uma célula por ponto: a foto reduzida dá a cor média de cada uma.
  const grid = lattice(width, height, pitch);
  const { rowHeight, cols, rows } = grid;
  const sample = document.createElement('canvas');
  sample.width = cols;
  sample.height = rows;
  const sampleContext = sample.getContext('2d', { willReadFrequently: true });
  if (!sampleContext) return 0;
  sampleContext.imageSmoothingQuality = 'high';
  sampleContext.drawImage(
    source,
    -offsetX / scale,
    -offsetY / scale,
    (cols * pitch) / scale,
    (rows * rowHeight) / scale,
    0,
    0,
    cols,
    rows,
  );
  const data = sampleContext.getImageData(0, 0, cols, rows).data;

  if (base > 0) {
    // A foto sobre o fundo da página, clareando só (lighten, como o .xray-mono
    // fora da lente): o fundo da foto, mais escuro, some no fundo.
    context.fillStyle = style.backgroundColor;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighten';
    context.globalAlpha = base;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, offsetX, offsetY, drawnW, drawnH);
    context.globalCompositeOperation = 'source-over';
  }
  context.globalAlpha = dots;

  const maxRadius = pitch * 0.6;
  forEachDot(grid, (x, y, col, row) => {
    const p = (row * cols + col) * 4;
    const r = data[p] ?? 0;
    const g = data[p + 1] ?? 0;
    const b = data[p + 2] ?? 0;
    // A luz acima do fundo da página: o que fica abaixo dele não ganha ponto.
    const lum = luma(r, g, b);
    const light = (lum - floor) / (1 - floor);
    if (light <= 0.02) return;
    // O raio cresce com a luz, com um mínimo: a camiseta escura também aparece.
    const radius = Math.min(maxRadius, (pitch / 2) * (0.3 + 0.9 * Math.sqrt(light)));
    // O ponto cobre só parte da célula: a cor clareia, mais nos tons escuros.
    const gain = Math.min(4, Math.max(1.1, (0.18 + 0.82 * lum) / Math.max(lum, 0.01)));
    context.fillStyle = `rgb(${Math.min(255, r * gain)} ${Math.min(255, g * gain)} ${Math.min(255, b * gain)})`;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  });
  return Math.round((performance.now() - start) * 10) / 10;
}

export function setupPhotoXray(host: HTMLElement): void {
  const image = host.querySelector<HTMLImageElement>('img');
  const lens = host.querySelector<HTMLElement>('[data-lens]');
  const view = lens?.querySelector<HTMLElement>('[data-lens-view]');
  if (!image || !lens || !view) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'xray-photo';
  view.append(canvas);

  const ready = decoded(image);
  let size = '';
  let source: Promise<HTMLImageElement> | null = null;
  let sourceUrl = '';
  let pending = false;

  const draw = () => {
    if (pending) return;
    pending = true;
    void ready
      .then(() => {
        // A foto do srcset muda com o tamanho da tela: a fonte acompanha.
        const url = image.currentSrc || image.src;
        if (!source || url !== sourceUrl) {
          sourceUrl = url;
          source = plain(image);
          size = '';
        }
        return source;
      })
      .then(async (photo) => {
        await idle();
        pending = false;
        const key = `${host.clientWidth}x${host.clientHeight}`;
        if (key === size) return;
        size = key;
        const time = drawHalftone(canvas, image, host, photo);
        host.dataset.xrayMs = String(time);
      })
      .catch(() => {
        pending = false;
      });
  };

  // A lente aparece com o halftone pronto; o desenho repete só quando o tamanho muda.
  setupLens(host, lens, { ready: ready.then(() => idle()), onResize: draw });
}
