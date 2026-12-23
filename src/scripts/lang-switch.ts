/*
 * Troca de idioma (D308; LangToggle.astro). A página muda de verdade (de / para /en/, por
 * exemplo), mas parece a mesma: os textos somem no fundo, a outra página abre no mesmo
 * ponto e eles voltam no outro idioma. O PT/EN e o botão de tema ficam parados, por
 * cima, e a marca do idioma já muda no clique.
 *
 *   1. No clique: guarda o ponto da página (sessionStorage), põe data-lang-switch="out"
 *      no <html> (o véu do base.css entra em --lang-out) e só então navega.
 *   2. Na página nova: o script do <head> (Base.astro) lê o que foi guardado e põe
 *      data-lang-switch="in" antes de pintar, então ela já nasce coberta.
 *   3. Aqui: com a fonte pronta, leva o scroll ao mesmo ponto e tira o véu ("reveal").
 *
 * O ponto é a seção que cruza a linha de leitura (LINE da altura da tela) e quanto dela já
 * passou: os textos têm tamanhos diferentes em cada idioma, mas as seções são as mesmas.
 *
 * Movimento reduzido: sem esperar o fade, e o ponto se mantém. Sem JavaScript ou com o
 * sessionStorage bloqueado: dois links comuns.
 */
import { isPlainClick } from './smooth-jump';
import { toMs } from './units';

/** A mesma chave do script do <head> (Base.astro). */
export const LANG_SWITCH_KEY = 'lang-switch';

const BLOCKS = 'main > *, main section, aside, footer';
const LINE = 0.3;
const FONTS_MS = 300; // não espera a fonte mais do que isso
/** A outra página não abriu até aqui (rede lenta, carregamento cancelado): os textos voltam. */
const GIVE_UP_MS = 2000;

interface Place {
  path: string;
  time: number;
  count: number;
  index: number;
  share: number;
  /** Parte do scroll da página, para o caso de as seções não baterem. */
  scroll: number;
}

declare global {
  interface Window {
    /** Posto pelo script do <head> na página que chega de uma troca de idioma. */
    langPlace?: Place;
  }
}

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
let ready = false;
let timer = 0; // o fim do fade
let leaving = 0; // a navegação marcada, e depois dela o prazo para desistir
let undo: (() => void) | undefined;

const token = (name: string, fallback: number) =>
  toMs(getComputedStyle(root).getPropertyValue(name), fallback);
const room = () => Math.max(1, root.scrollHeight - window.innerHeight);
const blocks = () =>
  [...document.querySelectorAll<HTMLElement>(BLOCKS)].filter((block) => block.offsetHeight > 0);

function read(path: string): Place {
  const all = blocks();
  const line = window.innerHeight * LINE;
  const boxes = all.map((block) => block.getBoundingClientRect());
  // A última que cruza a linha é a de dentro.
  const index = boxes.findLastIndex((box) => box.top <= line && box.bottom > line);
  const box = boxes[index];
  return {
    path,
    time: Date.now(),
    count: all.length,
    index: window.scrollY < 4 ? -1 : index,
    share: box ? (line - box.top) / box.height : 0,
    scroll: window.scrollY / room(),
  };
}

function restore({ count, index, share, scroll }: Place): void {
  if (scroll === 0) return;
  const all = blocks();
  const block = all.length === count ? all[index] : undefined;
  const box = block?.getBoundingClientRect();
  const top = box
    ? window.scrollY + box.top + box.height * share - window.innerHeight * LINE
    : scroll * room();
  window.scrollTo({ top: Math.round(top), behavior: 'instant' });
}

const frames = (count: number) =>
  new Promise<void>((resolve) => {
    const next = (left: number) =>
      left ? window.requestAnimationFrame(() => next(left - 1)) : resolve();
    next(count);
  });

