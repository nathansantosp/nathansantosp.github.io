/*
 * Índice fixo do case (D162; CaseIndex.astro).
 *
 * 1. Item ativo: a última seção cujo topo já passou de --case-index-line da
 *    altura da tela (o mesmo valor da linha de progresso do CSS). Um só
 *    IntersectionObserver, com a janela indo de muito acima da página até
 *    essa linha: a seção que cruza essa faixa "começou". Nada é medido no
 *    scroll; a troca escreve só o aria-current (o CSS clareia o item e mostra
 *    a linha dele) e o nome de cima. Antes da primeira seção, o primeiro
 *    item (00 Introdução). A seção de um item é o [data-case-index-subject] em
 *    volta da âncora: na introdução, o bloco das três linhas de resumo (D187).
 * 2. Rolagem suave no clique, só sem movimento reduzido: o link segue sendo
 *    uma âncora nativa (o endereço, o :target e o ponto de partida do Tab vão
 *    para a seção); o script só liga scroll-behavior: smooth no <html> durante
 *    esse salto. Com movimento reduzido, o salto é seco.
 * 3. O nome curto da seção ativa (D174, D186), acima da lista, troca com um fade curto
 *    (--duration-medium), sem fade com movimento reduzido.
 *
 * 4. Some (5c): enquanto uma mídia da largura toda do grid
 *    ([data-case-index-hide]: hoje, só o vídeo por scroll, CaseScrub; as
 *    faixas presas ficam nas colunas 2 a 5 e não escondem o índice) passa
 *    pela faixa da tela em que o índice está, a nav ganha data-hidden (o CSS
 *    faz o fade, por baixo do painel, que fica acima do índice). Um
 *    IntersectionObserver com a janela nessa faixa (do topo ao pé do índice),
 *    refeito quando a janela muda de tamanho.
 *
 * Sem JavaScript, nada disso: os links são âncoras, sem item apagado.
 */

const SMOOTH_FALLBACK_MS = 1500; // devolve o scroll-behavior se o scrollend não vier
const ABOVE = 100000; // px acima da tela incluídos na janela do observer (ver abaixo)

interface Entry {
  link: HTMLAnchorElement;
  subject: Element;
  label: string;
  started: boolean;
}

/** "300ms" ou "0.3s" em milissegundos. */
function toMs(value: string): number {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.trim().endsWith('ms') ? number : number * 1000;
}

export function setupCaseIndex(nav: HTMLElement): void {
  if (!('IntersectionObserver' in window)) return;

  const current = nav.querySelector<HTMLElement>('[data-case-index-current]');
  const entries: Entry[] = [];
  for (const link of nav.querySelectorAll<HTMLAnchorElement>('[data-case-index-link]')) {
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) continue;
    // A seção inteira conta (o título de uma seção numerada fica dentro dela;
    // o Impacto, dentro do bloco da introdução, D187).
    const subject =
      target.closest('[data-case-index-subject]') ?? target.closest('section') ?? target;
    const label = link.querySelector('.case-index__label')?.textContent?.trim() ?? '';
    entries.push({ link, subject, label, started: false });
  }
  if (entries.length === 0) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const style = getComputedStyle(nav);
  const line = Number.parseFloat(style.getPropertyValue('--case-index-line')) || 30;
  const fade = toMs(style.getPropertyValue('--duration-medium'));
  const bySubject = new Map(entries.map((entry) => [entry.subject, entry]));
  let active: Entry | null = null;

  const activate = (next: Entry) => {
    if (next === active) return;
    active?.link.removeAttribute('aria-current');
    next.link.setAttribute('aria-current', 'location');
    active = next;
    if (!current || current.textContent === next.label) return;
    current.textContent = next.label;
    if (!reduced.matches && fade > 0 && 'animate' in current)
      current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, easing: 'ease-out' });
  };

  // A janela do observer vai de muito acima da página (ABOVE) até a linha:
  // uma seção "começou" enquanto cruza essa faixa, então started é só o
  // isIntersecting. Por ser uma faixa contínua, nenhum salto (âncora, Home,
  // End, troca de tamanho da janela) passa por uma seção sem gerar aviso: o
  // topo dela sempre troca de lado da linha. Antes, a janela era só o trecho
  // de cima da tela, e uma seção que pulava de cima para baixo dele sem
  // cruzá-lo guardava o estado velho (o item ativo travava).
  const observer = new IntersectionObserver(
    (records) => {
      for (const record of records) {
        const entry = bySubject.get(record.target);
        if (entry) entry.started = record.isIntersecting;
      }
      const last = entries.findLast((entry) => entry.started);
      activate(last ?? entries[0]!);
    },
    { rootMargin: `${ABOVE}px 0px -${100 - line}% 0px`, threshold: 0 },
  );
  for (const entry of entries) observer.observe(entry.subject);

  nav.setAttribute('data-ready', '');
  setupHide(nav);

  // Rolagem suave só durante o salto da âncora.
  const root = document.documentElement;
  let fallback = 0;
  const restore = () => {
    window.clearTimeout(fallback);
    root.style.removeProperty('scroll-behavior');
  };
  nav.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest('[data-case-index-link]');
    if (!link || reduced.matches) return;
    root.style.scrollBehavior = 'smooth';
    window.clearTimeout(fallback);
    fallback = window.setTimeout(restore, SMOOTH_FALLBACK_MS);
    window.addEventListener('scrollend', restore, { once: true });
  });
}

/** 4. A nav some enquanto uma mídia da largura toda passa pela altura dela. */
function setupHide(nav: HTMLElement): void {
  const hiders = [...document.querySelectorAll('[data-case-index-hide]')];
  if (hiders.length === 0) return;
  const over = new Set<Element>();
  let observer: IntersectionObserver | undefined;

  const build = () => {
    observer?.disconnect();
    over.clear();
    // A faixa da tela do índice: do topo dele (sticky) ao pé, lidos com ele
    // parado no lugar (o topo é o --case-index-top; a altura, a da nav).
    const style = getComputedStyle(nav);
    const top = Number.parseFloat(style.top) || 0;
    const height = nav.offsetHeight;
    const vh = window.innerHeight;
    if (height === 0) return; // fora do desktop: o índice não aparece
    const bottom = Math.max(0, vh - top - height);
    observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting) over.add(record.target);
          else over.delete(record.target);
        }
        nav.toggleAttribute('data-hidden', over.size > 0);
      },
      { rootMargin: `-${Math.round(top)}px 0px -${Math.round(bottom)}px 0px` },
    );
    for (const hider of hiders) observer.observe(hider);
  };

  build();
  let width = window.innerWidth;
  let height = window.innerHeight;
  let pending = 0;
  window.addEventListener(
    'resize',
    () => {
      if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120) return;
      width = window.innerWidth;
      height = window.innerHeight;
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        nav.removeAttribute('data-hidden');
        build();
      }, 150);
    },
    { passive: true },
  );
}
