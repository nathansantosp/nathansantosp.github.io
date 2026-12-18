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
 * 3. Rolagem lateral (pedido do Nathan, etapa 8; em todo navegador e também
 *    com movimento reduzido): cada linha é um contêiner com overflow-x: auto
 *    (o dedo e o trackpad rolam nativos). Este script:
 *    - começa a linha uma volta adiante (as telas de uma cópia; o mesmo quadro),
 *      para dar para rolar para os dois lados;
 *    - quando a rolagem para (scrollend, ou 150ms sem scroll onde ele não
 *      existe), volta ou avança uma volta inteira se ela passou de meia volta
 *      de distância do começo: sem salto visível, a fila não acaba. Nada é
 *      feito durante a rolagem (não quebra a inércia do toque);
 *    - arrasta com o mouse (ponteiro capturado; o toque e a caneta ficam com a
 *      rolagem nativa);
 *    - as setas para os lados andam uma tela (suave; direto com movimento
 *      reduzido).
 *    A volta (em px) vem de um ResizeObserver, nunca medida no scroll.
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

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const ticker of tickers) {
    for (const scroller of ticker.querySelectorAll<HTMLElement>('[data-ticker-scroller]')) {
      setupScroller(scroller, reduce);
    }
  }

  if (window.CSS && CSS.supports(VIEW_TIMELINE)) return;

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

/** Sem rolagem há QUIET ms: o fim da rolagem onde não há scrollend. */
const QUIET = 150;

/** Rolagem lateral de uma linha do ticker (item 3 acima). */
function setupScroller(scroller: HTMLElement, reduce: MediaQueryList): void {
  const track = scroller.querySelector<HTMLElement>('.ticker__track');
  const items = track ? ([...track.children] as HTMLElement[]) : [];
  const count = Number(scroller.dataset.tickerPeriod);
  if (!track || !count || items.length <= count) return;

  /** Uma volta (as telas de uma cópia, com os gaps) e uma tela, em px. */
  let period = 0;
  let step = 0;

  /** Traz a rolagem para perto de uma volta adiante, sem mudar o quadro. */
  const wrap = () => {
    if (period <= 0) return;
    const left = scroller.scrollLeft;
    const next = left - period * Math.round((left - period) / period);
    if (Math.abs(next - left) > 0.5) scroller.scrollLeft = next;
  };

  const sizes = new ResizeObserver(() => {
    const first = items[0];
    const loop = items[count];
    const second = items[1];
    if (!first || !loop || !second) return;
    const old = period;
    period = loop.offsetLeft - first.offsetLeft;
    step = second.offsetLeft - first.offsetLeft;
    if (period <= 0) return;
    if (old <= 0) {
      // Primeira medida: uma volta adiante.
      scroller.scrollLeft = period;
    } else if (old !== period) {
      // Redimensionou: a mesma fração da volta, na volta nova.
      scroller.scrollLeft = period + ((scroller.scrollLeft % old) / old) * period;
    }
  });
  sizes.observe(scroller);
  sizes.observe(items[0]);

  // Fim da rolagem: scrollend onde existe; senão, QUIET ms sem scroll.
  if ('onscrollend' in window) {
    scroller.addEventListener('scrollend', () => {
      wrap();
    });
  } else {
    let timer = 0;
    scroller.addEventListener(
      'scroll',
      () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          wrap();
        }, QUIET);
      },
      { passive: true },
    );
  }

  // Arrastar com o mouse (o toque e a caneta rolam nativos).
  scroller.dataset.tickerDrag = '';
  let dragId = -1;
  let startX = 0;
  let startLeft = 0;
  scroller.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    event.preventDefault(); // sem seleção de texto nem arrasto da imagem
    dragId = event.pointerId;
    startX = event.clientX;
    startLeft = scroller.scrollLeft;
    try {
      scroller.setPointerCapture(dragId);
    } catch {
      // ponteiro que já saiu: arrasta sem captura
    }
    scroller.dataset.tickerDragging = '';
  });
  scroller.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== dragId) return;
      scroller.scrollLeft = startLeft - (event.clientX - startX);
    },
    { passive: true },
  );
  const stop = (event: PointerEvent) => {
    if (event.pointerId !== dragId) return;
    dragId = -1;
    delete scroller.dataset.tickerDragging;
    wrap();
  };
  scroller.addEventListener('pointerup', stop);
  scroller.addEventListener('pointercancel', stop);

  // Setas: uma tela por vez.
  scroller.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || step <= 0) return;
    event.preventDefault();
    scroller.scrollBy({
      left: event.key === 'ArrowRight' ? step : -step,
      behavior: reduce.matches ? 'instant' : 'smooth',
    });
  });
}
