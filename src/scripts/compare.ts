/*
 * Slider de comparação (4c-2, D122; CompareHandle.astro, src/styles/compare.css).
 * Uma instância por anfitrião (.compare): a barra vai de 0 (a imagem normal
 * inteira) até a largura do anfitrião (o lado raio-x inteiro), revelado a
 * partir da borda esquerda.
 *
 *   - follow(px): o script de fora (o scroll da timeline, cover-compare.ts) pede
 *     uma posição; a barra vai até ela suavizada (--compare-follow), num
 *     requestAnimationFrame que só roda enquanto ela anda. Depois da primeira
 *     interação da pessoa, follow não faz mais nada.
 *   - reset(px): põe a barra numa posição na hora e esquece a interação (a
 *     troca de case: a barra volta ao início e o scroll volta a controlar).
 *   - A pessoa arrasta a barra (mouse, caneta, toque; o deslocamento conta a
 *     partir de onde ela pegou, sem salto) ou usa as setas para os lados
 *     (5% por vez, 20% com Shift) e Home/End. As setas para cima e para baixo
 *     ficam com a página.
 *
 * Desempenho: por quadro, só 4 transforms (o recorte, o miolo, a barra e o
 * ícone) e, quando o número inteiro da porcentagem muda, o aria-valuenow. A
 * largura do anfitrião e a do ícone vêm do ResizeObserver, nunca do scroll.
 */

import { toMs } from './units';

export interface CompareOptions {
  /** Primeira interação da pessoa (arrastar ou teclado) desde o último reset. */
  onInteract?: () => void;
  /** O anfitrião mudou de largura (depois de medir). */
  onResize?: (width: number) => void;
  /** A barra andou: a posição dela e a largura do anfitrião (px). */
  onMove?: (px: number, width: number) => void;
  /** A pessoa moveu a barra (arrasto ou teclado): a posição nova (px). */
  onDrag?: (px: number) => void;
}

export interface CompareHandle {
  /** Leva a barra até px, suavizada. Sem efeito depois da interação da pessoa. */
  follow(px: number): void;
  /** Põe a barra em px na hora e devolve o controle ao script. */
  reset(px: number): void;
  /** Liga as camadas próprias (will-change) só na capa ativa. */
  setActive(on: boolean): void;
  /** O lado raio-x está pronto: o controle aparece. */
  setReady(): void;
  /** Leva a barra direto à posição (px) e conta como interação da pessoa. */
  place(px: number): void;
  /** Largura do anfitrião (px), do ResizeObserver. */
  readonly width: number;
  /** A pessoa já mexeu desde o último reset. */
  readonly interacted: boolean;
}

/** Distância do ícone até a borda da capa, quando a barra está perto dela (px). */
const KNOB_PAD = 4;
/** Deslocamento mínimo (px) para o arrasto contar como interação. */
const DRAG_MIN = 2;

