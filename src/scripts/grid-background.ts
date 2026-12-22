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
 *      A linha de cima fica 12px acima da caixa e a de baixo 12px abaixo (no
 *      hero e na 404, rentes). Entre dois blocos quase
 *      encostados, uma linha só, no meio do vão. Linhas a menos de 16px uma da
 *      outra viram uma só (no hero e na 404, 4px).
 *   2. Põe as linhas de uma área presa dentro dela, para andarem junto:
 *      - [data-grid-stage] posicionado (o palco da timeline, preso; o texto da
 *        chamada, que rola mais devagar): um contêiner dentro do próprio palco;
 *      - [data-grid-sticky] preso (a chamada e o texto do Sobre, no desktop):
 *        uma sombra sticky ao lado do bloco (.grid-bg-ghost), no mesmo lugar do
 *        grid e com a mesma altura, por baixo de todo o conteúdo.
 *      Na timeline presa, só aparecem as linhas do item atual (ou da pilha e da
 *      trajetória consolidada que estão na tela): as medidas de todos os itens
 *      saem juntas no resize e a troca só escolhe entre elas, sem ler layout.
 *   3. Mede as verticais, para o CSS pôr um ponto em cada cruzamento, e diz aos
 *      feixes (grid-beams.ts) por onde eles podem correr. As linhas em si são
 *      transparentes; o CSS deixa algumas inteiras (--grid-line-paint), e a de
 *      cima de um data-grid-edge="line" sai daqui marcada (data-solid).
 *   4. Avisa a seção (grid-bg:drawn) a cada redesenho: o hero copia as linhas
 *      para a área de pontos e a lupa as lê (D148, D149).
 *
 * Medidas só no ResizeObserver, no fonts.ready, no resize e nos avisos da
 * timeline (grid-bg:measure); nunca no scroll. As medidas descontam o transform
 * de cada elemento (entradas, saídas e trocas que estejam no meio), então dão o
 * lugar de repouso. Escrita só de transform e opacity nas linhas.
 */

import { setBeamFields, setBeamsVisible, startBeams, type BeamField } from './grid-beams';

// px: a distância entre um elemento e as linhas dele (os pontos não encostam nas letras
// nem somem atrás das imagens), e a menor entre duas linhas (mais perto, viram uma só).
const GAP = 12;
const MERGE = 16;
// No hero e na 404, as linhas aparecem na área de pontos e na lupa: rentes ao elemento.
const GAP_FX = 0;
const MERGE_FX = 4;
const DOT_ORIGIN = 100; // px: o ::before dos pontos começa fora da caixa (uma sombra em 0 não aparece)

type Gate = 'item' | 'line' | 'summary';

interface Edge {
  y: number; // topo da faixa de 1px, rente ao elemento, no anfitrião, em repouso
  side: -1 | 0 | 1; // acima do elemento, sem elemento (divisa, header) ou abaixo dele
  solid: boolean; // a linha fica inteira (data-grid-edge="line", em cima do elemento)
  shift: boolean; // soma o --timeline-offset do palco (texto abaixo da pilha)
  gate: HTMLElement | null;
  kind: Gate | null;
}

interface Host {
  frame: HTMLElement; // o que dá as coordenadas (seção, palco ou bloco preso)
  container: HTMLElement;
  edges: Edge[];
  stage: HTMLElement | null; // palco da timeline (para escolher as linhas)
  height: number;
  ys: number[]; // as horizontais desenhadas agora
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

  const fx = section.hasAttribute('data-hero-fx');
  const gap = fx ? GAP_FX : GAP;
  const merge = fx ? MERGE_FX : MERGE;
  let columns: number[] = []; // as verticais, na caixa do grid (sem as das margens)
  let cutAt: number | null = null; // D120: onde as internas param
  let hidden = false; // no hero, o grid fica oculto (D149): sem feixes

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

  // A linha de um elemento. A de baixo sobe 1px, a altura dela: com um vão de 24px, ela e a
  // de cima do bloco seguinte caem no mesmo lugar, mesmo em anfitriões diferentes.
  const lineOf = ({ y, side }: Pick<Edge, 'y' | 'side'>) =>
    side > 0 ? y + Math.max(gap - 1, 0) : y + side * gap;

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
    const edges = host.edges
      .filter((edge) => shown(edge, host.stage))
      .map((edge) => ({ ...edge, y: edge.y + (edge.shift ? offset : 0) }));
    // O pé de um bloco com o topo de outro logo abaixo: uma linha só, no meio do
    // vão entre os dois. As outras ficam a `gap` do elemento.
    const tops = edges.filter((edge) => edge.side < 0);
    const shared = new Map<(typeof edges)[number], number>();
    for (const foot of gap > 0 ? edges : []) {
      if (foot.side <= 0) continue;
      const near = tops
        .filter((top) => top.y >= foot.y - 2 && top.y - foot.y < gap * 2)
        .sort((a, b) => a.y - b.y)[0];
      if (!near) continue;
      const middle = (foot.y + near.y) / 2;
      shared.set(foot, middle);
      shared.set(near, middle);
    }
    const spots = edges
      .map((edge) => ({
        y: shared.get(edge) ?? lineOf(edge),
        fixed: shared.has(edge),
        solid: edge.solid,
      }))
      .sort((a, b) => a.y - b.y);
    // Linhas a menos de `merge` da primeira do grupo viram uma só, no meio do grupo:
    // o pé de um bloco e o topo do seguinte (1px de diferença) ficam a meio pixel.
    // Se uma delas está no meio de um vão, o grupo fica nela. Se uma é inteira, o grupo é.
    const merged: Array<{ y: number; solid: boolean }> = [];
    let first = Number.NaN;
    let held = false;
    for (const { y, fixed, solid } of spots) {
      const group = merged[merged.length - 1];
      if (group && y - first < merge) {
        if (!held) group.y = fixed ? y : (first + y) / 2;
        group.solid ||= solid;
        held ||= fixed;
        continue;
      }
      first = y;
      held = fixed;
      merged.push({ y, solid });
    }

