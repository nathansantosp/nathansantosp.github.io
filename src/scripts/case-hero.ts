/*
 * Saída da abertura do case no scroll (D165; CaseHero.astro), como o hero da
 * home (D84, src/scripts/hero.ts). O CSS faz o movimento sozinho onde há
 * animation-timeline (scroll() da página: o topo do case está no topo dela).
 * Este script só age sem esse suporte (Firefox, por exemplo): um listener
 * passivo, no máximo um requestAnimationFrame por quadro, scrollY lido no
 * quadro e só uma variável (--case-hero-p, de 0 a 1) escrita nos 3 elementos
 * que se movem; o CSS converte em transform e opacity. O trecho da saída
 * (--case-hero-exit) é lido em px de uma régua invisível, só no
 * ResizeObserver, nunca no scroll. Pausa fora da tela.
 *
 * O estado vem sempre da posição do scroll: a página aberta já rolada (âncora,
 * voltar do navegador) já começa no ponto certo, sem salto. Sem JavaScript ou
 * com movimento reduzido (D60), nada se move (o CSS só converte a variável sem
 * movimento reduzido, e o script nem liga).
 *
 * Entrada ao carregar (D204): é CSS puro; o script só a desliga
 * (data-case-hero-enter="off") quando a página abre já rolada, em qualquer
 * navegador.
 */

const SCROLL_TIMELINE = 'animation-timeline: scroll()';

export function setupCaseHero(hero: HTMLElement): void {
  const markScrolled = () => {
    if (window.scrollY > 2) hero.dataset.caseHeroEnter = 'off';
  };
  markScrolled();
  window.addEventListener('load', markScrolled, { once: true });

  if (window.CSS && CSS.supports(SCROLL_TIMELINE)) return;
  if (!('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const probe = hero.querySelector<HTMLElement>('[data-case-hero-probe]');
  const movers = [...hero.querySelectorAll<HTMLElement>('[data-case-hero-exit]')];
  if (!probe || movers.length === 0) return;

  let distance = 1; // px de scroll da saída inteira
  let visible = true;
  let ticking = false;
  let last = Number.NaN;

  const update = () => {
    ticking = false;
    const p = Math.round(Math.min(1, Math.max(0, window.scrollY / distance)) * 1000) / 1000;
    if (p === last) return;
    last = p;
    for (const el of movers) el.style.setProperty('--case-hero-p', String(p));
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  new ResizeObserver(([entry]) => {
    distance = Math.max(1, entry?.contentRect.height ?? probe.offsetHeight);
    hero.dataset.caseHeroScroll = 'js';
    request();
  }).observe(probe);

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    request();
  }).observe(hero);

  window.addEventListener(
    'scroll',
    () => {
      if (visible) request();
    },
    { passive: true },
  );
}