export function setupCompare(
  root: HTMLElement,
  options: CompareOptions = {},
): CompareHandle | null {
  const clip = root.querySelector<HTMLElement>('[data-compare-clip]');
  const inner = root.querySelector<HTMLElement>('[data-compare-inner]');
  const handle = root.querySelector<HTMLElement>('[data-compare-handle]');
  const knob = handle?.querySelector<HTMLElement>('[data-compare-knob]');
  if (!clip || !inner || !handle || !knob || !('ResizeObserver' in window)) return null;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const textTemplate = handle.dataset.compareText ?? '{value}%';

  let width = 0;
  let knobHalf = 0;
  let follow = 300;
  let value = 0; // posição da barra (px)
  let target = 0;
  let fraction = 0; // value / width, para manter o lugar quando a largura muda
  let interacted = false;
  let frame = 0;
  let last = 0;
  let percent = -1;
  let written = '';

  const clamp = (px: number) => Math.min(width, Math.max(0, px));

  const write = () => {
    const v = Math.round(value * 100) / 100;
    const key = `${v}|${width}`;
    if (key === written) return;
    written = key;
    clip.style.transform = `translate3d(${v - width}px, 0, 0)`;
    inner.style.transform = `translate3d(${width - v}px, 0, 0)`;
    handle.style.transform = `translate3d(${v}px, 0, 0)`;
    options.onMove?.(v, width);
    // O ícone não sai da capa: perto das bordas, ele anda para dentro.
    const edge = knobHalf + KNOB_PAD;
    const shift = Math.max(0, edge - v) - Math.max(0, v - (width - edge));
    knob.style.transform = shift ? `translate3d(${Math.round(shift)}px, 0, 0)` : '';
    const next = width ? Math.round((v / width) * 100) : 0;
    if (next !== percent) {
      percent = next;
      handle.setAttribute('aria-valuenow', String(next));
      handle.setAttribute('aria-valuetext', textTemplate.replace('{value}', String(next)));
    }
  };

  const set = (px: number) => {
    value = clamp(px);
    fraction = width ? value / width : 0;
    write();
  };

  const stop = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(64, last ? now - last : 16);
    last = now;
    const k = 1 - Math.exp(-dt / Math.max(1, follow));
    let next = value + (target - value) * k;
    if (Math.abs(target - next) < 0.25) next = target;
    set(next);
    if (value !== target) frame = window.requestAnimationFrame(tick);
    else last = 0;
  };

  const interact = () => {
    stop();
    if (interacted) return;
    interacted = true;
    options.onInteract?.();
  };

  // ── Arrasto ───────────────────────────────────────────────────────────
  let pointer: number | null = null;
  let startX = 0;
  let startValue = 0;
  let moved = false;

  const end = () => {
    pointer = null;
    delete handle.dataset.dragging;
  };

  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer !== null) return;
    // Mouse: sem seleção de texto nem arrasto da imagem.
    // O preventDefault cancela o foco por clique: foca à mão para que as
    // setas e Home/End funcionem logo depois do arrasto.
    if (event.pointerType === 'mouse') {
      event.preventDefault();
      handle.focus({ preventScroll: true });
    }
    pointer = event.pointerId;
    startX = event.clientX;
    startValue = value;
    moved = false;
    handle.setPointerCapture(event.pointerId);
    handle.dataset.dragging = '';
  });

  handle.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== pointer) return;
      const dx = event.clientX - startX;
      if (!moved && Math.abs(dx) < DRAG_MIN) return;
      moved = true;
      interact();
      target = clamp(startValue + dx);
      set(target);
      options.onDrag?.(target);
    },
    { passive: true },
  );

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    handle.addEventListener(type, (event) => {
      if (event.pointerId === pointer) end();
    });
  }

  // ── Teclado ───────────────────────────────────────────────────────────
  handle.addEventListener('keydown', (event) => {
    const step = width * (event.shiftKey ? 0.2 : 0.05);
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
        next = value - step;
        break;
      case 'ArrowRight':
        next = value + step;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = width;
        break;
      default:
        return;
    }
    event.preventDefault();
    interact();
    target = clamp(next);
    set(target);
    options.onDrag?.(target);
  });

  // ── Medidas ───────────────────────────────────────────────────────────
  const resizeObserver = new ResizeObserver(([entry]) => {
    const next = entry?.contentRect.width ?? root.clientWidth;
    follow = toMs(getComputedStyle(root).getPropertyValue('--compare-follow'), follow);
    // O ícone mede 1em (--compare-icon-size); o font-size vale mesmo com o controle hidden.
    knobHalf = (Number.parseFloat(getComputedStyle(knob).fontSize) || 0) / 2;
    if (next === width) return;
    width = next;
    // A barra fica no mesmo lugar relativo; o alvo do scroll é refeito por quem chama.
    target = fraction * width;
    value = target;
    written = '';
    write();
    options.onResize?.(width);
  });
  resizeObserver.observe(root);

  clip.hidden = false;

  return {
    follow(px: number) {
      if (interacted) return;
      target = clamp(px);
      if (reduce.matches || !width) {
        stop();
        set(target);
        return;
      }
      if (!frame && target !== value) frame = window.requestAnimationFrame(tick);
    },
    reset(px: number) {
      stop();
      interacted = false;
      end();
      target = clamp(px);
      set(target);
    },
    setActive(on: boolean) {
      root.toggleAttribute('data-compare-active', on);
      if (!on) stop();
    },
    setReady() {
      if (!handle.hidden) return;
      handle.hidden = false;
      // Um quadro depois de existir, para o fade de entrada rodar.
      window.requestAnimationFrame(() => {
        handle.dataset.ready = '';
      });
    },
    place(px) {
      interact();
      target = clamp(px);
      set(target);
    },
    get width() {
      return width;
    },
    get interacted() {
      return interacted;
    },
  };
}
