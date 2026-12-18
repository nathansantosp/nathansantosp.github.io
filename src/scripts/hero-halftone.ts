/*
 * Halftone no fundo do hero (D143, variação 2). A camada (.hero-halftone, no
 * Hero.astro: aria-hidden, abaixo das linhas do grid e do texto, fora do
 * layout: CLS 0) leva uma área de raio --hero-halftone-spot em que os pontos
 * crescem perto do centro e somem longe. A grade é a da foto do Sobre
 * (halftone.ts: um ponto a cada --xray-halftone, fileiras desencontradas), em
 * --color-hero-halftone. A área é desenhada uma vez num canvas (de novo só se o
 * raio mudar) e anda só por transform, presa à grade: os pontos ficam no lugar
 * e só crescem e somem.
 *
 * Quem a conduz é o hero em spec (hero-spec.ts): o mouse ou o dedo (atraso
 * --hero-halftone-follow) e, sem eles, o elemento em spec do loop
 * (--hero-halftone-glide). A lupa (hero-loupe.ts) copia a camada (sem as
 * linhas); o aviso hero:refresh faz a área das cópias andar junto.
 *
 * Grid da hero (D149): o grid de fundo da hero fica oculto (Hero.astro) e só
 * aparece dentro desta área, com o mesmo crossfade dos pontos e uma máscara
 * radial que esmaece até a borda dela, como os pontos. A área leva uma cópia
 * aria-hidden do grid (colunas, horizontais e trechos de luz), refeita quando o
 * grid é redesenhado (grid-bg:drawn); a cópia anda ao contrário da área, só por
 * transform, e as linhas ficam paradas no lugar delas na seção.
 *
 * Movimento reduzido (D60): a área fica parada, centrada em "nathan" (o
 * primeiro passo do loop; na 404, o "404": data-fx-rest), sem seguir nada; o grid aparece só nela.
 */
import { canvasContext, forEachDot, halftonePitch, lattice } from './halftone';
import { toMs } from './units';

/** Fileiras a 0,875 do passo (e não 0,866, exceção de geometria registrada no
 * styleguide): duas fileiras somam px inteiros (7px com o passo de 4px), e a
 * área anda presa à grade. */
const ROW = 0.875;
/** Raio máximo do ponto, em frações do passo: os vizinhos se tocam. */
const MAX = 0.5;
/** Abaixo disso (px), o ponto não é desenhado. */
const MIN_RADIUS = 0.2;

export interface HeroHalftone {
  /** Centro da área, em px da seção; `pointer` usa o atraso do ponteiro, senão o do loop. */
  aim(x: number, y: number, pointer: boolean): void;
  /** Parada no centro de "nathan" (movimento reduzido). */
  rest(): void;
}

