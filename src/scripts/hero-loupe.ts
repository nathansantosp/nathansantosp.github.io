/*
 * Lupa do hero em spec (D125, D136; hero-spec.ts). Sugestão de técnica. Ligada,
 * só no Chromium, com o mouse ou com o dedo (D141; quem decide e move é o
 * hero-spec.ts).
 *
 * O ponteiro é o ponto de maior zoom (--hero-loupe-zoom) e o zoom cai suave até
 * o normal na borda (--hero-loupe-radius): um olho de peixe. A lupa tem duas
 * camadas (D146, D148, D153), de baixo para cima:
 *   1. O halftone: uma cópia aria-hidden da camada de pontos, num zoom uniforme
 *      bem sutil (--hero-loupe-zoom-back), sem filtro. Na borda esfumada, onde
 *      a lupa se mistura com o hero, a diferença para o zoom 1 é de poucos px
 *      numa textura de pontos de 16%: não se vê.
 *   2. Um canvas na densidade da tela, com tudo o mais em vetor e o
 *      anti-aliasing do próprio canvas:
 *      - as linhas do grid (D148), a 100% (D139), no olho do fundo (o zoom
 *        sutil): a posição de cada linha vem do grid real, lida só quando ele é
 *        redesenhado (grid-bg:drawn);
 *      - o texto do hero (D153), no olho do texto (o zoom inteiro): a forma de
 *        cada letra vem da própria Titillium Web (src/data/hero-glyphs.json,
 *        gerado por scripts/hero-glyphs.mjs e carregado só quando a lupa é
 *        criada); o lugar de cada letra, a cor, o tamanho e o peso vêm do texto
 *        real, lidos só no resize;
 *      - as caixas azuis e as etiquetas do spec, também em vetor, com a
 *        opacidade do crossfade (a da caixa na camada spec).
 *     Cada contorno vira uma polilinha (curvas com erro de até TOLERANCE px,
 *     retas em passos de até STEP px), deformada ponto a ponto pela conta do
 *     olho de peixe ao contrário (eyeRatios). A saída pelo scroll (o nome pelas
 *     laterais, a chamada e o local subindo e sumindo) vem do progresso das
 *     próprias animações do CSS (Web Animations), sem medir nada.
 * A janela mostra só o círculo, com a borda esfumada (máscara no CSS), onde o
 * zoom já é 1 e o vetor coincide com o hero de baixo. warm() desenha a lupa uma
 * vez, quase transparente, num momento livre: o primeiro hover não paga a
 * montagem das camadas.
 *
 * Desempenho: um requestAnimationFrame por quadro, só quando algo muda (o
 * ponteiro, o scroll ou o crossfade do spec), que escreve transform (a janela
 * segue o ponteiro e a cópia dos pontos anda ao contrário) e redesenha o canvas
 * só com o que cruza o círculo. Por quadro, nada de layout: o tamanho e as
 * letras são lidos só no resize, as linhas só quando o grid é redesenhado; a
 * opacidade das caixas do spec é lida do estilo (não do layout).
 */
import { toPx } from './units';
import { parseColor } from './xray-analysis';

export interface HeroLoupe {
  /** Ponto do ponteiro (mouse ou dedo), em px da seção (sem transform). */
  moveTo(x: number, y: number): void;
  show(): void;
  hide(): void;
  /** Desenha a lupa uma vez, quase transparente, para o primeiro hover sair pronto. */
  warm(): void;
  /** Mede de novo e refaz a cópia (chame depois do resize). */
  refresh(): void;
}

/** De onde a lupa lê o que desenha em vetor. */
export interface LoupeSources {
  /** O .hero__grid original: o texto. */
  text: HTMLElement;
  /** A camada spec (hero-spec.ts): as caixas e as etiquetas. */
  spec: HTMLElement;
}

/** Linhas do grid em px da seção: verticais (x) e horizontais (y), cada uma com
 * a borda de cima ou da esquerda da faixa de --line-width. */
interface GridLines {
  xs: number[];
  ys: number[];
  /** As horizontais vão de left a right; as verticais, de 0 a height. */
  left: number;
  right: number;
  height: number;
}

/** Glifos da Titillium Web: caminhos M/L/Q/Z em unidades da fonte, y para cima. */
interface GlyphData {
  upm: number;
  ascent: number;
  glyphs: Record<string, Record<string, string>>;
}

