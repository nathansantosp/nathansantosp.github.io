/*
 * Hero em spec (D125, D136): o "modo inspeção" de design vs código, elemento por
 * elemento. Sugestão nos detalhes que as decisões não fixaram.
 *
 * Cada elemento do hero ("nathan", "santos", a chamada e o local) tem a sua
 * versão spec, como num canvas de design: a caixa com borda azul e, acima dela,
 * a etiqueta azul (.spec-label, a mesma da legenda da foto do Sobre) com a
 * especificação real, lida do código (getComputedStyle) e não escrita à mão. O
 * texto fica cheio, como o normal (D147: sem o contorno, por enquanto). A
 * versão spec é uma cópia aria-hidden do .hero__grid, sobreposta a ele no mesmo
 * lugar e tamanho (CLS 0), com o texto transparente: só a caixa e a etiqueta
 * aparecem e somem, num fade de --hero-spec-fade, e o texto original fica
 * sempre a 100% (D154: antes, o original e a cópia trocavam em crossfade e o
 * texto passava por ~75% de opacidade no meio de cada troca). O
 * data-spec-active da seção diz qual está em spec (estilos no Hero.astro). A cópia só existe com JavaScript (o
 * HTML não leva texto duplicado), não tem id, h1 nem p, perde as classes da
 * entrada ao carregar e mantém as da saída pelo scroll: no Chrome, a mesma
 * view-timeline move o original e a cópia; na reserva por script (hero.ts), o
 * evento hero:refresh faz o script incluir a cópia.
 *
 * Comportamento:
 *   - Sem mouse nem dedo sobre o hero: um elemento por vez em spec, em loop (nathan → santos → chamada → local → nathan…):
 *     --hero-spec-step no nome, --hero-spec-step-long na chamada e no local
 *     (D136). Pausa fora da tela e com a aba escondida.
 *   - Mouse sobre o hero: o elemento sob o cursor, ou o mais perto dele, fica
 *     em spec. Quando o mouse sai, o loop volta do elemento que estava em spec:
 *     ele fica mais um passo e o loop segue para o próximo.
 *   - Toque (D141): o dedo faz o papel do mouse. Ao tocar, a tinta sai no ponto e
 *     o elemento sob o dedo (ou o mais perto) entra em spec; arrastando, os dois
 *     seguem o dedo, também enquanto a página rola (a rolagem vertical continua
 *     com o navegador: listeners passivos, sem touch-action). Ao soltar, a tinta
 *     seca e o loop volta, como quando o mouse sai; num toque curto (o dedo quase
 *     parado), a gota fica no ponto por --hero-ink-touch-hold antes de secar,
 *     para dar tempo de ver. Dois dedos (pinça) param a tinta: o zoom da página
 *     é do navegador.
 *   - Clique ou toque (D290): a gota cresce (--hero-ink-press) e respinga; ao soltar,
 *     volta ao tamanho normal. Arrastando com o mouse apertado, pinta grosso.
 *   - Mancha de tinta (hero-ink.ts, D284, no lugar da lupa do D136): em qualquer
 *     navegador com WebGL2, com ponteiro fino que passa por cima ((hover: hover)
 *     and (pointer: fine)) ou com tela de toque ((any-pointer: coarse), D141).
 *     Ela é criada num momento livre depois da entrada e, sem mouse nem dedo
 *     sobre o hero, uma gota corre sozinha uma vez.
 *   - Caixas (D287): a da chamada e a do local são a área delas no grid; a do nome
 *     abraça o desenho das letras. Todas caem em cima das linhas do grid.
 *   - Halftone (hero-halftone.ts, D143): a área de pontos segue o mouse ou o
 *     dedo e, sem eles, o centro do elemento em spec.
 *
 * Elementos (D245: o mesmo efeito na 404): cada elemento com data-spec="<nome>"
 * no grid da seção, na ordem do HTML, é um passo do loop. Com data-spec-hug, a
 * caixa abraça o texto e o passo é o --hero-spec-step (o nome, o "404"); sem,
 * a caixa é a área do elemento no grid e o passo é o --hero-spec-step-long. O
 * que tem data-fx-skip (links) fica na cópia só como espaço reservado,
 * invisível e inerte: a cópia tem o mesmo layout do original, e as caixas
 * caem em cima dos elementos (na 404, sem ele, o texto da cópia descia a
 * altura do link). Elemento escondido (display: none, como o bloco do outro
 * idioma na 404) sai do loop e do ponteiro até aparecer: o ResizeObserver
 * observa cada um. O script marca a caixa em spec com data-spec-on
 * (hero-fx.css) e a seção com data-spec-active="<nome>".
 *
 * Começa depois da entrada do hero e da fonte. Movimento reduzido (D60): nada
 * disso, o hero fica normal, como sem JavaScript (só o halftone, parado); a
 * troca da preferência com a página aberta para ou retoma tudo na hora. Medidas
 * (a caixa de cada elemento e a posição da seção) só no ResizeObserver; o
 * ponteiro só compara com elas.
 */
