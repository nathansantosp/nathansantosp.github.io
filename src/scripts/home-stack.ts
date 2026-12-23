/*
 * Pilha 3D das seções da home (HomeStack.astro; pedido do Nathan).
 *
 * Duas entradas definem a pose:
 *   1. o scroll no trecho (k, de 0 a 1): os ângulos vão da pose isométrica a
 *      zero e o vão entre as telas fecha. A escala é sempre a maior em que a
 *      pilha inteira cabe no painel, até o tamanho final das telas;
 *   2. o giro da pessoa (arrastar ou setas), somado aos ângulos do scroll. Ao
 *      descer a página ele encolhe na proporção do que falta, então a pilha
 *      sempre termina de frente. Já de frente, soltar a pilha a traz de volta.
 *
 * Projeção sem perspectiva, então a caixa da pilha é uma conta direta (fit), e
 * nada precisa ser medido na tela depois de transformado.
 *
 * Desempenho: só transform (a cena e 8 telas). O laço de requestAnimationFrame
 * roda só com o trecho na tela e até a pose assentar; tamanhos vêm de um
 * ResizeObserver. Movimento reduzido (D60): k fica em 0, sem inércia.
 */

/** Pose inicial, em graus: a primeira tela à esquerda, as outras à direita. */
const REST_WIDE = { x: -20, y: -52 };
/** A mesma, com telas de celular: mais inclinada, porque sobra altura. */
const REST_TALL = { x: -32, y: -50 };
/** Até onde o giro vai: nunca de perfil nem pelas costas. */
const LIMIT = { x: 62, y: 78 };
/** A pilha fechada: vão entre telas, em parte da largura de uma. */
const CLOSED_GAP = 0.012;
/** Pilha aberta: a profundidade, em larguras de tela (mínima e máxima). */
const OPEN_DEPTH = { min: 1.5, max: 4 };
const OPEN_DEPTH_TALL = 2.6;
/** Alturas de tela antes de prender em que o movimento já começa. */
const LEAD = 0.45;
/** Parte do trecho em que a pilha termina de fechar; o resto é parada. */
const DONE = 0.86;
/** Graus por px arrastado, no mouse e no toque. */
const TURN = { mouse: 0.3, touch: 0.45 };
/** Inclinação que acompanha o mouse, sem apertar, em graus. */
const HOVER = { x: 4, y: 7 };
/** Rapidez com que a pose alcança o alvo (por segundo). */
const FOLLOW = 10;
const KEY_STEP = 10;

const RAD = Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

interface Pose {
  x: number;
  y: number;
  k: number;
  /** De 1 (perto do texto de abertura) a 0 (no meio do painel preso). */
  lift: number;
}

