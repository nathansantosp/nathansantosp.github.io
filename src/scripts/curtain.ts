/*
 * Cortina da chamada (D17, D67, D111). A chamada fica no fluxo, logo abaixo do
 * hero, e não para na tela: o texto rola a --curtain-rate da página (10%, D137),
 * enquanto a timeline dos cases sobe por cima dela. O fundo preto acompanha a
 * página e corta o que passa (overflow: clip), então só o texto se move: um
 * transform no .chamada__grid, nada de layout.
 *
 * O CSS faz o movimento quando o navegador tem animação por scroll
 * (animation-timeline: view(), Chamada.astro) e já liga o efeito no primeiro
 * quadro (com JavaScript, sem movimento reduzido e em tela de 600px de altura ou
 * mais: STAGE_QUERY). Este script:
 *   1. Desliga o efeito (data-curtain="off") quando o texto não cabe numa tela
 *      (janela baixa, zoom alto, letra grande): as últimas linhas ficariam
 *      escondidas sob a timeline, então a chamada rola normal. Mede pelo
 *      ResizeObserver, nunca no scroll.
 *   2. Sem animação por scroll no CSS (Firefox, por exemplo), faz o mesmo
 *      movimento: um listener passivo, no máximo um requestAnimationFrame por
 *      quadro, só scrollY lido no quadro e só transform escrito. Pausa fora da
 *      tela (IntersectionObserver).
 *
 * Sem JavaScript ou com movimento reduzido (D60), a chamada rola no fluxo.
 */

const SCROLL_TIMELINE = 'animation-timeline: view()';
// A mesma condição do CSS (Chamada.astro), sem o movimento reduzido, que o
// update confere à parte.
const STAGE_QUERY = '(min-height: 37.5rem)';

export function setupCurtain(section: HTMLElement): void {
  const layer = section.querySelector<HTMLElement>('[data-curtain-layer]');
  if (!layer || !('ResizeObserver' in window)) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tall = window.matchMedia(STAGE_QUERY);
  const fallback = !(window.CSS && CSS.supports(SCROLL_TIMELINE));

  // Medidas em px, atualizadas só no ResizeObserver e no resize.
  let top = 0; // topo da seção no documento
  let height = 0; // altura da seção
  let screen = 0; // --screen-height (a altura mínima da seção)
  let viewport = window.innerHeight;
  let rate = 1;
  let on = false;
  let visible = false;
  let ticking = false;
  let last = Number.NaN;

  const measure = () => {
    const style = getComputedStyle(section);
    const rect = section.getBoundingClientRect();
    top = rect.top + window.scrollY;
    height = rect.height;
    screen = Number.parseFloat(style.minBlockSize);
    rate = Number.parseFloat(style.getPropertyValue('--curtain-rate'));
    if (!Number.isFinite(rate)) rate = 1;
    // Meio pixel de folga para o arredondamento do svh.
    on = tall.matches && Number.isFinite(screen) && height <= screen + 0.5;
    section.dataset.curtain = on ? 'on' : 'off';
  };

  const reset = () => {
    last = Number.NaN;
    layer.style.removeProperty('transform');
  };

  // O mesmo cálculo do view() "cover" do CSS: o progresso vai de 0 (topo da
  // seção no pé da janela) a 1 (pé da seção no topo da janela), e o texto vai
  // de -E a +E, com E = (1 - rate) × uma tela.
  const update = () => {
    ticking = false;
    if (!on || reduce.matches) {
      if (!Number.isNaN(last)) reset();
      return;
    }
    const u = top - window.scrollY;
    const progress = Math.min(1, Math.max(0, (viewport - u) / (viewport + height)));
    const shift = Math.round((1 - rate) * screen * (2 * progress - 1) * 10) / 10;
    if (shift === last) return;
    last = shift;
    layer.style.transform = `translate3d(0, ${shift}px, 0)`;
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  const onScroll = () => {
    if (visible) request();
  };

  new ResizeObserver(() => {
    measure();
    if (fallback) request();
  }).observe(section);
  tall.addEventListener('change', () => {
    measure();
    if (fallback) request();
  });

  if (!fallback) return;

  // O que muda acima da seção (imagens, fontes) mexe no topo dela.
  new ResizeObserver(() => {
    measure();
    request();
  }).observe(document.body);

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    request();
  }).observe(section);

  window.addEventListener(
    'resize',
    () => {
      viewport = window.innerHeight;
      request();
    },
    { passive: true },
  );
  reduce.addEventListener('change', request);
  window.addEventListener('scroll', onScroll, { passive: true });
}
