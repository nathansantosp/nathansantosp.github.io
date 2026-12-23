/*
 * Movimento do hero (4a). O CSS faz os dois movimentos (Hero.astro):
 *   - entrada ao carregar: animação de tempo, a partir do primeiro quadro;
 *   - saída ligada ao scroll (animation-timeline: view()): o nome sai pelas
 *     laterais, a chamada e o local somem bem antes do hero sair.
 * Este script:
 *   1. Se a página abre já rolada (voltar do navegador, link com âncora), liga
 *      data-hero-enter="off": a entrada de quem já está fora da tela não roda,
 *      e nada salta.
 *   2. Sem animação por scroll no CSS (Firefox, por exemplo), faz a mesma saída:
 *      um listener passivo, no máximo um requestAnimationFrame por quadro,
 *      scrollY lido no quadro e só uma variável (--hero-p) escrita nos 4
 *      elementos que se movem; o CSS converte em transform e opacity. Medidas
 *      só no ResizeObserver, nunca no scroll. Pausa fora da tela.
 *
 * Sem JavaScript ou com movimento reduzido (D60), nada se move nem se esconde.
 */

const SCROLL_TIMELINE = 'animation-timeline: view()';

export function setupHero(section: HTMLElement): void {
  const markScrolled = () => {
    if (window.scrollY > 2 || 'langSwitch' in document.documentElement.dataset)
      section.dataset.heroEnter = 'off';
  };
  markScrolled();
  window.addEventListener('load', markScrolled, { once: true });

  const fallback = !(window.CSS && CSS.supports(SCROLL_TIMELINE));
  if (!fallback || !('ResizeObserver' in window)) return;

  // Os elementos que se movem. O hero em spec (hero-spec.ts) põe
  // uma cópia do hero e avisa com hero:refresh: ela passa a se mover junto.
  const query = (kind: 'name' | 'text') => [
    ...section.querySelectorAll<HTMLElement>(`[data-hero-exit="${kind}"]`),
  ];
  let names = query('name');
  let texts = query('text');

  // Medidas em px e fatores, atualizados só no ResizeObserver.
  let top = 0;
  let height = 1;
  let endName = 1;
  let endText = 1;
  let visible = false;
  let ticking = false;
  let lastName = Number.NaN;
  let lastText = Number.NaN;

  const share = (style: CSSStyleDeclaration, name: string): number => {
    const value = Number.parseFloat(style.getPropertyValue(name)) / 100;
    return Number.isFinite(value) && value > 0 ? value : 1;
  };

  const measure = () => {
    const style = getComputedStyle(section);
    const rect = section.getBoundingClientRect();
    top = rect.top + window.scrollY;
    height = Math.max(1, rect.height);
    endName = share(style, '--hero-exit-name');
    endText = share(style, '--hero-exit-text');
    section.dataset.heroScroll = 'js';
  };

  // O mesmo cálculo do exit do view() do CSS: 0 quando o topo do hero está no
  // topo da janela, 1 quando o pé dele chega lá.
  const update = () => {
    ticking = false;
    const exit = Math.min(1, Math.max(0, (window.scrollY - top) / height));
    const name = Math.round(Math.min(1, exit / endName) * 1000) / 1000;
    const text = Math.round(Math.min(1, exit / endText) * 1000) / 1000;
    if (name !== lastName) {
      lastName = name;
      for (const el of names) el.style.setProperty('--hero-p', String(name));
    }
    if (text !== lastText) {
      lastText = text;
      for (const el of texts) el.style.setProperty('--hero-p', String(text));
    }
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  new ResizeObserver(() => {
    measure();
    request();
  }).observe(section);

  section.addEventListener('hero:refresh', () => {
    names = query('name');
    texts = query('text');
    lastName = Number.NaN;
    lastText = Number.NaN;
    request();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    request();
  }).observe(section);

  window.addEventListener(
    'scroll',
    () => {
      if (visible) request();
    },
    { passive: true },
  );
}
