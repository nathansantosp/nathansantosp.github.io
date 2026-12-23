/*
 * Header que some e volta (CLAUDE.md, "Navegação fixa"; D61; D60).
 *
 * Desce: o header some. Sobe: ele volta na hora. Perto do topo (até a altura
 * do próprio header) ou com um item focado pelo teclado, ele fica.
 *
 * D61 (padrão): o script só troca o data-state; o CSS do Header.astro faz a
 * saída em --duration-long com --ease-exit e a volta em --duration-short com
 * --ease-enter.
 *
 * Desempenho: um listener passivo de scroll, no máximo um requestAnimationFrame
 * por quadro, só scrollY lido no quadro (não força layout) e só um atributo
 * escrito. A altura do header vem de um ResizeObserver, nunca do scroll. Sem
 * JavaScript, o header fica parado e visível.
 *
 * D308: na própria home, os links do header rolam até a seção como os do índice dos cases
 * (smooth-jump.ts), e o logo rola até o topo, em vez de recarregar a página. Enquanto o
 * idioma troca (lang-switch.ts), o scroll que põe a página no ponto certo não o esconde.
 *
 * Movimento reduzido (D60): sem deslocamento. O CSS troca a saída por um fade
 * de opacidade em --duration-short.
 */

import { isPlainClick, smoothJump } from './smooth-jump';

export function setupHeader(header: HTMLElement): void {
  let height = header.offsetHeight;
  let lastY = Math.max(0, window.scrollY);
  let hidden = false;
  let ticking = false;
  let keyboardFocus = false;

  const setHidden = (next: boolean) => {
    if (next === hidden) return;
    hidden = next;
    if (next) header.dataset.state = 'hidden';
    else delete header.dataset.state;
  };

  const update = () => {
    ticking = false;
    // O rebote do iOS dá scrollY negativo: conta como topo.
    const y = Math.max(0, window.scrollY);
    const previous = lastY;
    lastY = y;
    if ('langSwitch' in document.documentElement.dataset) return;

    if (keyboardFocus || y <= height || y < previous) setHidden(false);
    else if (y > previous) setHidden(true);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  new ResizeObserver(([entry]) => {
    height = entry?.borderBoxSize?.[0]?.blockSize ?? header.offsetHeight;
  }).observe(header);

  // Foco pelo teclado num item escondido: o header volta e fica até o foco sair.
  // O clique do mouse também foca o link, mas não casa com :focus-visible.
  header.addEventListener('focusin', (event) => {
    const target = event.target;
    keyboardFocus = target instanceof Element && target.matches(':focus-visible');
    if (keyboardFocus) setHidden(false);
  });
  header.addEventListener('focusout', (event) => {
    if (!header.contains(event.relatedTarget as Node | null)) keyboardFocus = false;
  });

  window.addEventListener('scroll', onScroll, { passive: true });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  header.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest('a');
    if (!link || !isPlainClick(event) || link.hasAttribute('data-lang-choice')) return;
    if (link.pathname !== window.location.pathname) return;
    if (link.hash) {
      if (!reduced.matches && document.getElementById(link.hash.slice(1))) smoothJump();
      return;
    }
    // O logo, já na home.
    event.preventDefault();
    if (window.location.hash) window.history.pushState(null, '', link.href);
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
  });
}
