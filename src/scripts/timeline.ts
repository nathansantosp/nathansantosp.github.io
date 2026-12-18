/*
 * Timeline dos cases (etapa 4b; Cases.astro; D39, D40, D44, D45, D46).
 *
 * A seção presa liga pelo CSS (media query com scripting, movimento e altura),
 * para aparecer pronta no primeiro quadro. Este script:
 *   1. Confere se ela cabe na tela. No desktop, a pilha mais o texto mais alto;
 *      no celular e no tablet, a imagem não pode ficar mais estreita que
 *      --timeline-media-min da largura. Não coube: data-timeline="off", e a
 *      seção vira a lista. Só tenta de novo quando a janela muda de tamanho.
 *   2. Lê o scroll e diz qual item está na tela: um listener passivo, no máximo
 *      um requestAnimationFrame por quadro, só scrollY lido no quadro e só
 *      atributos escritos (data-state de cada item, data-visible das linhas da
 *      pilha, marcadores e --timeline-offset, só quando a etapa muda). O CSS
 *      faz a troca com transform e opacity. As medidas (topo da trilha, altura
 *      de cada linha da pilha) vêm do ResizeObserver, nunca do scroll. Pausa
 *      fora da tela (IntersectionObserver).
 *   3. Enche a linha da timeline (só o transform dela, no mesmo quadro): no
 *      desktop, sempre, até o marcador do item na tela (D86); no celular, só
 *      sem animação por scroll no CSS (Firefox, por exemplo). No desktop, põe
 *      cada marcador na altura da linha dele na pilha; o do item atual, na
 *      altura do ano; os próximos, em fila no pé da linha.
 *   4. Teclado (D44): o link de um item, ao receber o foco, leva o scroll até a
 *      etapa dele. As linhas da pilha que não aparecem ficam inert. A linha
 *      clicada leva ao item, com scroll suave, e a etapa fica presa no destino
 *      até o scroll chegar, para não passar pelos itens do caminho. O endereço
 *      passa a ser o do item, sem nova entrada no histórico (D93). No fim do
 *      scroll, a trajetória consolidada (D87; no celular também, D100) faz o
 *      mesmo nas linhas dos itens, e os marcadores da linha também (D101).
 *   4b. Celular e tablet: deslizar para o lado leva ao item seguinte ou ao
 *      anterior, como num carrossel (D96). O scroll da página continua vertical.
 *   5. Âncoras e volta (D45): passa o id de cada item para o marcador da etapa dele na
 *      trilha, para #cases-<anchor> rolar até o lugar certo. Abriu com a âncora
 *      na URL: vai até o item. Na volta pelo histórico, confere se o navegador
 *      repôs o scroll na trilha e, se não, repõe.
 *   5b. Avisa a etapa na tela (evento timeline:state, { index, summary }; index
 *      −1: virou lista) e, a cada quadro, o progresso do scroll dentro da etapa
 *      do item (onProgress): o slider de comparação das capas
 *      (cover-compare.ts, D122) volta ao início na troca e anda com o scroll.
 *   6. Adianta as imagens (D47): ao chegar numa etapa, a capa dela e a da próxima
 *      (com o raio-x manual, se houver) deixam de ser lazy, para a próxima não chegar vazia na troca. Antes do
 *      a trilha entrar na tela, só a capa do primeiro item carrega.
 *
 * Sem JavaScript ou com movimento reduzido (D60), a seção é a lista e este
 * script não mexe em nada.
 */

/** A mesma condição do CSS (Cases.astro): mudou lá, mude aqui. */
export const STAGE_QUERY =
  '(scripting: enabled) and (prefers-reduced-motion: no-preference) and (min-height: 37.5rem)';
const DESKTOP_QUERY = '(min-width: 75rem), (min-width: 64rem) and (orientation: landscape)';
const SCROLL_TIMELINE = 'animation-timeline: view()';
/** Tempo máximo que a etapa fica presa no destino de um scroll pedido pelo script. */
const PENDING_TIMEOUT = 1500;
/** Celular e tablet: deslocamento lateral mínimo, em px, para o deslizar trocar o item. */
const SWIPE_MIN = 40;

type ItemState = 'past' | 'current' | 'future';

export interface TimelineOptions {
  /** A cada quadro com scroll: o item atual e o progresso dentro da etapa dele (0 a 1). */
  onProgress?: (index: number, local: number) => void;
}

