/*
 * A mancha da troca de tema (D308; theme.ts). Três tempos:
 *   1. Cobrir: o conteúdo some no fundo atual (um véu na cor da página, de 0 a 1) e, por
 *      cima dele, uma mancha na cor do outro tema cresce do botão até cobrir a tela.
 *   2. Trocar: com a tela toda coberta, o tema muda. O custo de recalcular a página e de
 *      redesenhar os canvas fica escondido.
 *   3. Revelar: o véu, agora na cor nova, sai, e o conteúdo aparece já no tema certo.
 *
 * O véu faz o papel do fade dos elementos sem mexer na opacidade deles, que criaria
 * camadas novas e quebraria a cortina e as seções presas. Um clique no meio da ida
 * recolhe a mancha até o botão; no meio da volta, começa outra.
 *
 * A forma fica entre um círculo e um pentágono bem arredondado, sem reentrância nem ponta,
 * e gira de leve enquanto cresce (pedido do Nathan). É uma forma lisa por quadro, em canvas
 * 2D, que sai da página no fim.
 * Durante a troca, o <html> leva data-theme-blot (o tema novo na ida, "reveal" na
 * volta): o botão fica acima da mancha e na cor que contrasta com ela (base.css).
 */
import { toMs } from './units';

/** Lados da forma e quanto os cantos passam do raio. Até 1 / (1 + SIDES²), cerca de 0,038,
 * os lados no máximo ficam retos; acima disso, afundariam. */
const SIDES = 5;
const CORNER = 0.036;
/** O giro do começo ao fim, em radianos (cerca de 50°). */
const TURN = 0.9;
const POINTS = 360;
/** Parte da ida em que o conteúdo termina de sumir. */
const VEIL_END = 0.5;
const MAX_DENSITY = 2;

interface Run {
  /** Centro do botão, na janela. */
  x: number;
  y: number;
  color: string;
  /** Vai para o data-theme-blot do <html>. */
  theme: string;
  /** Com a tela coberta: troca o tema. */
  swap: () => void;
}

const root = document.documentElement;
let stage: HTMLElement | null = null;
let veil: HTMLElement;
let canvas: HTMLCanvasElement;
let run: Run | null = null;
let phase: 'idle' | 'cover' | 'back' | 'swap' | 'reveal' = 'idle';
let frame = 0;
let reveal: Animation | null = null;
let progress = 0;
let veilFrom = 0;
let last = 0;
let start = 0; // o ângulo em que a forma nasce

const token = (name: string, fallback: number) =>
  toMs(getComputedStyle(root).getPropertyValue(name), fallback);

const ease = (t: number) => t * t * (3 - 2 * t);

function build(): void {
  stage = document.createElement('div');
  stage.className = 'theme-blot';
  stage.setAttribute('aria-hidden', 'true');
  veil = document.createElement('div');
  veil.className = 'theme-blot__veil';
  canvas = document.createElement('canvas');
  canvas.className = 'theme-blot__ink';
  stage.append(veil, canvas);
  document.body.append(stage);
}

function clear(): void {
  window.cancelAnimationFrame(frame);
  reveal?.cancel();
  reveal = null;
  stage?.remove();
  stage = null;
  phase = 'idle';
  delete root.dataset.themeBlot;
}

function finish(): void {
  run = null;
  clear();
}

/** Desenha a mancha; devolve se ela cobre a tela toda. */
function draw({ x, y, color }: Run): boolean {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const density = Math.min(window.devicePixelRatio || 1, MAX_DENSITY);
  const w = Math.round(width * density);
  const h = Math.round(height * density);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return true;

  const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  // O menor raio da borda, no fim, passa do canto mais longe.
  const radius = ((far + 2) / (1 - CORNER)) * ease(progress);
  const edge = (angle: number) =>
    radius * (1 + CORNER * Math.cos(SIDES * (angle - start - TURN * progress)));

  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < POINTS; i++) {
    const angle = (i / POINTS) * Math.PI * 2;
    const r = edge(angle);
    ctx.lineTo(x + r * Math.cos(angle), y + r * Math.sin(angle));
  }
  ctx.closePath();
  ctx.fill();

  if (progress >= 1) return true;
  // Antes do fim, confere os pontos da moldura da tela: assim que todos estão dentro, troca.
  if (radius * (1 + CORNER) < far) return false;
  for (let i = 0; i <= 24; i++) {
    const px = (width * i) / 24;
    const py = (height * i) / 24;
    for (const [ax, ay] of [
      [px, 0],
      [px, height],
      [0, py],
      [width, py],
    ] as const)
      if (Math.hypot(ax - x, ay - y) + 4 > edge(Math.atan2(ay - y, ax - x))) return false;
  }
  return true;
}

/** O véu sai, da opacidade em que está até sumir. */
function uncover(from: number): void {
  phase = 'reveal';
  root.dataset.themeBlot = 'reveal';
  reveal = veil.animate([{ opacity: from }, { opacity: 0 }], {
    duration: token('--theme-reveal', 400) * from,
    easing: 'ease-in-out',
    fill: 'forwards',
  });
  reveal.onfinish = finish;
}

function swap(): void {
  if (!run) return;
  phase = 'swap';
  run.swap();
  veil.style.opacity = '1';
  canvas.remove();
  root.dataset.themeBlot = 'reveal';
  // Dois quadros para a página assentar no tema novo, ainda coberta.
  frame = window.requestAnimationFrame(() => {
    frame = window.requestAnimationFrame(() => {
      uncover(1);
    });
  });
}

function step(now: number): void {
  if (!run) return;
  // Um quadro muito atrasado (a aba voltou) não pula a mancha inteira.
  const dt = last ? Math.min(now - last, 50) : 0;
  last = now;
  const change = dt / token('--theme-blot', 800);
  progress = Math.min(1, Math.max(0, progress + (phase === 'back' ? -change : change)));
  veil.style.opacity = String(veilFrom + (1 - veilFrom) * ease(Math.min(1, progress / VEIL_END)));
  const covered = draw(run);
  if (phase === 'back' && progress === 0) {
    // De volta ao botão: se o véu já estava em parte na tela, ele termina de sair.
    canvas.remove();
    if (veilFrom > 0) uncover(veilFrom);
    else finish();
    return;
  }
  frame = window.requestAnimationFrame(phase === 'cover' && covered ? swap : step);
}

export function startBlot(next: Run): void {
  // No fim de outra troca: parte do véu como ele está.
  veilFrom = 0;
  if (phase === 'swap') veilFrom = 1;
  else if (phase === 'reveal') veilFrom = Number(getComputedStyle(veil).opacity);
  clear();
  build();
  run = next;
  phase = 'cover';
  progress = 0;
  last = 0;
  start = Math.random() * Math.PI * 2;
  veil.style.opacity = String(veilFrom);
  root.dataset.themeBlot = next.theme;
  frame = window.requestAnimationFrame(step);
}

/** A mancha está crescendo ou recolhendo: inverte o sentido e devolve true. */
export function turnBlot(): boolean {
  if (phase !== 'cover' && phase !== 'back') return false;
  phase = phase === 'cover' ? 'back' : 'cover';
  return true;
}

/** Tira a mancha da tela na hora, sem trocar nada. */
export function stopBlot(): void {
  run = null;
  clear();
}