    const lines = [...host.container.querySelectorAll<HTMLElement>(':scope > .grid-line')];
    while (lines.length < merged.length) {
      const line = document.createElement('div');
      line.className = 'grid-line';
      host.container.append(line);
      lines.push(line);
    }
    lines.forEach((line, i) => {
      const spot = merged[i];
      if (!spot) {
        // No palco, a linha que sobra some (e volta) com a troca; fora dele, sai.
        if (host.stage) line.style.opacity = '0';
        else line.remove();
        return;
      }
      line.style.transform = `translate3d(0, ${snap(spot.y)}px, 0)`;
      line.toggleAttribute('data-solid', spot.solid);
      line.style.removeProperty('opacity');
    });
    host.ys = merged.map(({ y }) => snap(y));
  };

  /** Onde os feixes podem correr: as linhas que estão na tela agora. */
  const offerBeams = () => {
    const fields: BeamField[] = hidden
      ? []
      : hosts
          .filter((host) => host.frame === layer || host.ys.length > 0)
          .map((host) => ({
            container: host.container,
            xs: columns,
            ys: host.ys,
            height: host.height,
            cut: host.frame === layer ? cutAt : null,
          }));
    setBeamFields(section, fields);
  };

  const measure = () => {
    const box = layer.getBoundingClientRect();
    const sectionTop = section.getBoundingClientRect().top;

    // As verticais: a linha de fora de cada borda de cada coluna. Os pontos dos
    // cruzamentos saem delas, numa sombra só por horizontal (--grid-dots). As
    // bordas da caixa só contam quando não são as bordas da janela.
    columns = [...layer.querySelectorAll<HTMLElement>('.grid-bg__col')].flatMap((column) => {
      const rect = column.getBoundingClientRect();
      return rect.width > 0 ? [snap(rect.left - box.left - 1), snap(rect.right - box.left)] : [];
    });
    const outer = box.left > 1 ? [0, box.width - 1] : [];
    hidden = getComputedStyle(layer).visibility === 'hidden';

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
      height: box.height,
      ys: [],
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
          host = {
            frame: stage,
            container,
            edges: [],
            stage: timeline ? stage : null,
            height: rect.height,
            ys: [],
          };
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
            host = {
              frame: sticky,
              container,
              edges: [],
              stage: null,
              height: rect.height,
              ys: [],
            };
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
      host.edges.push(
        { y: top - 1, side: -1, solid: element.dataset.gridEdge === 'line', shift, gate, kind },
        { y: bottom, side: 1, solid: false, shift, gate, kind },
      );
    }

    // Divisa com a seção de cima; na última, a divisa de baixo (com o rodapé,
    // D112); na primeira seção, o pé do header.
    // Com a divisa forte (GridBackground divider, D130) ou sem a divisa
    // (GridBackground seam={false}, D207: as seções do case), a comum não entra.
    // A inteira (seam="line") fica 1px abaixo do topo: o vídeo por cima cortaria os pontos.
    const wholeSeam = layer.dataset.gridSeam === 'line';
    if (
      index > 0 &&
      layer.dataset.gridSeam !== 'off' &&
      !section.querySelector(':scope > [data-grid-divider]')
    )
      sectionHost.edges.push({
        y: wholeSeam ? 1 : 0,
        side: 0,
        solid: wholeSeam,
        shift: false,
        gate: null,
        kind: null,
      });
    if (last && box.height > 1)
      sectionHost.edges.push({
        y: box.height - 1,
        side: 0,
        solid: false,
        shift: false,
        gate: null,
        kind: null,
      });
    if (index === 0) {
      const header = document.querySelector<HTMLElement>('[data-header-scroll]');
      const boxes = header ? [...header.querySelectorAll<HTMLElement>('.header__box')] : [];
      if (header && boxes.length > 0) {
        const lift = matrixOf(header)?.f ?? 0;
        const foot = Math.max(...boxes.map((b) => b.getBoundingClientRect().bottom)) - lift;
        // O header é fixo: no topo da página, o pé dele fica em "foot" da janela.
        const y = foot - (sectionTop + window.scrollY);
        sectionHost.edges.push({ y, side: 0, solid: false, shift: false, gate: null, kind: null });
      }
    }

    // D120: na seção com corte (GridBackground cut), as verticais internas param
    // na última horizontal dela (a de baixo da linha inclusa).
    cutAt = null;
    if (layer.hasAttribute('data-grid-cut')) {
      const ys = sectionHost.edges.map(lineOf);
      const cut = ys.length > 0 ? Math.max(...ys) + 1 : 0;
      cutAt = snap(cut);
      writes.push(() => layer.style.setProperty('--grid-cut', `${snap(cut)}px`));
    }

    const dots = [...columns, ...outer].map((x) => `${x + DOT_ORIGIN}px 0`).join(', ');
    writes.push(() => section.style.setProperty('--grid-dots', dots || 'none'));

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
    offerBeams();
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
    const stages = hosts.filter((host) => host.stage);
    if (stages.length === 0) return;
    stages.forEach(render);
    offerBeams();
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

  // Os feixes só saem das seções que estão na tela.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries)
        setBeamsVisible(target as HTMLElement, isIntersecting);
    });
    for (const section of sections) observer.observe(section);
    startBeams();
  }
}