import { createHeroHalftone, type HeroHalftone } from './hero-halftone';
import { fontAscent, glyphInk } from './glyph-ink';
import { createHeroInk, exitOf, readGrid, type HeroInk } from './hero-ink';
import { toMs } from './units';
import { idle, parseColor } from './xray-analysis';

type Key = string;

const px = (value: string) => Math.round(Number.parseFloat(value));

/** "rgba(243, 243, 255, 0.64)" → "#F3F3FF 64%". */
function colorLabel(value: string): string {
  const [r, g, b, a] = parseColor(value);
  const hex = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  return a < 1 ? `${hex} ${Math.round(a * 100)}%` : hex;
}

/** Tracking em em, como nos tokens: "-19.7px" em 493px → "−0.04em". */
function tracking(style: CSSStyleDeclaration): string {
  const size = Number.parseFloat(style.fontSize);
  const spacing = Number.parseFloat(style.letterSpacing);
  if (!size || !Number.isFinite(spacing)) return '0em';
  const em = Math.round((spacing / size) * 100) / 100;
  return `${em}em`.replace('-', '−');
}

/**
 * A especificação de um elemento, no mesmo formato para todos: o nome do estilo
 * (--spec-name, declarado no Hero.astro junto da regra que aplica o estilo) ·
 * tamanho/entrelinha · peso · tracking · cor e, quando não é o começo, o
 * alinhamento. A curta (celular, janela pequena) fica com o nome e o tamanho.
 */
function specOf(element: HTMLElement): { full: string; short: string } {
  const style = getComputedStyle(element);
  const name = style.getPropertyValue('--spec-name').trim() || 'p';
  const size = `${px(style.fontSize)}/${px(style.lineHeight)}`;
  // Texto só em contorno (o "404", D245): a espessura e a cor do traço no lugar da cor.
  const stroke = Number.parseFloat(style.getPropertyValue('-webkit-text-stroke-width'));
  const color =
    stroke > 0 && parseColor(style.color)[3] === 0
      ? `stroke ${Math.round(stroke)} ${colorLabel(style.getPropertyValue('-webkit-text-stroke-color'))}`
      : colorLabel(style.color);
  const parts = [name, size, style.fontWeight, tracking(style), color];
  if (style.textAlign === 'end' || style.textAlign === 'right') parts.push('end');
  return { full: parts.join(' · '), short: `${name} · ${size}` };
}

/** Troca a tag de um elemento (h1 e p viram div na cópia), com atributos e filhos. */
function retag(element: Element, tag: string): void {
  const next = document.createElement(tag);
  for (const attribute of element.attributes) next.setAttribute(attribute.name, attribute.value);
  next.append(...element.childNodes);
  element.replaceWith(next);
}

/** Envolve o conteúdo do elemento numa caixa. */
function wrap(element: Element, className: string, tag = 'span'): HTMLElement {
  const box = document.createElement(tag);
  box.className = className;
  box.append(...element.childNodes);
  element.append(box);
  return box;
}

/** Uma caixa vazia sobre o elemento: o lugar dela vem do desenho das letras (fit). */
function frameIn(element: Element, className: string): HTMLElement {
  const frame = document.createElement('span');
  frame.className = `hero-inspect__hug ${className}`;
  element.append(frame);
  return frame;
}

