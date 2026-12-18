/*
 * Lente de vidro com frame de seleção (Lens.astro; D15, D33, D108). Componente
 * genérico; hoje, a foto do Sobre, com o halftone do raio-x (photo-xray.ts;
 * D19, D109, D122). O hero usava a lente até o D136.
 *
 * Comportamento:
 *   - Mouse ou caneta sobre o anfitrião: a lente segue o ponteiro, com um
 *     atraso de --lens-follow.
 *   - Sem ponteiro (toque, mouse fora): passeia sozinha numa curva suave
 *     (Lissajous) pelo anfitrião, uma volta a cada --lens-tour; o ponteiro
 *     assume quando entra, e ela volta a passear com o atraso de --lens-glide.
 *   - Clique (enquanto o botão está apertado) ou toque (por --lens-hold, com a
 *     lente indo até o dedo): realce e zoom de --lens-zoom.
 *   - Toque que começa na lente e arrasta: a lente vai junto com o dedo, sem
 *     atraso e sem zoom, presa no ponto em que foi pega (não pula para o
 *     centro do dedo) e sempre inteira dentro do anfitrião (com a legenda).
 *     Ao soltar, fica parada ali; volta a passear quando o anfitrião sai da
 *     tela, com um toque fora dela ou com o mouse. Só a lente tem
 *     touch-action: none (Lens.astro, [data-lens-drag]): um gesto que começa
 *     fora dela rola a página como sempre. Pointer Events, com
 *     setPointerCapture no anfitrião (o dedo pode sair da foto).
 *
 * Desempenho: listeners passivos; um requestAnimationFrame por quadro, que só
 * escreve dois transforms (a janela e a vista, em pixel inteiro, para o texto
 * não borrar); o zoom é uma transição de CSS. Medidas só no ResizeObserver:
 * o tamanho do anfitrião e da lente e a posição do anfitrião na página. O
 * laço para fora da tela (IntersectionObserver), com a aba escondida e quando
 * a lente chega ao ponteiro parado. A refração da borda do vidro
 * (lens-glass.ts, só Chromium com mouse) refaz o mapa só no resize.
 *
 * A posição do anfitrião é medida em relação à página: serve a um anfitrião
 * que rola com ela. Um anfitrião preso (sticky) ou que se move com
 * transform deve passar measureOnPointer: true, para medir a posição no
 * evento do ponteiro.
 *
 * Legenda (D121, foto do Sobre: [data-lens-caption]): o passeio desconta a
 * largura e a altura dela, para ela não sair do anfitrião (que recorta).
 *
 * Movimento reduzido (D60) e sem JavaScript: a lente não aparece (hidden).
 */

import { setupLensRefraction } from './lens-glass';
import { toMs } from './units';

export interface LensOptions {
  /** Espera antes de mostrar a lente (ex.: a imagem decodificar). */
  ready?: Promise<unknown>;
  /** Chamado quando o anfitrião muda de tamanho, depois das medidas da lente. */
  onResize?: () => void;
  /** Mede a posição do anfitrião a cada evento do ponteiro (anfitrião preso ou com transform). */
  measureOnPointer?: boolean;
}

export interface LensHandle {
  /** Para tudo e esconde a lente. */
  destroy(): void;
}

type Mode = 'auto' | 'pointer' | 'hold' | 'drag' | 'parked';

const TAP_DISTANCE = 12; // px: até aqui, um toque não é arrasto
const TAP_TIME = 400; // ms: até aqui, um toque não é toque longo

