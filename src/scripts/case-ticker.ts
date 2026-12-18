/*
 * Ticker de telas da página de case (etapa 5c, D50; CaseTicker.astro).
 *
 * 1. Imagens: as telas são lazy, mas a que está fora da janela do ticker
 *    (cortada pelo overflow: clip) só carregaria ao entrar nela, já com o
 *    ticker andando. Quando o ticker chega a uma tela de distância, todas
 *    passam para eager (são leves, e as cópias usam o mesmo arquivo).
 * 2. Movimento: o CSS faz sozinho onde há animation-timeline (view()). Sem
 *    esse suporte (Firefox, por exemplo), este script: listener passivo, no
 *    máximo um requestAnimationFrame por quadro, só com o ticker na tela
 *    (IntersectionObserver), e uma variável (--ticker-p, de 0 a 1: do ticker
 *    entrando pelo pé da tela até sair pelo topo) que o CSS converte em
 *    transform. A posição vem sempre do scroll: para quando o scroll para, e a
 *    página aberta já rolada começa no ponto certo. Com movimento reduzido
 *    (D60), nada anda (o CSS só converte a variável sem movimento reduzido).
 */
const VIEW_TIMELINE = 'animation-timeline: view()';

export function setupCaseTickers(root: ParentNode = document): void {
  const tickers = [...root.querySelectorAll<HTMLElement>('[data-ticker]:not([data-ticker-on])')];
  if (tickers.length === 0) return;
  for (const ticker of tickers) ticker.dataset.tickerOn = '';

  const near = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const img of entry.target.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) {
          img.loading = 'eager';
        }
        near.unobserve(entry.target);
      }
    },
    { rootMargin: '100% 0px' },
  );
  for (const ticker of tickers) near.observe(ticker);

  if (window.CSS && CSS.supports(VIEW_TIMELINE)) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set<HTMLElement>();
  const last = new WeakMap<HTMLElement, number>();
  let ticking = false;

  const update = () => {
    ticking = false;
    if (reduce.matches) return;
    const vh = window.innerHeight;
    for (const ticker of visible) {
      const rect = ticker.getBoundingClientRect();
      const raw = (vh - rect.top) / Math.max(1, vh + rect.height);
      const p = Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000;
      if (last.get(ticker) === p) continue;
      last.set(ticker, p);
      ticker.style.setProperty('--ticker-p', String(p));
    }
  };

  const request = () => {
    if (ticking || visible.size === 0) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  const onScreen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const ticker = entry.target as HTMLElement;
      if (entry.isIntersecting) visible.add(ticker);
      else visible.delete(ticker);
    }
    request();
  });

  for (const ticker of tickers) {
    ticker.dataset.tickerScroll = 'js';
    onScreen.observe(ticker);
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  reduce.addEventListener('change', request);
}