/**
 * Cópia decorativa: sem id, sem h1 e sem p (viram div), fora das medidas do
 * grid de fundo, sem os feixes de luz do grid (começariam fora de fase com os
 * originais).
 */
function decorativeCopy(element: HTMLElement): HTMLElement {
  const copy = element.cloneNode(true) as HTMLElement;
  copy.removeAttribute('id');
  copy.removeAttribute('data-grid-bg');
  for (const node of copy.querySelectorAll('[id]')) node.removeAttribute('id');
  for (const node of copy.querySelectorAll('[data-grid-lines]'))
    node.removeAttribute('data-grid-lines');
  for (const node of copy.querySelectorAll('[data-grid-edge]'))
    node.removeAttribute('data-grid-edge');
  for (const node of copy.querySelectorAll('.grid-beam')) node.remove();
  // Os links ficam como espaço reservado (o mesmo layout do original), sem
  // aparecer, sem foco e fora da saída pelo scroll.
  for (const node of copy.querySelectorAll<HTMLElement>('[data-fx-skip]')) {
    node.removeAttribute('data-fx-skip');
    node.removeAttribute('data-hero-exit');
    node.setAttribute('inert', '');
    node.style.visibility = 'hidden';
  }
  for (const node of copy.querySelectorAll('[data-fx-rest]')) node.removeAttribute('data-fx-rest');
  const h1 = copy.querySelector('h1');
  if (h1) retag(h1, 'div');
  for (const p of copy.querySelectorAll('p')) retag(p, 'div');
  copy.classList.add('hero-spec-copy');
  return copy;
}