/** Um contorno de glifo: ponto inicial e segmentos (reta: x, y; curva: cx, cy, x, y). */
type Contour = { x: number; y: number; segments: number[][] };

/** A saída pelo scroll: "nathan" pela esquerda, "santos" pela direita, a chamada e o local subindo. */
type Exit = 'left' | 'right' | 'text';

/** Uma forma em polilinhas, em px da seção sem a saída pelo scroll, e a caixa dela. */
interface Shape {
  points: Float32Array;
  /** Índice (em pontos) do começo de cada contorno. */
  starts: number[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Formas desenhadas juntas: a mesma saída, a mesma cor e o mesmo spec. */
interface Batch {
  exit: Exit;
  /** O elemento em spec cuja caixa dá a opacidade (null: o texto, sempre a 100%). */
  spec: HTMLElement | null;
  stroke: number; // 0: preenchido; senão, a espessura do traço
  color: string;
  /** D211: contorno de --line-width por cima do preenchimento (só "nathan" e "santos"). */
  outline: string | null;
  /** Espessura do contorno (px da seção): o --line-width ou o -webkit-text-stroke do texto. */
  outlineWidth: number;
  shapes: Shape[];
}

/** Suaviza de 0 a 1 (smootherstep: primeira e segunda derivadas nulas nas pontas). */
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Zoom em ρ (0 no centro, 1 na borda): o máximo no centro, 1 da borda para fora. */
const zoomAt = (zoom: number, rho: number) =>
  1 + (zoom - 1) * (1 - smoother(Math.min(1, Math.max(0, rho))));

/** Passo máximo (px) das polilinhas: as retas também curvam no olho de peixe. */
const STEP = 4;

/** Erro máximo (px, já com o zoom) entre uma curva da letra e a polilinha dela. */
const TOLERANCE = 0.08;

/** Passos da tabela do olho, do centro à borda. */
const EYE_STEPS = 256;

/**
 * O olho de peixe ao contrário, para desenhar (D148): um ponto da seção a uma
 * distância s do centro (em frações do raio) aparece a s × ratio(s). A conta de
 * ida (o ponto da tela a uma distância v mostra a seção em v / z(v), crescente
 * em v) é invertida aqui, uma vez por zoom.
 */
function eyeRatios(zoom: number): Float32Array {
  const ratios = new Float32Array(EYE_STEPS + 1).fill(1);
  ratios[0] = zoom;
  const fine = EYE_STEPS * 8;
  let j = 1;
  let previousV = 0;
  let previousS = 0;
  for (let i = 1; i <= fine && j <= EYE_STEPS; i += 1) {
    const v = i / fine;
    const s = v / zoomAt(zoom, v);
    while (j <= EYE_STEPS && j / EYE_STEPS <= s) {
      const target = j / EYE_STEPS;
      const t = (target - previousS) / (s - previousS);
      ratios[j] = (previousV + (v - previousV) * t) / target;
      j += 1;
    }
    previousV = v;
    previousS = s;
  }
  return ratios;
}

/** Linhas do grid real da seção, em px dela (leitura de layout: só no redesenho do grid). */
function readGrid(section: HTMLElement, grid: HTMLElement, width: number): GridLines {
  const host = section.getBoundingClientRect();
  const box = grid.getBoundingClientRect();
  const left = box.left - host.left;
  const right = box.right - host.left;
  // As bordas da caixa (por dentro) e as das colunas (por fora), como no CSS.
  const xs = [left, right - width];
  for (const column of grid.querySelectorAll('.grid-bg__col')) {
    const rect = column.getBoundingClientRect();
    if (rect.width === 0) continue; // coluna que sai nesta largura
    xs.push(rect.left - host.left - width, rect.right - host.left);
  }
  const ys = [...grid.querySelectorAll('[data-grid-lines] > .grid-line')].map(
    (line) => line.getBoundingClientRect().top - host.top,
  );
  return { xs, ys, left, right, height: host.height };
}

/** "M10 20L30 40Q…Z" em contornos. */
function parseGlyph(path: string): Contour[] {
  const contours: Contour[] = [];
  let current: Contour | null = null;
  for (const [, command, args] of path.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const values = (args ?? '').trim().split(/\s+/).filter(Boolean).map(Number);
    if (command === 'M') {
      current = { x: values[0] ?? 0, y: values[1] ?? 0, segments: [] };
      contours.push(current);
    } else if (command !== 'Z' && current) {
      current.segments.push(values);
    }
  }
  return contours;
}

/** Junta polilinhas numa forma: retas em passos de STEP, curvas pelo erro de TOLERANCE. */
class ShapeBuilder {
  private points: number[] = [];
  private starts: number[] = [];
  private x = 0;
  private y = 0;

  constructor(private readonly tolerance: number) {}

  moveTo(x: number, y: number) {
    this.starts.push(this.points.length / 2);
    this.points.push(x, y);
    this.x = x;
    this.y = y;
  }

  lineTo(x: number, y: number) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x - this.x, y - this.y) / STEP));
    for (let i = 1; i <= steps; i += 1) {
      this.points.push(this.x + ((x - this.x) * i) / steps, this.y + ((y - this.y) * i) / steps);
    }
    this.x = x;
    this.y = y;
  }

  quadTo(cx: number, cy: number, x: number, y: number) {
    const x0 = this.x;
    const y0 = this.y;
    // Erro da corda de uma quadrática em n trechos: |P0 − 2P1 + P2| / (4n²).
    const bend = Math.hypot(x0 - 2 * cx + x, y0 - 2 * cy + y);
    const length = Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy);
    const steps = Math.max(
      1,
      Math.ceil(length / STEP),
      Math.ceil(Math.sqrt(bend / (4 * this.tolerance))),
    );
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const u = 1 - t;
      this.points.push(
        u * u * x0 + 2 * u * t * cx + t * t * x,
        u * u * y0 + 2 * u * t * cy + t * t * y,
      );
    }
    this.x = x;
    this.y = y;
  }

  /** Retângulo fechado (com cantos arredondados de raio r), no sentido horário. */
  rect(left: number, top: number, width: number, height: number, r = 0) {
    const right = left + width;
    const bottom = top + height;
    const radius = Math.min(r, width / 2, height / 2);
    this.moveTo(left + radius, top);
    this.lineTo(right - radius, top);
    if (radius) this.quadTo(right, top, right, top + radius);
    this.lineTo(right, bottom - radius);
    if (radius) this.quadTo(right, bottom, right - radius, bottom);
    this.lineTo(left + radius, bottom);
    if (radius) this.quadTo(left, bottom, left, bottom - radius);
    this.lineTo(left, top + radius);
    if (radius) this.quadTo(left, top, left + radius, top);
  }

  /** Um glifo com a origem em (x, baseline) e `scale` px por unidade da fonte. */
  glyph(contours: Contour[], x: number, baseline: number, scale: number) {
    for (const contour of contours) {
      this.moveTo(x + contour.x * scale, baseline - contour.y * scale);
      for (const s of contour.segments) {
        if (s.length === 2) this.lineTo(x + (s[0] ?? 0) * scale, baseline - (s[1] ?? 0) * scale);
        else
          this.quadTo(
            x + (s[0] ?? 0) * scale,
            baseline - (s[1] ?? 0) * scale,
            x + (s[2] ?? 0) * scale,
            baseline - (s[3] ?? 0) * scale,
          );
      }
    }
  }

  /** A forma pronta (null se vazia); o construtor fica limpo para a próxima. */
  take(): Shape | null {
    const points = this.points;
    if (points.length === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      const px = points[i] ?? 0;
      const py = points[i + 1] ?? 0;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const shape = {
      points: Float32Array.from(points),
      starts: this.starts,
      minX,
      minY,
      maxX,
      maxY,
    };
    this.points = [];
    this.starts = [];
    return shape;
  }
}