function show(): void {
  root.dataset.langSwitch = 'reveal';
  window.clearTimeout(timer);
  timer = window.setTimeout(() => delete root.dataset.langSwitch, token('--lang-in', 200) + 50);
}

/** Os textos somem, `change` troca o que for preciso e eles voltam (a 404 usa direto). */
export function fadeLang(change: () => void): void {
  if (reduce.matches) {
    change();
    return;
  }
  root.dataset.langSwitch = 'out';
  window.clearTimeout(timer);
  timer = window.setTimeout(
    () => {
      change();
      void frames(2).then(show);
    },
    token('--lang-out', 100),
  );
}

async function arrive(): Promise<void> {
  const place = window.langPlace;
  // Um clique no PT/EN durante a chegada assume a página: esta chegada para.
  await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => window.setTimeout(resolve, FONTS_MS)),
  ]);
  if (leaving) return;
  if (place) restore(place);
  // A timeline mede a página no quadro seguinte; depois dela, acerta o ponto de novo.
  await frames(2);
  if (leaving) return;
  if (place) restore(place);
  await frames(1);
  if (!leaving) show();
}

/** Marca o idioma escolhido já no clique; devolve como desfazer. */
function mark(link: HTMLElement): () => void {
  const before = link.parentElement?.querySelector<HTMLElement>('[aria-current]');
  before?.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'true');
  return () => {
    link.removeAttribute('aria-current');
    before?.setAttribute('aria-current', 'true');
  };
}

/** A troca não vai acontecer: o idioma marcado e os textos voltam. */
function cancel(): void {
  window.clearTimeout(leaving);
  leaving = 0;
  undo?.();
  undo = undefined;
  show();
}

function leave(link: HTMLAnchorElement): void {
  window.clearTimeout(timer);
  // Ainda coberta da troca anterior: segue coberta e navega já.
  const covered = root.dataset.langSwitch === 'in';
  if (!covered) root.dataset.langSwitch = 'out';
  undo = mark(link);
  leaving = window.setTimeout(
    () => {
      window.location.assign(link.href);
      leaving = window.setTimeout(cancel, GIVE_UP_MS);
    },
    covered ? 0 : token('--lang-out', 100),
  );
}

export function setupLangSwitch(): void {
  if (ready) return;
  ready = true;
  if (root.dataset.langSwitch === 'in') void arrive();

  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
      'a[data-lang-choice]',
    );
    // A 404 troca ali mesmo (fadeLang).
    if (!link || link.closest('[data-nf-only]') || !isPlainClick(event)) return;
    if (leaving) {
      // Já de saída: outro clique no mesmo idioma espera; no de antes, desiste da troca.
      event.preventDefault();
      if (link.hasAttribute('aria-current')) return;
      window.stop();
      cancel();
      return;
    }
    if (link.hasAttribute('aria-current')) return; // o idioma atual: um link comum
    // Ainda chegando de outra troca: o ponto que vale é o que veio dela.
    const arriving = root.dataset.langSwitch === 'in' ? window.langPlace : undefined;
    const place = arriving
      ? { ...arriving, path: link.pathname, time: Date.now() }
      : read(link.pathname);
    try {
      sessionStorage.setItem(LANG_SWITCH_KEY, JSON.stringify(place));
    } catch {
      return; // sessionStorage bloqueado: o link comum
    }
    if (reduce.matches) return;
    event.preventDefault();
    leave(link);
  });

  // A troca entre os cases (@view-transition, CaseNav) não entra na troca de idioma.
  window.addEventListener('pageswap', (event) => {
    if (!leaving || !event.viewTransition) return;
    event.viewTransition.ready.catch(() => undefined); // pular é o esperado, não um erro
    event.viewTransition.skipTransition();
  });
  window.addEventListener('pagehide', () => window.clearTimeout(leaving));
  // De volta pelo histórico, a página guardada pelo navegador ainda está coberta.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && root.dataset.langSwitch) cancel();
  });
}