interface Rect {
  key: Key;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Resolve quando a entrada do hero (a dele e a do nome, o LCP) e a fonte
 * terminam: o que está na tela ao abrir não muda por causa do spec.
 */
function heroSettled(section: HTMLElement): Promise<unknown> {
  const entrance = (section.getAnimations?.({ subtree: true }) ?? []).filter(
    (animation) =>
      animation instanceof CSSAnimation && animation.animationName.startsWith('hero-enter'),
  );
  // allSettled: uma entrada cancelada (a janela mudou de tamanho) não impede o resto.
  return Promise.allSettled([document.fonts.ready, ...entrance.map((a) => a.finished)]);
}

interface Controller {
  pause(): void;
  resume(): void;
}

function start(
  section: HTMLElement,
  source: HTMLElement,
  halftone: HeroHalftone | null,
): Controller {
  // Os originais, de onde vêm as especificações (o texto deles fica sempre a
  // 100%, D154).
  const originals: Record<Key, HTMLElement> = {};
  const hugs = new Set<Key>();
  for (const element of source.querySelectorAll<HTMLElement>('[data-spec]')) {
    const key = element.dataset.spec;
    if (!key || originals[key]) continue;
    originals[key] = element;
    if (element.hasAttribute('data-spec-hug')) hugs.add(key);
  }
  const ORDER: readonly Key[] = Object.keys(originals);

  // A cópia em spec. Os elementos com data-spec-hug (as palavras do nome)
  // abraçam o texto; os outros (a chamada e o local) usam a própria área no
  // grid (caixa de largura fixa, como no Figma), num bloco por dentro dela (a
  // área tem a opacidade da saída pelo scroll).
  const copy = decorativeCopy(source);
  copy.classList.add('hero-inspect');
  for (const element of copy.querySelectorAll('.hero__in')) {
    element.classList.remove(
      'hero__in--left',
      'hero__in--right',
      'hero__in--rise',
      'hero__in--lead',
      'hero__in--place',
    );
  }
  const box = 'hero-inspect__box';
  const holders: Record<Key, Element | null> = {};
  for (const key of ORDER) holders[key] = copy.querySelector(`[data-spec="${key}"]`);
  const boxes = {} as Record<Key, HTMLElement | null>;
  const labels = {} as Record<Key, HTMLElement | null>;
  for (const key of ORDER) {
    const holder = holders[key];
    const name = hugs.has(key);
    const target = holder ? (name ? frameIn(holder, box) : wrap(holder, box, 'div')) : null;
    boxes[key] = target;
    labels[key] = null;
    if (!target) continue;
    const label = document.createElement('span');
    label.className = 'spec-label hero-inspect__label';
    target.append(label);
    labels[key] = label;
    target.dataset.specKey = key;
    target.dataset.specPart = 'spec';
  }

  // No celular a caixa é pequena: a especificação curta; do tablet em diante, a completa.
  const wide = window.matchMedia('(min-width: 48rem)');
  const writeSpecs = () => {
    for (const key of ORDER) {
      const original = originals[key];
      const label = labels[key];
      if (!original || !label) continue;
      const spec = specOf(original);
      const text = wide.matches ? spec.full : spec.short;
      if (label.textContent !== text) label.textContent = text;
    }
  };

  const layer = document.createElement('div');
  layer.className = 'hero-spec-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.append(copy);
  source.after(layer);
  writeSpecs();
  // A reserva por script da saída (hero.ts) passa a mover a cópia também.
  section.dispatchEvent(new Event('hero:refresh'));

  // Tokens.
  const tokens = getComputedStyle(section);
  const step = Math.max(1000, toMs(tokens.getPropertyValue('--hero-spec-step'), 2500));
  const stepLong = Math.max(1000, toMs(tokens.getPropertyValue('--hero-spec-step-long'), 3500));
  const stepOf = (key: Key) => (hugs.has(key) ? step : stepLong);
  const touchHold = Math.max(0, toMs(tokens.getPropertyValue('--hero-ink-touch-hold'), 1000));

  const grid = section.querySelector<HTMLElement>(':scope > [data-grid-bg]');

  // Medidas (ResizeObserver): a posição da seção na página e a caixa de cada
  // elemento em px da seção, sem os transforms da saída pelo scroll. Os
  // escondidos (display: none) ficam de fora: o loop e o ponteiro só passam
  // pelos que estão na tela (active).
  let hostLeft = 0;
  let hostTop = 0;
  let rects: Rect[] = [];
  let active: Key[] = [...ORDER];
  // D287: a caixa do nome (e a do "404") abraça o desenho das letras, com o
  // traço, e encaixa nas linhas do grid que passam rentes a elas: dentro da
  // tinta, a caixa e o grid são a mesma linha. As outras já seguem o grid.
  const FIT = 4; // px: até aqui, a borda vai para a linha do grid
  const fit = () => {
    if (!grid) return;
    const host = section.getBoundingClientRect();
    const lines = readGrid(section, grid, 1);
    const ratio = window.devicePixelRatio || 1;
    const near = (value: number, edges: number[]) => {
      const [best] = edges
        .filter((edge) => Math.abs(edge - value) <= FIT)
        .sort((a, b) => Math.abs(a - value) - Math.abs(b - value));
      return best ?? Math.round(value * ratio) / ratio;
    };
    const range = document.createRange();
    for (const key of hugs) {
      const original = originals[key];
      const holder = holders[key] as HTMLElement | null;
      const target = boxes[key];
      const text = original?.firstChild;
      const word = text?.textContent ?? '';
      const from = word.search(/\S/);
      if (!original || !holder || !target || !text || from < 0) continue;
      const to = word.trimEnd().length - 1;
      const at = (index: number) => {
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        return range.getBoundingClientRect();
      };
      const style = getComputedStyle(original);
      const all = glyphInk(word.trim(), style);
      const start = glyphInk(word.charAt(from), style);
      const end = glyphInk(word.charAt(to), style);
      if (!all || !start || !end) continue;
      const [x, y] = exitOf(original);
      const first = at(from);
      const base = first.top - host.top - y + fontAscent(style);
      // A borda fica por fora da caixa: a faixa de 1px dela é a da linha.
      const after = (values: number[]) => values.map((value) => value + 1);
      const left = near(first.left - host.left - x - start.left, after(lines.xs));
      const right = near(at(to).left - host.left - x + end.right, lines.xs);
      const top = near(base - all.ascent, after(lines.ys));
      const bottom = near(base + all.descent, lines.ys);
      const [copyX, copyY] = exitOf(holder);
      const place = holder.getBoundingClientRect();
      Object.assign(target.style, {
        left: `${left - (place.left - host.left - copyX)}px`,
        top: `${top - (place.top - host.top - copyY)}px`,
        width: `${right - left}px`,
        height: `${bottom - top}px`,
      });
    }
  };

  const measure = () => {
    fit();
    const rect = section.getBoundingClientRect();
    hostLeft = rect.left + window.scrollX;
    hostTop = rect.top + window.scrollY;
    rects = [];
    for (const key of ORDER) {
      const target = boxes[key];
      if (!target || target.getClientRects().length === 0) continue;
      let left = 0;
      let top = 0;
      for (
        let node: HTMLElement | null = target;
        node && node !== section;
        node = node.offsetParent as HTMLElement | null
      ) {
        left += node.offsetLeft;
        top += node.offsetTop;
      }
      rects.push({
        key,
        left,
        top,
        right: left + target.offsetWidth,
        bottom: top + target.offsetHeight,
      });
    }
    active = rects.map((item) => item.key);
  };

  const nearest = (x: number, y: number): Key | null => {
    let best: Key | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const rect of rects) {
      const dx = Math.max(rect.left - x, 0, x - rect.right);
      const dy = Math.max(rect.top - y, 0, y - rect.bottom);
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = rect.key;
      }
    }
    return best;
  };

  // Estado.
  let currentKey: Key = ORDER[0] ?? '';
  let timer = 0;
  let paused = false;
  let visible = true;
  let pointerInside = false; // o mouse ou o dedo conduz o spec e a tinta
  let clientX = 0;
  let clientY = 0;

  const first = (): Key => active[0] ?? ORDER[0] ?? '';
  const current = (): Key => currentKey;

  /** Sem mouse nem dedo, o halftone vai para o centro do elemento em spec. */
  const settle = () => {
    const rect = rects.find((item) => item.key === current());
    if (rect && !pointerInside)
      halftone?.aim((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2, false);
  };

  /** Marca a caixa em spec (data-spec-on, hero-fx.css); null tira todas. */
  const mark = (key: Key | null) => {
    for (const item of ORDER) boxes[item]?.toggleAttribute('data-spec-on', item === key);
  };

  const show = (key: Key) => {
    currentKey = key;
    if (section.dataset.specActive !== key) {
      section.dataset.specActive = key;
      mark(key);
    }
    settle();
  };

  const stopLoop = () => {
    window.clearTimeout(timer);
    timer = 0;
  };

  const looping = () => !paused && !pointerInside && visible && !document.hidden;

  const tick = () => {
    timer = 0;
    if (!looping()) return;
    show(active[(active.indexOf(currentKey) + 1) % active.length] ?? first());
    timer = window.setTimeout(tick, stepOf(current()));
  };

  /** O loop segue do elemento atual: ele fica mais um passo inteiro. */
  const startLoop = () => {
    stopLoop();
    if (looping()) timer = window.setTimeout(tick, stepOf(current()));
  };

  // Mancha de tinta (D284): com ponteiro fino ou com tela de toque (D141).
  // Criada num momento livre depois da entrada: compila os programas do WebGL e
  // desenha a planta sem disputar com o que a pessoa vê ao abrir.
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const touchScreen = window.matchMedia('(any-pointer: coarse)');
  let ink: HeroInk | null = null;
  let inkQueued = false;
  let hinted = false; // a gota da entrada corre uma vez só
  let inkLosses = 0;
  const ensureInk = () => {
    // Perdida 3 vezes (o navegador derrubando o WebGL), não insiste.
    if (ink || inkQueued || paused || document.hidden || inkLosses > 2) return;
    if (!fine.matches && !touchScreen.matches) return;
    inkQueued = true;
    void idle().then(async () => {
      // Movimento reduzido (D60) ligado antes do momento livre: sem tinta; o
      // resume() a pede de novo.
      if (!paused) {
        const made = await createHeroInk(
          section,
          grid,
          { text: source, spec: layer },
          (forGood) => {
            ink = null;
            inkLosses = forGood ? Number.POSITIVE_INFINITY : inkLosses + 1;
            ensureInk();
          },
        );
        // O WebGL caiu enquanto a tinta era criada: conta como perda e tenta de novo.
        if (made === 'lost') {
          inkQueued = false;
          inkLosses += 1;
          ensureInk();
          return;
        }
        ink = made;
      }
      inkQueued = false;
      if (paused) return;
      // Sem WebGL2 neste navegador: não tenta de novo.
      if (!ink) inkLosses = Number.POSITIVE_INFINITY;
      if (pointerInside) {
        hinted = true;
        ink?.moveTo(clientX + window.scrollX - hostLeft, clientY + window.scrollY - hostTop);
        ink?.show();
      } else if (!hinted) {
        hinted = true;
        void idle().then(() => {
          if (!pointerInside && !paused) ink?.hint();
        });
      }
    });
  };
  ensureInk();
  fine.addEventListener('change', ensureInk);
  touchScreen.addEventListener('change', ensureInk);

  const follow = () => {
    const x = clientX + window.scrollX - hostLeft;
    const y = clientY + window.scrollY - hostTop;
    const key = nearest(x, y);
    if (key) show(key);
    ink?.moveTo(x, y);
    halftone?.aim(x, y, true);
  };

  section.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || paused) return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (!pointerInside) {
        pointerInside = true;
        stopLoop();
        follow();
        ink?.show();
        return;
      }
      follow();
    },
    { passive: true },
  );

  section.addEventListener(
    'pointerleave',
    (event) => {
      if (event.pointerType === 'touch' || !pointerInside) return;
      pointerInside = false;
      ink?.hide();
      settle();
      startLoop();
    },
    { passive: true },
  );

  // Clique (D290): a gota cresce enquanto o botão está apertado. Em cima de um link, não.
  const isLink = (target: EventTarget | null) =>
    Boolean((target as Element | null)?.closest?.('a, button'));
  section.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType === 'touch' || event.button !== 0 || paused) return;
      if (pointerInside && !isLink(event.target)) ink?.press();
    },
    { passive: true },
  );
  for (const type of ['pointerup', 'pointercancel', 'blur'] as const)
    window.addEventListener(type, () => ink?.release(), { passive: true });
  // Apertar e arrastar pinta: sem isso, o navegador selecionaria o texto do hero.
  section.addEventListener('mousedown', (event) => {
    if (ink && !paused && event.button === 0 && !isLink(event.target)) event.preventDefault();
  });

  // Toque (D141). Só listeners passivos: o navegador rola a página como sempre.
  // O touchmove chega para o toque que começou no hero, mesmo fora dele.
  const TAP_SLOP = 12; // px: até aqui, o dedo conta como parado (toque curto)
  let touchId: number | null = null;
  let touchMoved = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let holdTimer = 0;

  const release = () => {
    window.clearTimeout(holdTimer);
    holdTimer = 0;
    if (!pointerInside) return;
    pointerInside = false;
    ink?.hide();
    settle();
    startLoop();
  };

  const tracked = (list: TouchList): Touch | null =>
    Array.from(list).find((touch) => touch.identifier === touchId) ?? null;

  section.addEventListener(
    'touchstart',
    (event) => {
      if (paused) return;
      if (event.touches.length > 1) {
        touchId = null;
        release();
        return;
      }
      const touch = event.changedTouches[0];
      if (!touch) return;
      window.clearTimeout(holdTimer);
      touchId = touch.identifier;
      touchMoved = false;
      touchStartX = clientX = touch.clientX;
      touchStartY = clientY = touch.clientY;
      // Um toque logo depois do outro: a gota começa no ponto novo, sem riscar o caminho.
      if (pointerInside) ink?.hide();
      pointerInside = true;
      stopLoop();
      follow();
      ink?.show();
      if (!isLink(event.target)) ink?.press();
    },
    { passive: true },
  );

  section.addEventListener(
    'touchmove',
    (event) => {
      const touch = touchId === null || paused ? null : tracked(event.changedTouches);
      if (!touch) return;
      clientX = touch.clientX;
      clientY = touch.clientY;
      // O dedo levou a hero para fora da tela rolando (o IntersectionObserver
      // devolveu o loop): fora dela, nada; de volta no mesmo gesto, o dedo
      // retoma o spec e a tinta.
      const back = !pointerInside;
      if (back) {
        if (!visible) return;
        pointerInside = true;
        stopLoop();
      }
      if (!touchMoved)
        touchMoved = Math.hypot(clientX - touchStartX, clientY - touchStartY) > TAP_SLOP;
      // Arrastando, o dedo pinta no tamanho normal.
      if (touchMoved) ink?.release();
      follow();
      if (back) ink?.show();
    },
    { passive: true },
  );

  const onTouchEnd = (event: TouchEvent) => {
    if (touchId === null || !tracked(event.changedTouches)) return;
    touchId = null;
    ink?.release();
    if (touchMoved || event.type === 'touchcancel') release();
    else holdTimer = window.setTimeout(release, touchHold);
  };
  section.addEventListener('touchend', onTouchEnd, { passive: true });
  section.addEventListener('touchcancel', onTouchEnd, { passive: true });

  // O mouse (ou o dedo) parado e a página rolando: o ponto da seção sob ele muda.
  window.addEventListener(
    'scroll',
    () => {
      if (pointerInside) follow();
    },
    { passive: true },
  );

  const onResize = () => {
    measure();
    writeSpecs();
    ink?.refresh();
    if (paused) return;
    // O elemento em spec sumiu (o bloco do outro idioma na 404): o primeiro
    // dos que estão na tela entra no lugar dele, e o loop segue dali.
    if (!active.includes(currentKey)) {
      show(first());
      startLoop();
    } else settle();
  };
  const resizes = new ResizeObserver(onResize);
  resizes.observe(section);
  for (const element of Object.values(originals)) resizes.observe(element);
  document.fonts?.addEventListener?.('loadingdone', onResize);
  // Outro tema (D288): a etiqueta traz a cor do texto.
  document.addEventListener('theme:change', () => {
    writeSpecs();
    ink?.refresh();
  });
  // As linhas do grid mudaram de lugar: as caixas que encaixam nelas também.
  section.addEventListener('grid-bg:drawn', measure);

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (!visible && pointerInside) {
      pointerInside = false;
      ink?.hide();
      settle();
    }
    if (visible) startLoop();
    else stopLoop();
  }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else {
      startLoop();
      ensureInk();
    }
  });

  measure();
  show(first());
  startLoop();

  return {
    // Movimento reduzido: o hero volta ao normal na hora (sem elemento em spec).
    pause() {
      paused = true;
      pointerInside = false;
      touchId = null;
      window.clearTimeout(holdTimer);
      stopLoop();
      ink?.hide();
      delete section.dataset.specActive;
      mark(null);
      halftone?.rest();
    },
    resume() {
      if (!paused) return;
      paused = false;
      // A camada spec estava fora da tela: as medidas dela podem ter mudado.
      measure();
      writeSpecs();
      ink?.refresh();
      show(active.includes(currentKey) ? currentKey : first());
      startLoop();
      ensureInk();
    },
  };
}

export function setupHeroSpec(section: HTMLElement): void {
  // O grid da seção: o primeiro .grid filho dela (no hero, o .hero__grid).
  const source = section.querySelector<HTMLElement>(':scope > .grid');
  if (!source || !('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;

  // O halftone existe também com movimento reduzido (parado, hero-halftone.ts).
  const halftone = createHeroHalftone(section);

  // Movimento reduzido (D60): sem spec. A preferência pode mudar com a página
  // aberta: o spec começa (ou volta) quando o movimento volta, e para na hora
  // quando ele é reduzido.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let controller: Controller | null = null;
  let starting = false;
  const sync = () => {
    if (reduce.matches) {
      controller?.pause();
    } else if (controller) {
      controller.resume();
    } else if (!starting) {
      starting = true;
      void heroSettled(section).then(() => {
        controller = start(section, source, halftone);
        if (reduce.matches) controller.pause();
      });
    }
  };
  reduce.addEventListener('change', sync);
  sync();
}
