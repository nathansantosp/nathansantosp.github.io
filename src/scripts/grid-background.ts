/*
 * Fundo de grid (D105; GridBackground.astro). As verticais são só CSS. Este
 * script:
 *   1. Desenha as horizontais, presas ao conteúdo: uma divisa no topo de cada
 *      seção (menos a primeira e as com data-grid-seam="off", D207), o pé do header no topo da página, a divisa no
 *      pé da última seção com o grid (D112: o rodapé é sólido, sem grid, e as
 *      linhas terminam nessa divisa) e as bordas
 *      de cima e de baixo de cada elemento marcado com data-grid-edge (no
 *      "glyph", os limites das letras desenhadas, medidos como no recuo ótico,
 *      com sondas fora do elemento).
 *      A linha de cima fica logo acima da caixa e a de baixo logo abaixo, para
 *      o fundo sólido do bloco (.grid-bg-text; no hero não há, D144) não
 *      cobri-las. Linhas a menos de
 *      4px uma da outra viram uma só.
 *   2. Põe as linhas de uma área presa dentro dela, para andarem junto:
 *      - [data-grid-stage] posicionado (o palco da timeline, preso; o texto da
 *        chamada, que rola mais devagar): um contêiner dentro do próprio palco;
 *      - [data-grid-sticky] preso (a chamada e o texto do Sobre, no desktop):
 *        uma sombra sticky ao lado do bloco (.grid-bg-ghost), no mesmo lugar do
 *        grid e com a mesma altura, por baixo de todo o conteúdo.
 *      Na timeline presa, só aparecem as linhas do item atual (ou da pilha e da
 *      trajetória consolidada que estão na tela): as medidas de todos os itens
 *      saem juntas no resize e a troca só escolhe entre elas, sem ler layout.
 *   3. Pausa os trechos de luz das seções fora da tela e com a aba escondida.
 *   4. Avisa a seção (grid-bg:drawn) a cada redesenho: o hero copia as linhas
 *      para a área de pontos e a lupa as lê (D148, D149).
 *
 * Medidas só no ResizeObserver, no fonts.ready, no resize e nos avisos da
 * timeline (grid-bg:measure); nunca no scroll. As medidas descontam o transform
 * de cada elemento (entradas, saídas e trocas que estejam no meio), então dão o
 * lugar de repouso. Escrita só de transform e opacity nas linhas.
 */

const MERGE = 4; // px: linhas mais próximas que isso viram uma só
const RUNNER_LINE = 1; // a horizontal que leva o trecho de luz em cada contêiner

type Gate = 'item' | 'line' | 'summary';

interface Edge {
  y: number; // topo da faixa de 1px, no anfitrião, em repouso
  shift: boolean; // soma o --timeline-offset do palco (texto abaixo da pilha)
  gate: HTMLElement | null;
  kind: Gate | null;
}

interface Host {
  frame: HTMLElement; // o que dá as coordenadas (seção, palco ou bloco preso)
  container: HTMLElement;
  edges: Edge[];
  stage: HTMLElement | null; // palco da timeline (para escolher as linhas)
}

let canvas: CanvasRenderingContext2D | null = null;

function matrixOf(element: Element): DOMMatrixReadOnly | null {
  const value = getComputedStyle(element).transform;
  return value && value !== 'none' ? new DOMMatrixReadOnly(value) : null;
}

/** A caixa do elemento no anfitrião, sem os transforms dele e dos pais até o anfitrião. */
function restBox(element: Element, frame: Element, frameTop: number) {
  const rect = element.getBoundingClientRect();
  let top = rect.top - frameTop;
  let height = rect.height;
  const own = matrixOf(element);
  if (own) {
    const scale = own.d || 1;
    const origin = Number.parseFloat(getComputedStyle(element).transformOrigin.split(' ')[1] ?? '');
    height /= scale;
    top -= own.f + (Number.isFinite(origin) ? origin : 0) * (1 - scale);
  }
  for (let node = element.parentElement; node && node !== frame; node = node.parentElement) {
    const matrix = matrixOf(node);
    if (matrix) top -= matrix.f;
  }
  return { top, bottom: top + height };
}