/** Cor computada em rgba() (o canvas não entende color-mix nem var()). */
function rgba(value: string): string {
  const [r, g, b, a] = parseColor(value);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** A saída pelo scroll de um elemento com data-hero-exit (Hero.astro). */
function exitOf(element: Element): Exit {
  if (element.classList.contains('hero__word--nathan')) return 'left';
  if (element.classList.contains('hero__word--santos')) return 'right';
  return 'text';
}

export function createHeroLoupe(
  section: HTMLElement,
  copies: () => HTMLElement[],
  grid: HTMLElement | null,
  sources: LoupeSources,
): HeroLoupe {
  const root = document.createElement('div');
  root.className = 'hero-loupe';
  root.setAttribute('aria-hidden', 'true');
  section.append(root);

  const tokens = getComputedStyle(root);
  const zoom = Math.max(1, Number.parseFloat(tokens.getPropertyValue('--hero-loupe-zoom')) || 1.2);
  // D146: o fundo (pontos e linhas) com um zoom bem sutil (entre 1 e o zoom do texto).
  const zoomBack = Math.min(
    zoom,
    Math.max(1, Number.parseFloat(tokens.getPropertyValue('--hero-loupe-zoom-back')) || 1),
  );
  const lineWidth = toPx(tokens.getPropertyValue('--line-width')) || 1;
  const dotRadius = (toPx(tokens.getPropertyValue('--grid-dot')) || 3) / 2;
  // D211: a cor do contorno do nome na lupa, resolvida pelo navegador (o token é hex).
  const outlineProbe = document.createElement('span');
  outlineProbe.style.color = 'var(--hero-loupe-name-outline)';
  root.append(outlineProbe);
  const nameOutline = rgba(getComputedStyle(outlineProbe).color);
  outlineProbe.remove();
  const ratiosBack = eyeRatios(zoomBack);
  const ratiosFront = eyeRatios(zoom);

  const frame = document.createElement('div');
  frame.className = 'hero-loupe__window';
  // 1. O halftone, sem filtro.
  const backContent = document.createElement('div');
  backContent.className = 'hero-loupe__content';
  // 2. As linhas, o texto e o spec, em vetor (D148, D153).
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-loupe__canvas';
  const context = canvas.getContext('2d');
  frame.append(backContent, canvas);
  root.append(frame);

  let radius = 0; // raio do círculo (metade da janela), px, medido no resize
  let ratio = 1; // densidade da tela no canvas
  let lineColor = '';
  let viewport = 0; // 100vw em px: a saída do nome
  let lift = 0; // --hero-lift em px: a saída da chamada e do local
  let gridLines: GridLines | null = null;
  let glyphs: GlyphData | null = null;
  const parsed = new Map<string, Contour[]>();
  let batches: Batch[] = [];
  // As animações da saída pelo scroll, para ler o progresso (sem medir nada).
  const exits: Partial<Record<Exit, { element: HTMLElement; animation: Animation | null }>> = {};
  let x = 0;
  let y = 0;
  let pending = 0;
  let lastWritten = '';

  const build = () => {
    backContent.replaceChildren(...copies());
    // O halftone (a área de pontos) e a reserva por script da saída (hero.ts)
    // passam a mover a cópia também.
    section.dispatchEvent(new Event('hero:refresh'));
  };

  const measure = () => {
    radius = frame.offsetWidth / 2;
    lastWritten = '';
    ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(radius * 2 * ratio);
    canvas.height = Math.round(radius * 2 * ratio);
    lineColor = getComputedStyle(canvas).color;
    viewport = window.innerWidth;
    lift = toPx(getComputedStyle(section).getPropertyValue('--hero-lift'));
  };

  const readLines = () => {
    if (!grid) return;
    gridLines = readGrid(section, grid, lineWidth);
    lastWritten = '';
    if (root.dataset.state) request();
  };

  const contoursOf = (weight: string, char: string): Contour[] | null => {
    const key = `${weight}|${char}`;
    const cached = parsed.get(key);
    if (cached) return cached;
    const path = glyphs?.glyphs[weight]?.[char];
    if (path === undefined) {
      if (import.meta.env.DEV) console.warn(`Lupa do hero: "${char}" (${weight}) sem glifo.`);
      return null;
    }
    const contours = parseGlyph(path);
    parsed.set(key, contours);
    return contours;
  };

  /**
   * As formas em vetor (D153), em px da seção sem a saída pelo scroll: o texto
   * do hero, as caixas e as etiquetas do spec. Leitura de layout: só no resize.
   */
  const readShapes = () => {
    if (!glyphs) return;
    const data = glyphs;
    const host = section.getBoundingClientRect();
    const builder = new ShapeBuilder(TOLERANCE / zoom);
    const range = document.createRange();
    const next: Batch[] = [];
    const batchOf = (
      exit: Exit,
      spec: HTMLElement | null,
      stroke: number,
      color: string,
      outline: string | null = null,
      outlineWidth = lineWidth,
    ) => {
      let batch = next.find(
        (item) =>
          item.exit === exit &&
          item.spec === spec &&
          item.stroke === stroke &&
          item.color === color &&
          item.outline === outline &&
          item.outlineWidth === outlineWidth,
      );
      if (!batch) {
        batch = { exit, spec, stroke, color, outline, outlineWidth, shapes: [] };
        next.push(batch);
      }
      return batch;
    };

    // A posição sem a saída pelo scroll: o transform do elemento que sai (só translate).
    const shiftOf = (element: Element): [number, number] => {
      const exit = element.closest('[data-hero-exit]');
      if (!exit) return [host.left, host.top];
      const matrix = new DOMMatrixReadOnly(getComputedStyle(exit).transform);
      return [host.left + matrix.m41, host.top + matrix.m42];
    };

    /** Cada letra de `element`, com a cor, o peso e o tamanho do texto em volta dela. */
    const addText = (element: Element, exit: Exit, spec: HTMLElement | null) => {
      const [shiftX, shiftY] = shiftOf(element);
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        const text = node.textContent ?? '';
        if (!parent || !text.trim()) continue;
        const style = getComputedStyle(parent);
        const size = Number.parseFloat(style.fontSize);
        const scale = size / data.upm;
        // A linha de base: o topo da caixa da letra mais a subida da fonte, em px
        // inteiros, como o navegador arredonda.
        const ascent = Math.round(data.ascent * scale);
        // D211: o nome (nathan e santos) ganha o contorno azul; o resto, não.
        // D245: o texto em contorno (o "404", -webkit-text-stroke) leva o traço
        // dele, na cor e na espessura do texto, com o zoom da lupa.
        const textStroke = Number.parseFloat(style.getPropertyValue('-webkit-text-stroke-width'));
        const batch =
          textStroke > 0
            ? batchOf(
                exit,
                spec,
                0,
                rgba(style.color),
                rgba(style.getPropertyValue('-webkit-text-stroke-color')),
                textStroke * zoom,
              )
            : batchOf(
                exit,
                spec,
                0,
                rgba(style.color),
                !spec && exit !== 'text' ? nameOutline : null,
              );
        let index = 0;
        for (const char of text) {
          const start = index;
          index += char.length;
          if (!char.trim()) continue;
          const contours = contoursOf(style.fontWeight, char);
          if (!contours) continue;
          range.setStart(node, start);
          range.setEnd(node, index);
          const box = range.getBoundingClientRect();
          if (box.width === 0) continue;
          builder.glyph(contours, box.left - shiftX, box.top - shiftY + ascent, scale);
          const shape = builder.take();
          if (shape) batch.shapes.push(shape);
        }
      }
    };

    // O texto do hero, sempre a 100% (D154). Os links (data-fx-skip) ficam
    // acima da lupa (hero-fx.css): ela não os desenha. O que está escondido
    // (display: none, o bloco do outro idioma na 404) fica de fora.
    for (const element of sources.text.querySelectorAll('[data-hero-exit]:not([data-fx-skip])')) {
      if (element.getClientRects().length === 0) continue;
      addText(element, exitOf(element), null);
      const animation =
        element
          .getAnimations()
          .find(
            (item) => item instanceof CSSAnimation && item.animationName.startsWith('hero-exit'),
          ) ?? null;
      exits[exitOf(element)] = { element: element as HTMLElement, animation };
    }

    // As caixas e as etiquetas do spec, com a opacidade da caixa.
    for (const box of sources.spec.querySelectorAll<HTMLElement>("[data-spec-part='spec']")) {
      if (box.getClientRects().length === 0) continue;
      const exitElement = box.closest('[data-hero-exit]');
      const exit = exitElement ? exitOf(exitElement) : 'text';
      const [shiftX, shiftY] = shiftOf(box);
      const style = getComputedStyle(box);
      const width = Number.parseFloat(style.outlineWidth) || lineWidth;
      // O contorno fica fora da caixa: o traço passa no meio dele.
      const out = width / 2 + (Number.parseFloat(style.outlineOffset) || 0);
      const rect = box.getBoundingClientRect();
      builder.rect(
        rect.left - shiftX - out,
        rect.top - shiftY - out,
        rect.width + out * 2,
        rect.height + out * 2,
      );
      const outline = builder.take();
      if (outline) batchOf(exit, box, width, rgba(style.outlineColor)).shapes.push(outline);

      const label = box.querySelector<HTMLElement>('.hero-inspect__label');
      if (!label) continue;
      const labelStyle = getComputedStyle(label);
      const labelRect = label.getBoundingClientRect();
      builder.rect(
        labelRect.left - shiftX,
        labelRect.top - shiftY,
        labelRect.width,
        labelRect.height,
        Number.parseFloat(labelStyle.borderTopLeftRadius) || 0,
      );
      const fill = builder.take();
      if (fill) batchOf(exit, box, 0, rgba(labelStyle.backgroundColor)).shapes.push(fill);
      addText(label, exit, box);
    }
    batches = next;
    lastWritten = '';
  };

  /** Progresso (0 a 1) da saída pelo scroll: o da animação do CSS ou, na reserva por script, o --hero-p. */
  const progressOf = (exit: Exit): number => {
    const item = exits[exit];
    if (!item) return 0;
    if (item.animation) return item.animation.effect?.getComputedTiming().progress ?? 0;
    return Number.parseFloat(item.element.style.getPropertyValue('--hero-p')) || 0;
  };

  let warpX = 0;
  let warpY = 0;
  /** O ponto (x, y) da seção no olho de peixe de centro (cx, cy): em warpX e warpY. */
  const warp = (ratios: Float32Array, px: number, py: number, cx: number, cy: number) => {
    const dx = px - cx;
    const dy = py - cy;
    const u = (Math.sqrt(dx * dx + dy * dy) / radius) * EYE_STEPS;
    if (u >= EYE_STEPS) {
      warpX = px;
      warpY = py;
      return;
    }
    const index = Math.floor(u);
    const low = ratios[index] ?? 1;
    const k = low + ((ratios[index + 1] ?? 1) - low) * (u - index);
    warpX = cx + dx * k;
    warpY = cy + dy * k;
  };

  /** As linhas do grid e o ponto de cada cruzamento, deformados pelo olho do fundo (D148). */
  const paintLines = (ctx: CanvasRenderingContext2D, left: number, top: number) => {
    if (!gridLines) return;
    const cx = left + radius;
    const cy = top + radius;
    ctx.beginPath();
    // Um trecho reto da seção, de (ax, ay) a (bx, by), amostrado e deformado.
    const trace = (ax: number, ay: number, bx: number, by: number) => {
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / STEP));
      for (let i = 0; i <= steps; i += 1) {
        warp(ratiosBack, ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps, cx, cy);
        if (i === 0) ctx.moveTo(warpX - left, warpY - top);
        else ctx.lineTo(warpX - left, warpY - top);
      }
    };
    const middle = lineWidth / 2;
    // Só o pedaço de cada linha que cruza o círculo (o resto, a máscara esconde).
    for (const lineX of gridLines.xs) {
      const dx = lineX + middle - cx;
      if (Math.abs(dx) >= radius) continue;
      const chord = Math.sqrt(radius * radius - dx * dx);
      const from = Math.max(0, cy - chord);
      const to = Math.min(gridLines.height, cy + chord);
      if (from < to) trace(lineX + middle, from, lineX + middle, to);
    }
    for (const lineY of gridLines.ys) {
      const dy = lineY + middle - cy;
      if (Math.abs(dy) >= radius) continue;
      const chord = Math.sqrt(radius * radius - dy * dy);
      const from = Math.max(gridLines.left, cx - chord);
      const to = Math.min(gridLines.right, cx + chord);
      if (from < to) trace(from, lineY + middle, to, lineY + middle);
    }
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = lineColor;
    ctx.stroke();

    ctx.beginPath();
    for (const lineX of gridLines.xs) {
      for (const lineY of gridLines.ys) {
        const x = lineX + middle;
        const y = lineY + middle;
        if (Math.hypot(x - cx, y - cy) >= radius) continue;
        warp(ratiosBack, x, y, cx, cy);
        ctx.moveTo(warpX - left + dotRadius, warpY - top);
        ctx.arc(warpX - left, warpY - top, dotRadius, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = lineColor;
    ctx.fill();
  };

  /** O texto e o spec (D153), deformados pelo olho do texto, com a saída pelo scroll. */
  const paintShapes = (
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
    moves: Record<Exit, number>,
    alphas: Map<HTMLElement, number>,
  ) => {
    const cx = left + radius;
    const cy = top + radius;
    for (const batch of batches) {
      const p = moves[batch.exit];
      const dx = batch.exit === 'left' ? -viewport * p : batch.exit === 'right' ? viewport * p : 0;
      const dy = batch.exit === 'text' ? -lift * p : 0;
      const alpha =
        (batch.exit === 'text' ? 1 - p : 1) * (batch.spec ? (alphas.get(batch.spec) ?? 0) : 1);
      if (alpha <= 0.001) continue;
      let drawn = false;
      ctx.beginPath();
      for (const shape of batch.shapes) {
        if (
          shape.maxX + dx < cx - radius ||
          shape.minX + dx > cx + radius ||
          shape.maxY + dy < cy - radius ||
          shape.minY + dy > cy + radius
        )
          continue;
        drawn = true;
        const { points, starts } = shape;
        const total = points.length / 2;
        for (let c = 0; c < starts.length; c += 1) {
          const from = starts[c] ?? 0;
          const to = starts[c + 1] ?? total;
          for (let i = from; i < to; i += 1) {
            warp(ratiosFront, (points[i * 2] ?? 0) + dx, (points[i * 2 + 1] ?? 0) + dy, cx, cy);
            if (i === from) ctx.moveTo(warpX - left, warpY - top);
            else ctx.lineTo(warpX - left, warpY - top);
          }
          ctx.closePath();
        }
      }
      if (!drawn) continue;
      ctx.globalAlpha = alpha;
      if (batch.stroke) {
        ctx.lineWidth = batch.stroke;
        ctx.strokeStyle = batch.color;
        ctx.stroke();
      } else {
        ctx.fillStyle = batch.color;
        ctx.fill();
        if (batch.outline) {
          ctx.lineWidth = batch.outlineWidth;
          ctx.strokeStyle = batch.outline;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  const write = () => {
    pending = 0;
    // A opacidade de cada caixa do spec (o crossfade, só estilo) e a saída pelo scroll.
    const alphas = new Map<HTMLElement, number>();
    let fading = false;
    for (const batch of batches) {
      if (!batch.spec || alphas.has(batch.spec)) continue;
      const value = Number.parseFloat(getComputedStyle(batch.spec).opacity);
      alphas.set(batch.spec, value);
      if (value > 0.001 && value < 0.999) fading = true;
    }
    const moves = {
      left: progressOf('left'),
      right: progressOf('right'),
      text: progressOf('text'),
    };
    // Durante o crossfade, o próximo quadro também.
    if (fading && root.dataset.state === 'on') request();
    const key = `${x}|${y}|${[...alphas.values()].join(',')}|${moves.left}|${moves.text}`;
    if (key === lastWritten) return;
    lastWritten = key;
    const left = Math.round(x - radius);
    const top = Math.round(y - radius);
    frame.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    // A cópia dos pontos anda ao contrário, centrada no ponteiro, no zoom do fundo.
    backContent.style.transform = `translate3d(${Math.round(radius - zoomBack * x)}px, ${Math.round(radius - zoomBack * y)}px, 0) scale(${zoomBack})`;
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, radius * 2, radius * 2);
    paintLines(context, left, top);
    paintShapes(context, left, top, moves, alphas);
  };

  function request() {
    if (!pending) pending = window.requestAnimationFrame(write);
  }

  // A cópia sai pronta (depois da entrada do hero): o primeiro hover só mostra.
  build();
  measure();
  readLines();
  // O grid redesenhou as linhas (resize, fontes): lê as posições de novo.
  section.addEventListener('grid-bg:drawn', readLines);
  // O elemento em spec mudou: o crossfade das caixas começa.
  new MutationObserver(() => {
    if (root.dataset.state) request();
  }).observe(section, { attributes: true, attributeFilter: ['data-spec-active'] });
  // Os glifos (D153) chegam à parte, só com a lupa.
  void import('../data/hero-glyphs.json').then((module) => {
    glyphs = module.default as GlyphData;
    readShapes();
    if (root.dataset.state) request();
  });

  let refreshTimer = 0;

  return {
    moveTo(nextX, nextY) {
      x = Math.round(nextX);
      y = Math.round(nextY);
      request();
    },
    show() {
      write();
      root.dataset.state = 'on';
    },
    hide() {
      delete root.dataset.state;
    },
    warm() {
      if (root.dataset.state) return;
      // No meio da seção, por dois quadros (o segundo garante que o primeiro foi desenhado).
      x = Math.round(section.clientWidth / 2);
      y = Math.round(section.clientHeight / 2);
      write();
      root.dataset.state = 'warm';
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          if (root.dataset.state === 'warm') delete root.dataset.state;
        }),
      );
    },
    refresh() {
      // Depois das medidas dos originais (especificações).
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        measure();
        build();
        readShapes();
        request();
      }, 200);
    },
  };
}
