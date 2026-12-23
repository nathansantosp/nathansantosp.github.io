/*
 * Troca de tema (D288; ThemeToggle.astro). O tema é o data-theme do <html>, posto
 * antes de pintar pelo script do <head> (Base.astro). Aqui: o clique, a escolha
 * guardada e o desenho do ícone, do sol à lua.
 *
 * A troca (D308): uma mancha na cor do outro tema cresce do botão, enquanto o conteúdo
 * some no fundo; com a tela coberta, o tema muda, e o conteúdo volta já na cor certa
 * (theme-blot.ts). Com movimento reduzido, ou quando a troca vem de outra aba, muda na
 * hora. As transições de cor dos componentes ficam desligadas no instante da troca, para
 * tudo mudar junto. O evento theme:change (no documento) avisa quem desenha em canvas
 * ou escreve a cor em texto (hero-halftone.ts, hero-spec.ts, cover-compare.ts).
 */
import { THEME_STORAGE_KEY, themeColors, type Theme } from '../data/theme';
import { startBlot, stopBlot, turnBlot } from './theme-blot';
import { mix, round, themeGlyph } from './theme-glyph';
import { toMs } from './units';

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const current = (): Theme => (root.dataset.theme === 'light' ? 'light' : 'dark');

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

let shape = current() === 'light' ? 1 : 0;
let frame = 0;

function paint(): void {
  const d = themeGlyph(shape);
  for (const path of document.querySelectorAll('[data-theme-shape]')) path.setAttribute('d', d);
  for (const rays of document.querySelectorAll<SVGGElement>('[data-theme-rays]')) {
    const left = Math.max(0, 1 - shape * 1.6);
    rays.style.opacity = String(round(left));
    rays.style.transform = `rotate(${round(shape * 90)}deg) scale(${round(mix(0.4, 1, left))})`;
  }
}

/** Leva o ícone até o tema pedido; um clique no meio do caminho continua de onde está. */
function morph(theme: Theme): void {
  window.cancelAnimationFrame(frame);
  const from = shape;
  const to = theme === 'light' ? 1 : 0;
  const duration = reduce.matches
    ? 0
    : toMs(getComputedStyle(root).getPropertyValue('--theme-morph'), 600);
  let start = 0;
  const step = (now: number) => {
    start ||= now;
    const t = duration ? Math.min(1, (now - start) / duration) : 1;
    shape = mix(from, to, ease(t));
    paint();
    if (t < 1) frame = window.requestAnimationFrame(step);
  };
  if (duration) frame = window.requestAnimationFrame(step);
  else step(1);
}

/** Muda o tema da página, sem as transições de cor dos componentes por dois quadros. */
function apply(theme: Theme): void {
  root.dataset.themeSwitching = '';
  root.dataset.theme = theme;
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
  document.dispatchEvent(new CustomEvent('theme:change'));
  window.requestAnimationFrame(() =>
    window.requestAnimationFrame(() => delete root.dataset.themeSwitching),
  );
}

let goal = current(); // para onde a última troca vai: a página muda um pouco depois do clique

/** Muda para o tema; com o botão clicado, a mancha sai dele. */
function change(theme: Theme, button?: Element): void {
  if (theme === goal) return;
  goal = theme;
  morph(theme);
  if (!button || reduce.matches || document.hidden) {
    stopBlot();
    if (theme !== current()) apply(theme);
    return;
  }
  // No meio da ida, o clique recolhe a mancha (ou a solta de novo).
  if (turnBlot()) return;
  const box = button.getBoundingClientRect();
  startBlot({
    x: box.left + box.width / 2,
    y: box.top + box.height / 2,
    color: themeColors[theme],
    theme,
    swap: () => apply(theme),
  });
}

function saved(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return current(); // localStorage bloqueado: vale o que está na página
  }
}

export function setupTheme(): void {
  paint();
  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest('[data-theme-toggle]');
    if (!button) return;
    const wanted = goal === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, wanted);
    } catch {
      // Bloqueado (modo privado): o tema vale só nesta página.
    }
    change(wanted, button);
  });
  const sync = () => change(saved());
  // Outra aba trocou o tema, ou a página voltou do histórico com o tema antigo.
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) sync();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) sync();
  });
}