export function setupTimeline(section: HTMLElement, options: TimelineOptions = {}): void {
  const track = section.querySelector<HTMLElement>('[data-timeline-track]');
  const stage = section.querySelector<HTMLElement>('[data-timeline-stage]');
  const items = [...section.querySelectorAll<HTMLElement>('[data-timeline-item]')];
  if (!track || !stage || items.length < 2) return;

  const supported =
    'ResizeObserver' in window &&
    'IntersectionObserver' in window &&
    'inert' in HTMLElement.prototype;
  if (!supported) {
    section.dataset.timeline = 'off';
    return;
  }

  const lines = [...section.querySelectorAll<HTMLElement>('[data-timeline-line]')];
  const gotoLinks = [...section.querySelectorAll<HTMLAnchorElement>('[data-timeline-goto]')];
  const summaryList = section.querySelector<HTMLElement>('[data-timeline-summary]');
  const rail = section.querySelector<HTMLElement>('[data-timeline-rail]');
  const years = section.querySelector<HTMLElement>('.timeline__years');
  const dots = [...section.querySelectorAll<HTMLElement>('[data-timeline-dot]')];
  const anchors = [...section.querySelectorAll<HTMLElement>('[data-timeline-anchor]')];
  const fill = section.querySelector<HTMLElement>('[data-timeline-fill]');
  const medias = items.map((item) => item.querySelector<HTMLElement>('[data-timeline-media]'));
  const contents = items.map((item) => item.querySelector<HTMLElement>('[data-timeline-content]'));
  const ids = items.map((item) => item.id);
  const count = items.length;

  const stageQuery = window.matchMedia(STAGE_QUERY);
  const desktopQuery = window.matchMedia(DESKTOP_QUERY);
  const fallback = !(window.CSS && CSS.supports(SCROLL_TIMELINE));

  let enabled = false; // a seção presa está valendo
  let unfitAt = ''; // tamanho da janela em que ela não coube
  let desktop = desktopQuery.matches;
  let states = count + 1; // etapas: uma por item, mais a trajetória consolidada (D87, D100)
  let top = 0; // topo da trilha no documento
  let distance = 1; // scroll em que a tela fica presa
  let step = 1; // scroll por etapa
  let offsets: number[] = []; // desktop: altura da pilha antes de cada item
  let centers: number[] = []; // desktop: o meio de cada linha da pilha
  let railHeight = 1; // desktop: altura da linha da timeline
  let yearCenter = 0; // desktop: o meio do ano, a partir do topo dele
  let queueGap = 0; // desktop: distância entre os marcadores em fila
  let current = -1; // etapa na tela
  let pending: number | null = null; // etapa presa até o scroll do script chegar
  let pendingTimer = 0;
  let visible = false;
  let ticking = false;
  let lastFill = Number.NaN;
  let hashDone = false;
  let restoreY = Number.NaN; // D45: scroll a repor na volta pelo histórico

  /** Avisa a etapa na tela (index −1: a seção virou lista). Só atributos e eventos. */
  const announce = (index: number, summary: boolean) => {
    section.dispatchEvent(new CustomEvent('timeline:state', { detail: { index, summary } }));
  };

  const viewportKey = () => `${window.innerWidth}x${window.innerHeight}`;

  const setEnabled = (on: boolean) => {
    if (on === enabled) return;
    enabled = on;
    // O fundo de grid mede de novo: a seção trocou de forma (presa ou lista).
    section.dispatchEvent(new Event('grid-bg:measure'));
    current = -1;
    lastFill = Number.NaN;
    delete section.dataset.timelineReady;
    if (on) {
      delete section.dataset.timeline;
      items.forEach((item, index) => {
        item.removeAttribute('id');
        const id = ids[index];
        if (id) anchors[index]?.setAttribute('id', id);
      });
      return;
    }
    section.dataset.timeline = 'off';
    section.removeAttribute('data-summary');
    announce(-1, false);
    anchors.forEach((anchor) => anchor.removeAttribute('id'));
    items.forEach((item, index) => {
      const id = ids[index];
      if (id) item.id = id;
    });
    for (const line of lines) line.inert = false;
    // D134: na lista, o compilado vem depois dos itens, ao alcance de todos.
    if (summaryList) summaryList.inert = false;
    fill?.style.removeProperty('transform');
    stage.style.removeProperty('--timeline-offset');
  };

  /** Cabe na tela? Lê o layout: só no ResizeObserver e no resize. */
  const fits = (stageHeight: number): boolean => {
    const style = getComputedStyle(stage);
    const limit = stageHeight - (Number.parseFloat(style.paddingBlockEnd) || 0) + 1;
    let bottom = 0;
    for (const content of contents) {
      if (content) bottom = Math.max(bottom, content.offsetTop + content.offsetHeight);
    }
    if (desktop) return bottom + (offsets[count - 1] ?? 0) <= limit;

    const media = medias[0];
    if (!media) return bottom <= limit;
    // D85: a imagem preenche a altura que sobra, mas não pode ficar mais baixa
    // que --timeline-media-min da largura, em 3:2.
    const inline =
      (Number.parseFloat(style.paddingInlineStart) || 0) +
      (Number.parseFloat(style.paddingInlineEnd) || 0);
    const share = Number.parseFloat(style.getPropertyValue('--timeline-media-min')) || 0.4;
    const ratio = Number.parseFloat(style.getPropertyValue('--timeline-media-ratio')) || 1.5;
    const minHeight = ((stage.clientWidth - inline) * share) / ratio;
    return bottom <= limit && media.offsetHeight >= minHeight - 1;
  };

  const measure = () => {
    setEnabled(stageQuery.matches && unfitAt !== viewportKey());
    if (!enabled) return;

    const wasDesktop = desktop;
    desktop = desktopQuery.matches;
    states = count + 1;
    const rect = track.getBoundingClientRect();
    const stageHeight = stage.offsetHeight;
    top = rect.top + window.scrollY;
    distance = Math.max(1, rect.height - stageHeight);
    step = distance / states;

    let y = 0;
    offsets = [0];
    centers = [];
    for (const line of lines) {
      centers.push(y + line.offsetHeight / 2);
      y += line.offsetHeight;
      offsets.push(y);
    }
    railHeight = Math.max(1, rail?.offsetHeight ?? 1);
    yearCenter = (years?.offsetHeight ?? 0) / 2;
    queueGap = (offsets[count - 1] ?? 0) / Math.max(1, count - 1);

    if (!fits(stageHeight)) {
      unfitAt = viewportKey();
      setEnabled(false);
      return;
    }
    unfitAt = '';
    if (wasDesktop !== desktop) {
      current = -1;
      lastFill = Number.NaN;
      fill?.style.removeProperty('transform');
      // Fora do desktop o texto não desce abaixo da pilha (e o fundo de grid lê isto).
      if (!desktop) stage.style.removeProperty('--timeline-offset');
    }
    // A altura das linhas pode ter mudado: o texto e os marcadores acompanham.
    if (desktop && current >= 0) {
      setOffset(Math.min(current, count - 1));
      placeDots(Math.min(current, count - 1));
    }
    lastFill = Number.NaN;
    request();
    if (!hashDone) openHash();
    if (Number.isFinite(restoreY)) restoreScroll();
    section.dispatchEvent(new Event('grid-bg:measure'));
  };

  const setOffset = (index: number) => {
    stage.style.setProperty('--timeline-offset', `${offsets[index] ?? 0}px`);
  };

  /** Desktop: a altura do marcador do item atual, quando o item atual é c (D86). */
  const currentY = (c: number) => (c < 0 ? 0 : (offsets[c] ?? 0) + yearCenter);

  /** D86: cada marcador na altura da linha dele na pilha; o atual, na do ano; os
   * próximos, em fila no pé da linha. */
  const placeDots = (index: number) => {
    dots.forEach((dot, i) => {
      const y =
        i < index
          ? (centers[i] ?? 0)
          : i === index
            ? currentY(index)
            : railHeight - (count - i - 0.5) * queueGap;
      dot.style.setProperty('--timeline-dot-y', `${Math.round(y)}px`);
    });
  };

  /** D47: libera a capa de um item (o CSS esconde as demais, e o lazy nativo não as busca). */
  const loadCover = (index: number) => {
    if (!visible) return;
    const item = items[index];
    if (!item || 'near' in item.dataset) return;
    item.dataset.near = '';
    item.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((image) => {
      image.loading = 'eager';
    });
  };

  /** Mostra a etapa s: 0 a count − 1 são os itens; count é a trajetória consolidada. */
  const apply = (s: number) => {
    current = s;
    const summary = s >= count;
    const index = Math.min(s, count - 1);

    items.forEach((item, i) => {
      const state: ItemState = i < index ? 'past' : i === index ? 'current' : 'future';
      if (item.dataset.state !== state) item.dataset.state = state;
    });

    lines.forEach((line, i) => {
      // D87: no fim do desktop, a pilha sai e a trajetória consolidada entra.
      const show = !summary && (desktop ? i < index : i === index - 1);
      line.toggleAttribute('data-visible', show);
      if (line.inert === show) line.inert = !show;
    });

    dots.forEach((dot, i) => {
      dot.toggleAttribute('data-reached', i <= index);
      dot.toggleAttribute('data-current', i === index && !summary);
    });

    stage.toggleAttribute('data-summary', summary);
    // D150: o fundo da seção vai ao #000000 depois que a última linha do compilado
    // aparece (o atraso é do CSS) e volta ao sair dele.
    section.toggleAttribute('data-summary', summary);
    if (summaryList && summaryList.inert === summary) summaryList.inert = !summary;
    if (desktop) {
      setOffset(index);
      placeDots(index);
    }
    // D47: a capa do item e a da próxima carregam quando a etapa chega, e não antes.
    loadCover(index);
    loadCover(index + 1);
    // O fundo de grid troca as linhas do palco pelas do item atual (sem ler layout).
    section.dispatchEvent(new Event('grid-bg:state'));
    // O slider de comparação das capas (cover-compare.ts) volta ao início na capa nova.
    announce(index, summary);
  };

  const update = () => {
    ticking = false;
    if (!enabled) return;

    const progress = Math.min(1, Math.max(0, (window.scrollY - top) / distance));
    let s = Math.min(states - 1, Math.floor(progress * states));
    if (pending !== null) {
      if (s === pending) pending = null;
      else s = pending;
    }
    if (s !== current) apply(s);

    // Primeiro quadro pronto sem transição; depois do load (a volta de um case
    // restaura o scroll até lá, D45), as trocas animam.
    if (!('timelineReady' in section.dataset) && document.readyState === 'complete') {
      window.requestAnimationFrame(() => {
        if (enabled) section.dataset.timelineReady = '';
      });
    }

    if (fill && desktop) {
      // D86: no centro da etapa i, a linha chega ao marcador do item i; entre duas
      // etapas, vai de um marcador ao outro.
      const f = Math.min(count - 1, Math.max(-1, progress * states - 0.5));
      const low = Math.floor(f);
      const y =
        currentY(low) + (currentY(Math.min(count - 1, low + 1)) - currentY(low)) * (f - low);
      const value = Math.round((y / railHeight) * 1000) / 1000;
      if (value !== lastFill) {
        lastFill = value;
        fill.style.transform = `scaleY(${value})`;
      }
    } else if (fill && fallback) {
      // Igual ao CSS: i / (count − 1) no centro da etapa i.
      const raw = (progress * states - 0.5) / (count - 1);
      const value = Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000;
      if (value !== lastFill) {
        lastFill = value;
        fill.style.transform = `scaleX(${value})`;
      }
    }

    // D122: o progresso dentro da etapa do item atual (só números, sem layout).
    if (options.onProgress && s < count) {
      options.onProgress(s, Math.min(1, Math.max(0, progress * states - s)));
    }
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  const release = () => {
    window.clearTimeout(pendingTimer);
    if (pending === null) return;
    pending = null;
    request();
  };

  /** Leva o scroll até a etapa de um item; a etapa fica presa no destino até chegar. */
  const goTo = (index: number, behavior: ScrollBehavior, defer = false) => {
    pending = index;
    if (index !== current) apply(index);
    window.clearTimeout(pendingTimer);
    pendingTimer = window.setTimeout(release, PENDING_TIMEOUT);
    const scroll = () => {
      pending = index;
      window.scrollTo({ top: Math.round(top + (index + 0.5) * step), behavior });
    };
    // No foco, o navegador ainda rola até o elemento focado depois do focusin: a
    // rolagem da timeline vem no quadro seguinte, para valer a dela.
    if (defer) window.requestAnimationFrame(scroll);
    else scroll();
  };

  /** Repõe o scroll guardado na saída, se o navegador caiu em outro lugar (D45). */
  const restoreScroll = () => {
    const y = restoreY;
    restoreY = Number.NaN;
    if (y < top || y > top + distance || Math.abs(window.scrollY - y) <= 2) return;
    // Reabre já no item, sem a troca animada.
    delete section.dataset.timelineReady;
    current = -1;
    window.scrollTo({ top: y, behavior: 'instant' });
  };

  /** Abriu com #cases-<anchor> na URL: vai até o item (a âncora já mudou de lugar). */
  const openHash = () => {
    hashDone = true;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const index = hash ? ids.indexOf(hash) : -1;
    if (index >= 0) goTo(index, 'instant');
  };

  // Medidas: a trilha, a tela, as linhas da pilha, o texto de cada item, o ano e
  // a página (o que muda acima da seção mexe no topo da trilha).
  const resizeObserver = new ResizeObserver(measure);
  for (const element of [document.body, track, stage, years, ...lines, ...contents]) {
    if (element) resizeObserver.observe(element);
  }
  window.addEventListener('resize', measure, { passive: true });
  stageQuery.addEventListener('change', measure);
  desktopQuery.addEventListener('change', measure);
  window.addEventListener('load', request, { once: true });

  // D45: a volta de um case reabre no mesmo item. O navegador restaura o scroll,
  // mas pode prender a posição a um elemento e corrigi-la quando o layout muda
  // depois (fonte, CSS tardio): com a tela presa, esse elemento mente o lugar.
  // Ao sair, guarda o scroll se ele estava na trilha; ao voltar pelo histórico
  // (sem o cache de página, que já volta pronto), repõe se o navegador caiu
  // em outro lugar. Fora da trilha, nada muda.
  const storageKey = `timeline:${window.location.pathname}`;
  window.addEventListener('pagehide', () => {
    try {
      const y = window.scrollY;
      if (enabled && y >= top && y <= top + distance) sessionStorage.setItem(storageKey, String(y));
      else sessionStorage.removeItem(storageKey);
    } catch {
      // Sem sessionStorage (modo privado antigo): fica a restauração do navegador.
    }
  });
  const restoreBack = () => {
    const [navigation] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    if (navigation?.type !== 'back_forward') return;
    let saved = Number.NaN;
    try {
      saved = Number(sessionStorage.getItem(storageKey) ?? Number.NaN);
    } catch {
      return;
    }
    if (!Number.isFinite(saved)) return;
    restoreY = saved;
    if (enabled) restoreScroll();
  };
  // O script pode rodar depois do pageshow (módulo carregado tarde): aí confere já.
  if (document.readyState === 'complete') restoreBack();
  else {
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) restoreBack();
    });
  }

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible && current >= 0) {
      loadCover(current);
      loadCover(current + 1);
    }
    request();
  }).observe(track);

  window.addEventListener(
    'scroll',
    () => {
      if (visible) request();
    },
    { passive: true },
  );

  // Qualquer gesto da pessoa solta a etapa presa pelo script.
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const) {
    window.addEventListener(type, release, { passive: true });
  }
  if ('onscrollend' in window) window.addEventListener('scrollend', release, { passive: true });

  // D44: o link de um item recebeu o foco; a timeline vai até ele.
  stage.addEventListener('focusin', (event) => {
    if (!enabled) return;
    const target = event.target instanceof Element ? event.target : null;
    const item = target?.closest<HTMLElement>('[data-timeline-item]');
    const index = item ? items.indexOf(item) : -1;
    if (index < 0 || index === current) return;
    goTo(index, 'instant', true);
  });

  // D96: no celular e no tablet, deslizar para o lado troca o item, como num
  // carrossel: para a esquerda, o seguinte; para a direita, o anterior. Só conta
  // um gesto mais lateral que vertical; o resto é o scroll de sempre.
  let swipeX = 0;
  let swipeY = 0;
  let swiping = false;
  stage.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.touches[0];
      // O gesto que começa na barra do slider de comparação (D122) é dela.
      const onSlider =
        event.target instanceof Element && event.target.closest('[data-compare-handle]') !== null;
      swiping = enabled && !desktop && !onSlider && event.touches.length === 1 && Boolean(touch);
      if (!swiping || !touch) return;
      swipeX = touch.clientX;
      swipeY = touch.clientY;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    (event) => {
      const touch = event.changedTouches[0];
      if (!swiping || !touch || !enabled || desktop) return;
      swiping = false;
      const dx = touch.clientX - swipeX;
      const dy = touch.clientY - swipeY;
      if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      // Depois do último item vem a trajetória consolidada (D100).
      const index = Math.min(Math.max(current, 0), states - 1) + (dx < 0 ? 1 : -1);
      if (index >= 0 && index < states) goTo(index, 'smooth');
    },
    { passive: true },
  );
  stage.addEventListener('touchcancel', () => (swiping = false), { passive: true });

  // Linha da pilha, da trajetória ou marcador da linha: leva ao item, e o endereço
  // passa a ser o dele (D93). O foco vai para o link do item ou, sem link, para o
  // título dele, também no clique do mouse: a linha some e o marcador fica numa
  // parte escondida do leitor de tela, e nenhum dos dois pode ficar com o foco
  // (senão o próximo Tab parte dali e volta ao primeiro item).
  gotoLinks.forEach((link) => {
    const index = Number(link.dataset.timelineGoto);
    link.addEventListener('click', (event) => {
      if (!enabled) return;
      event.preventDefault();
      goTo(index, 'smooth');
      const id = ids[index];
      if (id) window.history.replaceState(window.history.state, '', `#${id}`);
      const item = items[index];
      const focusTarget =
        item?.querySelector<HTMLElement>('a.timeline__button') ??
        item?.querySelector<HTMLElement>('[data-timeline-title]');
      focusTarget?.focus({ preventScroll: true });
    });
  });
}