export function createHeroHalftone(section: HTMLElement): HeroHalftone | null {
  const spot = section.querySelector<HTMLElement>('[data-halftone-spot]');
  if (!spot) return null;
  const style = getComputedStyle(spot);
  const pitch = halftonePitch(style);
  const periodX = pitch;
  const periodY = pitch * ROW * 2;
  const follow = Math.max(1, toMs(style.getPropertyValue('--hero-halftone-follow'), 150));
  const glide = Math.max(1, toMs(style.getPropertyValue('--hero-halftone-glide'), 600));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const linesWindow = spot.querySelector<HTMLElement>('[data-halftone-grid]');
  const grid = section.querySelector<HTMLElement>(':scope > [data-grid-bg]');
  let page: HTMLElement | null = null; // a cópia do grid, do tamanho da seção
  let spots: HTMLElement[] = [];
  let radius = 0; // da área, px (medido no resize)
  let url = '';
  let fast = false;
  let targetX = 0;
  let targetY = 0;
  let currentX = Number.NaN;
  let currentY = Number.NaN;
  let frame = 0;
  let last = 0;
  let lastWritten = '';

  const querySpots = () => {
    spots = [...section.querySelectorAll<HTMLElement>('[data-halftone-spot]')];
    lastWritten = '';
  };

  const write = () => {
    if (!radius || Number.isNaN(currentX)) return;
    // Presa à grade: a origem da área anda em passos de uma coluna e de duas fileiras.
    const x = Math.round((currentX - radius) / periodX) * periodX;
    const y = Math.round((currentY - radius) / periodY) * periodY;
    const key = `${x}|${y}`;
    if (key === lastWritten) return;
    lastWritten = key;
    const transform = `translate3d(${x}px, ${y}px, 0)`;
    for (const element of spots) element.style.transform = transform;
    if (page) page.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
  };

  /** A cópia do grid dentro da área (D149), com os trechos de luz. */
  const copyGrid = () => {
    if (!linesWindow || !grid) return;
    const copy = grid.cloneNode(true) as HTMLElement;
    copy.removeAttribute('data-grid-bg');
    for (const node of copy.querySelectorAll('[data-grid-lines]'))
      node.removeAttribute('data-grid-lines');
    const next = document.createElement('div');
    next.className = 'hero-halftone__page';
    next.append(copy);
    linesWindow.replaceChildren(next);
    page = next;
    lastWritten = '';
    write();
  };

  const jump = (x: number, y: number) => {
    window.cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    targetX = currentX = x;
    targetY = currentY = y;
    write();
  };

  const step = (now: number) => {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    // Aproximação exponencial: chega perto do alvo em cerca de um atraso.
    const k = 1 - Math.exp((-dt * 3) / (fast ? follow : glide));
    currentX += (targetX - currentX) * k;
    currentY += (targetY - currentY) * k;
    if (Math.abs(targetX - currentX) < 0.5 && Math.abs(targetY - currentY) < 0.5) {
      jump(targetX, targetY);
      return;
    }
    write();
    frame = window.requestAnimationFrame(step);
  };

  /** Centro do elemento com data-fx-rest ("nathan" no hero, o "404" na 404) em px
   * da seção (a caixa das letras, sem transform no movimento reduzido). */
  const rest = () => {
    const word = section.querySelector(':scope > .grid [data-fx-rest]');
    if (!word) return;
    const range = document.createRange();
    range.selectNodeContents(word);
    const box = range.getBoundingClientRect();
    const host = section.getBoundingClientRect();
    jump(box.left - host.left + box.width / 2, box.top - host.top + box.height / 2);
  };

  const draw = () => {
    const size = radius * 2;
    const canvas = document.createElement('canvas');
    const context = canvasContext(canvas, size, size);
    if (!context) return;
    const max = pitch * MAX;
    context.fillStyle = style.color;
    context.beginPath();
    forEachDot(lattice(size, size, pitch, pitch * ROW), (x, y) => {
      const r = max * Math.max(0, 1 - Math.hypot(x - radius, y - radius) / radius);
      if (r < MIN_RADIUS) return;
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    });
    context.fill();
    // Como endereço blob: (sem bloquear a thread principal); a imagem anterior é liberada.
    canvas.toBlob((blob) => {
      if (!blob) return;
      const previous = url;
      url = URL.createObjectURL(blob);
      section.style.setProperty('--hero-halftone-image', `url("${url}")`);
      if (previous) window.requestAnimationFrame(() => URL.revokeObjectURL(previous));
    }, 'image/png');
  };

  // Só no resize: o raio da área (acompanha a lupa, D145).
  new ResizeObserver(() => {
    const next = Math.round(spot.offsetWidth / 2);
    if (next && next !== radius) {
      radius = next;
      lastWritten = '';
      draw();
      write();
    }
    if (reduce.matches) rest();
  }).observe(section);

  querySpots();
  copyGrid();
  section.addEventListener('grid-bg:drawn', copyGrid);
  // A lupa refez as cópias: a área dentro dela anda junto.
  section.addEventListener('hero:refresh', () => {
    querySpots();
    write();
  });

  return {
    aim(x, y, pointer) {
      fast = pointer;
      // A primeira posição vale na hora (a área ainda está invisível).
      if (Number.isNaN(currentX)) return jump(x, y);
      targetX = x;
      targetY = y;
      if (!frame) frame = window.requestAnimationFrame(step);
    },
    rest,
  };
}
