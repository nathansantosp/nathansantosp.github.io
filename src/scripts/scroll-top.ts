/*
 * Botão de voltar ao topo (D189; ScrollTop.astro).
 *
 * 1. Aparece depois da 3ª dobra: um IntersectionObserver na régua de 1px do
 *    topo da página, com a janela esticada SCREENS telas para cima
 *    (rootMargin em % da altura da janela). Enquanto a régua está nessa faixa,
 *    o scroll não passou de 3 telas; quando sai, o botão aparece. Nada é
 *    medido no scroll; a troca só escreve o data-state (o movimento é do CSS).
 * 2. Some sobre o que tem uma ação fixa no pé da tela: os elementos com
 *    data-scroll-top-avoid (a timeline da home, que no celular prende o
 *    "Ver case" embaixo, e o LinkedIn da hero num celular baixo). Outro IntersectionObserver, com a janela reduzida à
 *    faixa de baixo (AVOID_STRIP), onde o botão fica: enquanto um deles passa
 *    por ela, o botão não aparece.
 *    O botão de tema (ThemeToggle.astro, D290) some junto, abaixo de 75rem.
 * 3. Clique: sobe até o topo, suave (scrollTo com behavior 'smooth'), ou
 *    direto com movimento reduzido. O foco vai para o <main> (o destino do
 *    skip link, #conteudo), com preventScroll: sem salto, e o próximo Tab
 *    segue do começo do conteúdo, e não do botão que vai sumir.
 *
 * Sem JavaScript, o botão não aparece. No desktop (≥ 75rem), o CSS o esconde.
 */

const SCREENS = 3; // telas de scroll antes de o botão aparecer (D189)
const AVOID_STRIP = 12; // % de baixo da janela em que o botão fica (48px + 16px)

export function setupScrollTop(): void {
  const box = document.querySelector<HTMLElement>('[data-scroll-top]');
  const button = box?.querySelector<HTMLButtonElement>('[data-scroll-top-button]');
  const probe = document.querySelector<HTMLElement>('[data-scroll-top-probe]');
  if (!box || !button || !probe || !('IntersectionObserver' in window)) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // O botão de tema, no outro canto (D290), cede o pé da tela junto.
  const themes = document.querySelectorAll('[data-theme-float]:not(.theme-float--inline)');
  let past = false;
  const covering = new Set<Element>();
  const update = () => {
    if (past && covering.size === 0) box.setAttribute('data-state', 'visible');
    else box.removeAttribute('data-state');
    for (const theme of themes) theme.toggleAttribute('data-avoid', covering.size > 0);
  };

  new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      past = !entry.isIntersecting;
      update();
    },
    { rootMargin: `${SCREENS * 100}% 0px 0px 0px`, threshold: 0 },
  ).observe(probe);

  const avoid = document.querySelectorAll('[data-scroll-top-avoid]');
  if (avoid.length > 0) {
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting) covering.add(record.target);
          else covering.delete(record.target);
        }
        update();
      },
      { rootMargin: `-${100 - AVOID_STRIP}% 0px 0px 0px`, threshold: 0 },
    );
    for (const element of avoid) observer.observe(element);
  }

  button.addEventListener('click', () => {
    // O foco antes da rolagem: uma troca de foco no meio da rolagem suave
    // poderia interrompê-la.
    const main = document.getElementById('conteudo') ?? document.querySelector('main');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
  });
}