/**
 * Limites das letras desenhadas, na caixa de cada elemento (blocos de uma linha
 * de texto): a altura acima e abaixo da linha de base vem do measureText
 * (actualBoundingBox), como no recuo ótico do hero; a linha de base, de uma
 * sonda fora do elemento. Nada é inserido no elemento (o h1 do hero fica
 * intocado para a leitura de tela): cada sonda é uma linha vazia, aria-hidden e
 * invisível, no fim do body, com a mesma fonte, tamanho e entrelinha do
 * elemento; um marcador de tamanho zero na linha de base dela dá a distância do
 * topo da linha até a base, a mesma do elemento (o strut da linha é o mesmo).
 * Todas as sondas entram juntas: uma leitura de layout só.
 */
function glyphBoxes(elements: HTMLElement[]) {
  const boxes = new Map<HTMLElement, { top: number; bottom: number }>();
  canvas ??= document.createElement('canvas').getContext('2d');
  if (!canvas || elements.length === 0) return boxes;

  const jobs = elements
    .map((element) => ({ element, text: element.textContent?.trim() ?? '' }))
    .filter((job) => job.text);
  const styles = jobs.map((job) => getComputedStyle(job.element));

  const probes = document.createElement('div');
  probes.setAttribute('aria-hidden', 'true');
  probes.style.cssText =
    'position:absolute;inset-block-start:0;inset-inline-start:0;visibility:hidden;pointer-events:none;contain:layout style';
  const markers = styles.map((style) => {
    const line = document.createElement('div');
    line.style.cssText = 'display:block;margin:0;padding:0;border:0;white-space:nowrap';
    line.style.fontStyle = style.fontStyle;
    line.style.fontWeight = style.fontWeight;
    line.style.fontStretch = style.fontStretch;
    line.style.fontSize = style.fontSize;
    line.style.fontFamily = style.fontFamily;
    line.style.lineHeight = style.lineHeight;
    const marker = document.createElement('span');
    marker.style.cssText =
      'display:inline-block;inline-size:0;block-size:0;vertical-align:baseline';
    line.append(marker);
    probes.append(line);
    return { line, marker };
  });
  document.body.append(probes);
  const baselines = markers.map(
    ({ line, marker }) => marker.getBoundingClientRect().bottom - line.getBoundingClientRect().top,
  );
  probes.remove();

  jobs.forEach(({ element, text }, i) => {
    const style = styles[i];
    const baseline = baselines[i];
    if (!style || baseline === undefined || !canvas) return;
    // A linha começa depois do padding e da borda de cima do elemento.
    const inset =
      (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.borderTopWidth) || 0);
    canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = canvas.measureText(text);
    boxes.set(element, {
      top: inset + baseline - metrics.actualBoundingBoxAscent,
      bottom: inset + baseline + metrics.actualBoundingBoxDescent,
    });
  });
  return boxes;
}

