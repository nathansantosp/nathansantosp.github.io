/*
 * Troca de tema (D288; ThemeToggle.astro). O tema é o data-theme do <html>, posto
 * antes de pintar pelo script do <head> (Base.astro). Aqui: o clique, a escolha
 * guardada e o desenho do ícone, do sol à lua.
 *
 * A troca: a página nova aparece por cima da atual num fade de --theme-duration
 * (View Transition, base.css); sem suporte ou com movimento reduzido, na hora. As
 * transições de cor dos componentes ficam desligadas nesse instante, para tudo
 * mudar junto. O evento theme:change (no documento) avisa quem desenha em canvas
 * ou escreve a cor em texto (hero-halftone.ts, hero-spec.ts, cover-compare.ts).
 */
import { THEME_STORAGE_KEY, themeColors, type Theme } from '../data/theme';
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

/** Leva o ícone até o tema atual; um clique no meio do caminho continua de onde está. */
function morph(): void {
  window.cancelAnimationFrame(frame);
  const from = shape;
  const to = current() === 'light' ? 1 : 0;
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

function apply(theme: Theme): void {
  root.dataset.theme = theme;
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
  document.dispatchEvent(new CustomEvent('theme:change'));
  morph();
}

let turn = 0;
let goal = current(); // para onde a última troca vai: a página muda um pouco depois do clique

function change(theme: Theme): void {
  if (theme === goal) return;
  goal = theme;
  const mine = ++turn;
  root.dataset.themeSwitching = '';
  // Um clique seguinte assume a troca: só a última religa as transições.
  const done = () => {
    if (mine === turn) delete root.dataset.themeSwitching;
  };
  if (!document.startViewTransition || reduce.matches || document.hidden) {
    apply(goal);
    window.requestAnimationFrame(() => window.requestAnimationFrame(done));
    return;
  }
  const transition = document.startViewTransition(() => apply(goal));
  // Pulada por outra troca (dois cliques seguidos): o tema já mudou, nada a fazer.
  transition.ready.catch(() => undefined);
  void transition.finished.then(done, done);
}

function saved(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return current(); // localStorage bloqueado: vale o que está na página
  }
}

/**
 * O clique foi no botão? Durante o fade o navegador entrega o clique ao <html>, e não
 * ao que está sob o ponteiro: aí vale a posição.
 */
function onToggle(event: MouseEvent): boolean {
  if ((event.target as Element | null)?.closest('[data-theme-toggle]')) return true;
  if (event.target !== root || !('themeSwitching' in root.dataset)) return false;
  return [...document.querySelectorAll('[data-theme-toggle]')].some((button) => {
    const box = button.getBoundingClientRect();
    return (
      event.clientX >= box.left &&
      event.clientX < box.right &&
      event.clientY >= box.top &&
      event.clientY < box.bottom
    );
  });
}

export function setupTheme(): void {
  paint();
  document.addEventListener('click', (event) => {
    if (!onToggle(event)) return;
    const wanted = goal === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, wanted);
    } catch {
      // Bloqueado (modo privado): o tema vale só nesta página.
    }
    change(wanted);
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