export function setupLens(
  host: HTMLElement,
  lens: HTMLElement | null,
  options: LensOptions = {},
): LensHandle | null {
  const move = lens?.querySelector<HTMLElement>('[data-lens-move]');
  const view = lens?.querySelector<HTMLElement>('[data-lens-view]');
  // Legenda embaixo do frame (D121, foto do Sobre): o passeio deixa espaço para ela.
  const caption = lens?.querySelector<HTMLElement>('[data-lens-caption]') ?? null;
  if (!lens || !move || !view || !('ResizeObserver' in window)) return null;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Tokens de movimento, lidos uma vez (e de novo no resize).
  let follow = 150;
  let glide = 600;
  let tour = 18000;
  let hold = 1200;

  // Medidas (ResizeObserver).
  let hostW = 0;
  let hostH = 0;
  let hostLeft = 0; // em relação à página
  let hostTop = 0;
  let lensW = 0;
  let lensH = 0;
  let captionW = 0; // largura da legenda (pode passar da lente)
  let captionBelow = 0; // quanto a legenda desce abaixo da lente

  // Estado.
  let mode: Mode = 'auto';
  let clientX = 0;
  let clientY = 0;
  let x = Number.NaN; // centro da lente, em px do anfitrião
  let y = Number.NaN;
  let targetX = 0;
  let targetY = 0;
  let clock = 0; // tempo do passeio, só anda quando ele está ativo
  let holdUntil = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  let started = false;
  let destroyed = false;
  let zoomed = false;
  let downAt = 0;
  let downX = 0;
  let downY = 0;
  let lastWritten = '';
  let dragId: number | null = null; // o dedo que arrasta a lente
  let grabX = 0; // do dedo ao centro da lente, no momento em que ela foi pega
  let grabY = 0;

  const readTokens = () => {
    const style = getComputedStyle(lens);
    follow = toMs(style.getPropertyValue('--lens-follow'), follow);
    glide = toMs(style.getPropertyValue('--lens-glide'), glide);
    tour = toMs(style.getPropertyValue('--lens-tour'), tour);
    hold = toMs(style.getPropertyValue('--lens-hold'), hold);
  };

  const measureHost = () => {
    const rect = host.getBoundingClientRect();
    hostLeft = rect.left + window.scrollX;
    hostTop = rect.top + window.scrollY;
  };

  /** Ponto da janela (clientX, clientY) em px do anfitrião. */
  const toHost = (): [number, number] => [
    clientX + window.scrollX - hostLeft,
    clientY + window.scrollY - hostTop,
  ];

  // Passeio: uma curva de Lissajous dentro do anfitrião, com folga para a lente
  // e a legenda embaixo dela (que pode ser mais larga que a lente).
  const tourPoint = (time: number): [number, number] => {
    const t = (time / tour) * Math.PI * 2;
    const ax = Math.max(0, hostW - Math.max(lensW, captionW)) / 2;
    const ay = Math.max(0, hostH - lensH - captionBelow) / 2;
    return [
      hostW / 2 + ax * 0.9 * Math.sin(t),
      (hostH - captionBelow) / 2 + ay * 0.8 * Math.sin(t * 1.618 + Math.PI / 3),
    ];
  };

  /** Centro da lente preso no anfitrião, com a lente (e a legenda) inteira dentro. */
  const inside = (cx: number, cy: number): [number, number] => {
    const halfW = Math.max(lensW, captionW) / 2;
    const minY = lensH / 2;
    const maxY = hostH - lensH / 2 - captionBelow;
    return [
      halfW * 2 >= hostW ? hostW / 2 : Math.min(hostW - halfW, Math.max(halfW, cx)),
      maxY <= minY ? hostH / 2 : Math.min(maxY, Math.max(minY, cy)),
    ];
  };

  const setZoom = (on: boolean) => {
    if (zoomed === on) return;
    zoomed = on;
    lens.toggleAttribute('data-zoom', on);
  };

  const write = () => {
    // Pixel inteiro na tela, e não só no anfitrião: um anfitrião em meio pixel
    // (a foto do Sobre, numa coluna fracionária) deixaria as bordas de 1px borradas.
    // (scrollX e scrollY não forçam layout.)
    const screenX = hostLeft - window.scrollX;
    const screenY = hostTop - window.scrollY;
    const fracX = screenX - Math.floor(screenX);
    const fracY = screenY - Math.floor(screenY);
    const left = Math.round(x - lensW / 2 + fracX) - fracX;
    const top = Math.round(y - lensH / 2 + fracY) - fracY;
    const key = `${left},${top}`;
    if (key === lastWritten) return;
    lastWritten = key;
    move.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    view.style.transform = `translate3d(${-left}px, ${-top}px, 0)`;
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(64, last ? now - last : 16);
    last = now;

    if (mode === 'hold' && now >= holdUntil) {
      mode = 'auto';
      setZoom(false);
    }

    let tau = follow;
    if (mode === 'auto') {
      clock += dt;
      [targetX, targetY] = tourPoint(clock);
      tau = glide;
    } else if (mode === 'pointer') {
      [targetX, targetY] = toHost();
    } else if (mode === 'drag') {
      // O dedo leva a lente sem atraso (um quadro), inteira dentro do anfitrião.
      const [hx, hy] = toHost();
      [targetX, targetY] = inside(hx + grabX, hy + grabY);
      tau = 1;
    } else if (mode === 'parked') {
      [targetX, targetY] = inside(targetX, targetY);
    }
    targetX = Math.min(hostW, Math.max(0, targetX));
    targetY = Math.min(hostH, Math.max(0, targetY));

    if (Number.isNaN(x)) {
      x = targetX;
      y = targetY;
    } else {
      const k = 1 - Math.exp(-dt / Math.max(1, tau));
      x += (targetX - x) * k;
      y += (targetY - y) * k;
    }
    write();

    // Parado sobre o ponteiro imóvel: o laço dorme até o próximo movimento.
    const settled =
      (mode === 'pointer' || mode === 'drag' || mode === 'parked') &&
      Math.abs(targetX - x) < 0.5 &&
      Math.abs(targetY - y) < 0.5;
    if (!settled) request();
    else last = 0;
  };

  const running = () =>
    started && !destroyed && visible && !reduce.matches && document.visibilityState === 'visible';

  function request() {
    if (frame || !running()) return;
    frame = window.requestAnimationFrame(tick);
  }

  const stop = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const sync = () => {
    if (running()) request();
    else stop();
  };

  // ── Ponteiro ────────────────────────────────────────────────────────────

  const fromEvent = (event: PointerEvent) => {
    if (options.measureOnPointer) measureHost();
    clientX = event.clientX;
    clientY = event.clientY;
  };

  const hovers = (event: PointerEvent) =>
    event.pointerType === 'mouse' || event.pointerType === 'pen';

  const endDrag = () => {
    if (dragId === null) return;
    if (host.hasPointerCapture(dragId)) host.releasePointerCapture(dragId);
    dragId = null;
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerId === dragId) {
      fromEvent(event);
      request();
      return;
    }
    if (!hovers(event)) return;
    fromEvent(event);
    mode = 'pointer';
    request();
  };

  const onLeave = (event: PointerEvent) => {
    if (!hovers(event)) return;
    mode = 'auto';
    setZoom(false);
    request();
  };

  const onDown = (event: PointerEvent) => {
    if (hovers(event)) {
      if (event.button !== 0) return;
      fromEvent(event);
      mode = 'pointer';
      setZoom(true);
      request();
      return;
    }
    downAt = event.timeStamp;
    downX = event.clientX;
    downY = event.clientY;
    // Toque na lente: começa o arrasto (fora dela, o gesto é da página).
    if (dragId !== null || Number.isNaN(x) || !move.contains(event.target as Node)) return;
    fromEvent(event);
    const [hx, hy] = toHost();
    grabX = x - hx;
    grabY = y - hy;
    dragId = event.pointerId;
    try {
      host.setPointerCapture(dragId);
    } catch {
      // Ponteiro já solto: o pointerup chega em seguida.
    }
    mode = 'drag';
    setZoom(false);
    request();
  };

  const onUp = (event: PointerEvent) => {
    if (hovers(event)) {
      setZoom(false);
      return;
    }
    // Toque curto e sem arrasto: a lente vai até o dedo e cresce por --lens-hold.
    const tap =
      event.timeStamp - downAt < TAP_TIME &&
      Math.hypot(event.clientX - downX, event.clientY - downY) < TAP_DISTANCE;
    if (event.pointerId === dragId) {
      endDrag();
      if (!tap) {
        // Solta onde o dedo deixou: parada até sair da tela (ou outro toque).
        [targetX, targetY] = inside(x, y);
        mode = 'parked';
        request();
        return;
      }
    }
    if (!tap) return;
    fromEvent(event);
    [targetX, targetY] = toHost();
    mode = 'hold';
    holdUntil = performance.now() + hold;
    setZoom(true);
    request();
  };

  const onCancel = (event: PointerEvent) => {
    if (event.pointerId === dragId) {
      endDrag();
      [targetX, targetY] = inside(x, y);
      mode = 'parked';
      request();
    }
    if (mode !== 'hold') setZoom(false);
  };

  const passive = { passive: true } as const;
  host.addEventListener('pointermove', onMove, passive);
  host.addEventListener('pointerleave', onLeave, passive);
  host.addEventListener('pointerdown', onDown, passive);
  host.addEventListener('pointerup', onUp, passive);
  host.addEventListener('pointercancel', onCancel, passive);
  // A página rola sob o ponteiro parado: a lente acompanha o novo ponto.
  const onScroll = () => {
    if (mode === 'pointer') request();
  };
  window.addEventListener('scroll', onScroll, passive);

  // ── Medidas, visibilidade e movimento reduzido ──────────────────────────

  // Refração do vidro, onde houver (só Chromium com mouse): o mapa sai das medidas da lente.
  const refraction = setupLensRefraction(lens);

  const resizeObserver = new ResizeObserver(() => {
    readTokens();
    hostW = host.clientWidth;
    hostH = host.clientHeight;
    lensW = move.offsetWidth;
    lensH = move.offsetHeight;
    if (caption) {
      // Largura em px pares: centrada na lente (largura em múltiplos de 12px), a
      // pílula fica em pixel inteiro, com as bordas nítidas.
      const text = caption.firstElementChild as HTMLElement | null;
      if (text) {
        text.style.minInlineSize = '';
        captionW = Math.ceil(text.getBoundingClientRect().width / 2) * 2;
        text.style.minInlineSize = `${captionW}px`;
      }
      captionBelow = caption.offsetTop + caption.offsetHeight - lensH;
    }
    measureHost();
    refraction?.update();
    options.onResize?.();
    lastWritten = '';
    request();
  });
  resizeObserver.observe(host);
  resizeObserver.observe(move);
  // A legenda muda de largura quando a fonte chega.
  if (caption?.firstElementChild) resizeObserver.observe(caption.firstElementChild);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    // Parada pelo dedo: fora da tela, volta a passear (desliza até o passeio ao voltar).
    if (!visible && mode === 'parked') mode = 'auto';
    sync();
  });
  intersection.observe(host);

  const onMotion = () => {
    lens.hidden = reduce.matches;
    if (reduce.matches) setZoom(false);
    sync();
  };
  reduce.addEventListener('change', onMotion);
  document.addEventListener('visibilitychange', sync);

  const start = () => {
    if (destroyed) return;
    started = true;
    lens.hidden = reduce.matches;
    // Só agora a lente recebe o toque (touch-action: none nela; Lens.astro).
    lens.toggleAttribute('data-lens-drag', true);
    // Um quadro depois de existir, para o fade de entrada (opacity) rodar.
    window.requestAnimationFrame(() => {
      if (!destroyed) lens.dataset.state = 'on';
    });
    sync();
  };

  if (options.ready) void options.ready.then(start, start);
  else start();

  return {
    destroy() {
      destroyed = true;
      stop();
      resizeObserver.disconnect();
      refraction?.destroy();
      intersection.disconnect();
      reduce.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', sync);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('scroll', onScroll);
      endDrag();
      lens.hidden = true;
      lens.removeAttribute('data-lens-drag');
      delete lens.dataset.state;
    },
  };
}