export function setupHomeStack(root: HTMLElement): void {
  const panel = root.querySelector<HTMLElement>('[data-home-stack-panel]');
  const scene = root.querySelector<HTMLElement>('[data-home-stack-scene]');
  const handle = root.querySelector<HTMLElement>('[data-home-stack-handle]');
  const shadows = [...root.querySelectorAll<HTMLElement>('[data-home-stack-shadow]')];
  const sheets = [...root.querySelectorAll<HTMLElement>('[data-home-stack-sheet]')];
  if (!panel || !scene || !handle || sheets.length < 2) return;

  const valueText = handle.dataset.homeStackValue ?? '{y}°';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const area = { width: 0, height: 0 }; // o painel, sem o respiro
  const sheet = { width: 0, height: 0 };
  const turn = { x: 0, y: 0 }; // o giro da pessoa
  const hover = { x: 0, y: 0 }; // o mouse no painel, de -1 a 1
  let rest = REST_WIDE;
  const pose: Pose = { ...rest, k: 0, lift: 0 };
  let k = 0;
  let lift = 0;
  let top = Number.NEGATIVE_INFINITY; // o topo do trecho na leitura anterior
  let told = ''; // o valor já anunciado
  let visible = false;
  let settled = false; // a primeira pose vai direto ao alvo
  let frame = 0;
  let last = 0;
  let drag: { id: number; x: number; y: number; rate: number; moved: boolean } | null = null;

  /** Largura e altura da pilha projetada, com telas de largura 1 e profundidade d. */
  const boxOf = (x: number, y: number, d: number) => {
    const [cx, sx] = [Math.abs(Math.cos(x * RAD)), Math.abs(Math.sin(x * RAD))];
    const [cy, sy] = [Math.abs(Math.cos(y * RAD)), Math.abs(Math.sin(y * RAD))];
    const h = sheet.height / sheet.width;
    return { width: cy + d * sy, height: h * cx + (sy + d * cy) * sx };
  };

  /** A profundidade em que a pilha aberta ocupa a largura e a altura do painel. */
  const openDepth = () => {
    if (rest === REST_TALL) return OPEN_DEPTH_TALL;
    const [cx, sx] = [Math.cos(rest.x * RAD), Math.abs(Math.sin(rest.x * RAD))];
    const [cy, sy] = [Math.cos(rest.y * RAD), Math.abs(Math.sin(rest.y * RAD))];
    const aspect = area.width / area.height;
    const h = sheet.height / sheet.width;
    const slope = sy - aspect * cy * sx;
    const depth = slope > 0.05 ? (aspect * (h * cx + sy * sx) - cy) / slope : OPEN_DEPTH.max;
    return clamp(depth, OPEN_DEPTH.min, OPEN_DEPTH.max);
  };

  const limitTurn = () => {
    const base = { x: rest.x * (1 - k), y: rest.y * (1 - k) };
    turn.x = clamp(turn.x, -LIMIT.x - base.x, LIMIT.x - base.x);
    turn.y = clamp(turn.y, -LIMIT.y - base.y, LIMIT.y - base.y);
  };

  /** O giro e a inclinação atuais, para o leitor de tela. */
  const announce = () => {
    const x = Math.round(rest.x * (1 - k) + turn.x) || 0;
    const y = Math.round(rest.y * (1 - k) + turn.y) || 0;
    const text = valueText.replace('{y}', String(y)).replace('{x}', String(x));
    if (text === told) return;
    told = text;
    handle.setAttribute('aria-valuenow', String(y));
    handle.setAttribute('aria-valuetext', text);
  };

  const readScroll = () => {
    if (reduce.matches) {
      k = 0;
      lift = 0;
      limitTurn();
      return;
    }
    const vh = window.innerHeight;
    const rect = root.getBoundingClientRect();
    const lead = vh * LEAD;
    lift = clamp(rect.top / lead, 0, 1);
    const range = Math.max(1, rect.height - panel.offsetHeight + lead);
    const next = smooth(clamp((lead - rect.top) / range / DONE, 0, 1));
    if (next > k && k < 1) {
      const left = (1 - next) / (1 - k);
      turn.x *= left;
      turn.y *= left;
    }
    // Já de frente, seguir descendo desfaz o giro que ficou (o do teclado).
    if (next === 1 && k === 1 && rect.top < top && !drag) {
      turn.x = 0;
      turn.y = 0;
    }
    top = rect.top;
    k = next;
    if (k > 0.5) root.dataset.turned = ''; // o aviso do toque sai da frente da tela
    limitTurn();
    announce();
  };

  const draw = () => {
    if (sheet.width === 0 || area.width === 0) return;
    const count = sheets.length - 1;
    const depth = mix(openDepth(), CLOSED_GAP * count, pose.k);
    const box = boxOf(pose.x, pose.y, depth);
    const scale = Math.min(
      1,
      area.width / (box.width * sheet.width),
      area.height / (box.height * sheet.width),
    );
    const gap = (depth * sheet.width) / count;
    // O que sobra acima da pilha, enquanto ela ainda não prendeu.
    const spare = Math.max(0, area.height - box.height * sheet.width * scale) / 2;
    scene.style.transform = `translateY(${(-spare * pose.lift).toFixed(1)}px) scale(${scale.toFixed(4)}) rotateX(${pose.x.toFixed(2)}deg) rotateY(${pose.y.toFixed(2)}deg)`;
    sheets.forEach((el, index) => {
      el.style.transform = `translateZ(${((count / 2 - index) * gap).toFixed(1)}px)`;
    });
    shadows.forEach((el, index) => {
      if (index > 0) el.style.opacity = (1 - pose.k).toFixed(3);
    });
  };

  const step = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const free = drag || reduce.matches ? 0 : 1 - k;
    const target: Pose = {
      x: rest.x * (1 - k) + turn.x - hover.y * HOVER.x * free,
      y: rest.y * (1 - k) + turn.y + hover.x * HOVER.y * free,
      k,
      lift,
    };
    const ease = settled && !reduce.matches ? 1 - Math.exp(-dt * FOLLOW) : 1;
    let moving = false;
    for (const key of ['x', 'y', 'k', 'lift'] as const) {
      const left = target[key] - pose[key];
      if (Math.abs(left) < (key === 'x' || key === 'y' ? 0.02 : 0.0004)) pose[key] = target[key];
      else {
        pose[key] += left * ease;
        moving = ease < 1;
      }
    }
    settled = true;
    draw();
    if (moving && visible) frame = window.requestAnimationFrame(step);
  };

  const request = () => {
    if (frame || !visible) return;
    last = performance.now();
    frame = window.requestAnimationFrame(step);
  };

  const turnBy = (x: number, y: number) => {
    turn.x += x;
    turn.y += y;
    limitTurn();
    root.dataset.turned = '';
    request();
  };

  const onScroll = () => {
    if (!visible) return;
    readScroll();
    request();
  };

  handle.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    const touch = event.pointerType === 'touch';
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      rate: touch ? TURN.touch : TURN.mouse,
      moved: !touch,
    };
    handle.setPointerCapture(event.pointerId);
  });

  handle.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId === drag.id) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      // No toque, espera o gesto se definir: na vertical, o navegador rola a página.
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (dx !== 0 || dy !== 0) turnBy(-dy * drag.rate, dx * drag.rate);
      return;
    }
    if (event.pointerType !== 'mouse' || area.width === 0) return;
    hover.x = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    hover.y = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
    request();
  });

  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag = null;
    if (k > 0.98) {
      turn.x = 0;
      turn.y = 0;
    }
    announce();
    request();
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);

  handle.addEventListener('pointerleave', () => {
    if (drag) return;
    hover.x = 0;
    hover.y = 0;
    request();
  });

  handle.addEventListener('keydown', (event) => {
    const keys: Record<string, [number, number]> = {
      ArrowLeft: [0, -KEY_STEP],
      ArrowRight: [0, KEY_STEP],
      ArrowUp: [KEY_STEP, 0],
      ArrowDown: [-KEY_STEP, 0],
      Home: [-turn.x, -turn.y],
    };
    const by = keys[event.key];
    if (!by || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    turnBy(...by);
    announce();
  });

  new ResizeObserver(() => {
    const style = getComputedStyle(panel);
    const px = (value: string) => Number.parseFloat(value) || 0;
    area.width = panel.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
    area.height = panel.clientHeight - px(style.paddingTop) - px(style.paddingBottom);
    sheet.width = scene.offsetWidth;
    sheet.height = scene.offsetHeight;
    rest = sheet.height > sheet.width ? REST_TALL : REST_WIDE;
    readScroll();
    if (!root.hasAttribute('data-ready')) {
      pose.k = k;
      pose.lift = lift;
      pose.x = rest.x * (1 - k);
      pose.y = rest.y * (1 - k);
      announce();
      root.dataset.ready = '';
    }
    draw();
    request();
  }).observe(panel);

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) onScroll();
  }).observe(root);

  window.addEventListener('scroll', onScroll, { passive: true });
  reduce.addEventListener('change', onScroll);
}