function setupSection(
  section: HTMLElement,
  layer: HTMLElement,
  index: number,
  last: boolean,
): void {
  const sectionLines = layer.querySelector<HTMLElement>('[data-grid-lines]');
  if (!sectionLines) return;

  const containers = new Map<HTMLElement, HTMLElement>(); // palco → contêiner
  const ghosts = new Map<HTMLElement, HTMLElement>(); // bloco preso → sombra
  let hosts: Host[] = [];
  let queued = false;

  const runnerStyle = `--run-x: ${10 + ((index * 23) % 50)}%; --run-speed: ${1 + (index % 3) * 0.15}; --run-delay: ${-((0.3 + index * 0.17) % 1).toFixed(2)}`;

  const containerIn = (parent: HTMLElement, animate: boolean): HTMLElement => {
    let container = containers.get(parent);
    if (!container) {
      container = document.createElement('div');
      container.className = animate ? 'grid-lines grid-lines--animate' : 'grid-lines';
      container.setAttribute('aria-hidden', 'true');
      parent.prepend(container);
      containers.set(parent, container);
    }
    return container;
  };

  const ghostOf = (sticky: HTMLElement): HTMLElement => {
    let ghost = ghosts.get(sticky);
    if (!ghost) {
      ghost = document.createElement('div');
      ghost.className = 'grid-bg-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      sticky.before(ghost);
      ghosts.set(sticky, ghost);
    }
    return ghost;
  };

  const snap = (value: number) => {
    const ratio = window.devicePixelRatio || 1;
    return Math.round(value * ratio) / ratio;
  };

  const shown = (edge: Edge, stage: HTMLElement | null) => {
    if (!edge.gate || !stage) return true;
    const summary = stage.hasAttribute('data-summary');
    if (edge.kind === 'item') return edge.gate.dataset.state === 'current' && !summary;
    if (edge.kind === 'line') return edge.gate.hasAttribute('data-visible');
    return summary;
  };

  /** Escolhe as linhas do anfitrião e escreve só transform e opacity. */
  const render = (host: Host) => {
    const offset = host.stage
      ? Number.parseFloat(host.stage.style.getPropertyValue('--timeline-offset')) || 0
      : 0;
    const ys = host.edges
      .filter((edge) => shown(edge, host.stage))
      .map((edge) => edge.y + (edge.shift ? offset : 0))
      .sort((a, b) => a - b);
    // Linhas a menos de MERGE da primeira do grupo viram uma só, no meio do grupo:
    // o pé de um bloco e o topo do seguinte (1px de diferença) ficam a meio pixel.
    const merged: number[] = [];
    let first = Number.NaN;
    let lastY = Number.NaN;
    for (const y of ys) {
      if (y - first < MERGE) {
        lastY = y;
        merged[merged.length - 1] = (first + lastY) / 2;
        continue;
      }
      first = y;
      lastY = y;
      merged.push(y);
    }

    const lines = [...host.container.querySelectorAll<HTMLElement>(':scope > .grid-line')];
    while (lines.length < merged.length) {
      const line = document.createElement('div');
      line.className = 'grid-line';
      host.container.append(line);
      lines.push(line);
    }
    lines.forEach((line, i) => {
      const y = merged[i];
      if (y === undefined) {
        // No palco, a linha que sobra some (e volta) com a troca; fora dele, sai.
        if (host.stage) line.style.opacity = '0';
        else line.remove();
        return;
      }
      line.style.transform = `translate3d(0, ${snap(y)}px, 0)`;
      line.style.removeProperty('opacity');
    });

    if (!host.container.querySelector('.grid-bg__run') && merged.length > 0) {
      const runner = document.createElement('span');
      runner.className = 'grid-bg__run grid-bg__run--x';
      runner.setAttribute('style', runnerStyle);
      lines[Math.min(RUNNER_LINE, merged.length - 1)]?.append(runner);
    }
  };

  const measure = () => {
    const box = layer.getBoundingClientRect();
    const sectionTop = section.getBoundingClientRect().top;

    // Elementos marcados desta seção (sem a cópia da lente do hero). Com
    // data-grid-edge-until="75rem", o elemento só marca linhas abaixo dessa
    // largura (D165: no desktop, os anos e a empresa do case ficam na altura do
    // título, e as linhas dele bastam).
    const elements = [...section.querySelectorAll<HTMLElement>('[data-grid-edge]')].filter(
      (element) =>
        !element.closest('[data-lens]') &&
        !(
          element.dataset.gridEdgeUntil &&
          window.matchMedia(`(min-width: ${element.dataset.gridEdgeUntil})`).matches
        ),
    );

    // Primeiro as letras (as sondas entram e saem do body): uma leitura de layout.
    const glyphs = glyphBoxes(elements.filter((element) => element.dataset.gridEdge === 'glyph'));

    const byFrame = new Map<HTMLElement, Host>();
    const writes: Array<() => void> = [];

    const sectionHost: Host = {
      frame: layer,
      container: sectionLines,
      edges: [],
      stage: null,
    };
    byFrame.set(layer, sectionHost);

    const hostFor = (element: HTMLElement): Host => {
      const stage = element.closest<HTMLElement>('[data-grid-stage]');
      if (stage && section.contains(stage) && getComputedStyle(stage).position !== 'static') {
        let host = byFrame.get(stage);
        if (!host) {
          const rect = stage.getBoundingClientRect();
          const timeline = stage.hasAttribute('data-timeline-stage');
          const container = containerIn(stage, timeline);
          writes.push(() => {
            container.style.setProperty('--grid-lines-x', `${box.left - rect.left}px`);
            container.style.setProperty('--grid-lines-width', `${box.width}px`);
          });
          host = { frame: stage, container, edges: [], stage: timeline ? stage : null };
          byFrame.set(stage, host);
        }
        return host;
      }

      const sticky = element.closest<HTMLElement>('[data-grid-sticky]');
      if (sticky && section.contains(sticky)) {
        const style = getComputedStyle(sticky);
        if (style.position === 'sticky') {
          let host = byFrame.get(sticky);
          if (!host) {
            const rect = sticky.getBoundingClientRect();
            const ghost = ghostOf(sticky);
            const container = containerIn(ghost, false);
            const place = {
              top: style.top,
              gridColumnStart: style.gridColumnStart,
              gridColumnEnd: style.gridColumnEnd,
              gridRowStart: style.gridRowStart,
              gridRowEnd: style.gridRowEnd,
              alignSelf: style.alignSelf,
              justifySelf: style.justifySelf,
              inlineSize: `${rect.width}px`,
              blockSize: `${rect.height}px`,
            };
            writes.push(() => {
              Object.assign(ghost.style, place);
              container.style.setProperty('--grid-lines-x', `${box.left - rect.left}px`);
              container.style.setProperty('--grid-lines-width', `${box.width}px`);
            });
            host = { frame: sticky, container, edges: [], stage: null };
            byFrame.set(sticky, host);
          }
          return host;
        }
      }
      return sectionHost;
    };

    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue; // fora do layout (display: none)
      const host = hostFor(element);
      const frameTop = host.frame === layer ? box.top : host.frame.getBoundingClientRect().top;
      const rest = restBox(element, host.frame, frameTop);
      let top = rest.top;
      let bottom = rest.bottom;
      const glyph = glyphs.get(element);
      if (glyph) {
        bottom = rest.top + glyph.bottom;
        top = rest.top + glyph.top;
      }

      let gate: HTMLElement | null = null;
      let kind: Gate | null = null;
      let shift = false;
      if (host.stage) {
        shift = Boolean(element.closest('[data-grid-shift]'));
        const item = element.closest<HTMLElement>('[data-timeline-item]');
        const line = element.closest<HTMLElement>('[data-timeline-line]');
        const summary = element.closest<HTMLElement>('[data-timeline-summary]');
        if (item) [gate, kind] = [item, 'item'];
        else if (line) [gate, kind] = [line, 'line'];
        else if (summary) [gate, kind] = [summary, 'summary'];
        // O restBox já tirou o transform inteiro, com o deslocamento da pilha: o
        // render soma o deslocamento do item atual (shift).
      }
      host.edges.push({ y: top - 1, shift, gate, kind }, { y: bottom, shift, gate, kind });
    }

    // Divisa com a seção de cima; na última, a divisa de baixo (com o rodapé,
    // D112); na primeira seção, o pé do header.
    // Com a divisa forte (GridBackground divider, D130) ou sem a divisa
    // (GridBackground seam={false}, D207: as seções do case), a comum não entra.
    if (
      index > 0 &&
      layer.dataset.gridSeam !== 'off' &&
      !section.querySelector(':scope > [data-grid-divider]')
    )
      sectionHost.edges.push({ y: 0, shift: false, gate: null, kind: null });
    if (last && box.height > 1)
      sectionHost.edges.push({ y: box.height - 1, shift: false, gate: null, kind: null });
    if (index === 0) {
      const header = document.querySelector<HTMLElement>('[data-header-scroll]');
      const boxes = header ? [...header.querySelectorAll<HTMLElement>('.header__box')] : [];
      if (header && boxes.length > 0) {
        const lift = matrixOf(header)?.f ?? 0;
        const foot = Math.max(...boxes.map((b) => b.getBoundingClientRect().bottom)) - lift;
        // O header é fixo: no topo da página, o pé dele fica em "foot" da janela.
        const y = foot - (sectionTop + window.scrollY);
        sectionHost.edges.push({ y, shift: false, gate: null, kind: null });
      }
    }

    // D120: na seção com corte (GridBackground cut), as verticais internas param
    // na última horizontal dela (a de baixo da linha inclusa).
    if (layer.hasAttribute('data-grid-cut')) {
      const ys = sectionHost.edges.map((edge) => edge.y);
      const cut = ys.length > 0 ? Math.max(...ys) + 1 : 0;
      writes.push(() => layer.style.setProperty('--grid-cut', `${snap(cut)}px`));
    }

    // Escritas, depois de todas as leituras.
    for (const write of writes) write();

    // Sombras e contêineres que não servem mais (mudou a forma da seção).
    for (const [sticky, ghost] of ghosts) {
      if (byFrame.has(sticky)) continue;
      ghost.remove();
      ghosts.delete(sticky);
      containers.delete(ghost);
    }
    const used = new Set([...byFrame.values()].map((host) => host.container));
    for (const container of containers.values())
      if (!used.has(container)) container.replaceChildren();

    hosts = [...byFrame.values()];
    for (const host of hosts) render(host);
    // Quem copia ou lê as linhas da seção (o hero: a área de pontos e a lupa) refaz.
    section.dispatchEvent(new Event('grid-bg:drawn'));
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(() => {
      queued = false;
      measure();
    });
  };

  // Troca de item na timeline: só escolhe entre as linhas já medidas.
  section.addEventListener('grid-bg:state', () => {
    for (const host of hosts) if (host.stage) render(host);
  });
  section.addEventListener('grid-bg:measure', schedule);

  const resizeObserver = new ResizeObserver(schedule);
  resizeObserver.observe(section);
  for (const target of section.querySelectorAll<HTMLElement>(
    '[data-grid-stage], [data-grid-sticky]',
  ))
    resizeObserver.observe(target);
  window.addEventListener('resize', schedule, { passive: true });
  document.fonts?.ready.then(schedule);
  document.fonts?.addEventListener?.('loadingdone', schedule);
}

export function setupGridBackgrounds(): void {
  const layers = [...document.querySelectorAll<HTMLElement>('[data-grid-bg]')];
  if (layers.length === 0) return;

  const sections = layers
    .map((layer) => layer.parentElement)
    .filter((section): section is HTMLElement => Boolean(section));

  if ('ResizeObserver' in window) {
    layers.forEach((layer, index) => {
      if (layer.parentElement)
        setupSection(layer.parentElement, layer, index, index === layers.length - 1);
    });
  }

  // Trechos de luz: pausados fora da tela e com a aba escondida.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        (entry.target as HTMLElement).toggleAttribute('data-grid-bg-paused', !entry.isIntersecting);
    });
    for (const section of sections) observer.observe(section);
  }
  const syncHidden = () =>
    document.documentElement.toggleAttribute('data-grid-bg-hidden', document.hidden);
  syncHidden();
  document.addEventListener('visibilitychange', syncHidden);
}
