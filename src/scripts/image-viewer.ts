/*
 * Visualizador de imagem ampliada (ImageViewer.astro; D170, D173).
 *
 * Abertura: o clique comum (ou o Enter) no link de uma imagem do case
 * ([data-zoom-src], CaseMedia) abre o <dialog> único da página, no lugar da
 * nova aba (preventDefault). O link segue sendo um link (D184): sem
 * JavaScript, e com Ctrl, ⌘, Shift ou Alt + clique ou o botão do meio (que
 * nem dispara o click), abre o arquivo grande em nova aba, como o navegador
 * faz. Com o script, o link ganha o aria-haspopup="dialog". A imagem entra
 * na hora com a versão que a página já carregou (currentSrc) e troca pela
 * maior largura (a do arquivo) quando ela termina de carregar e decodificar:
 * mesmo tamanho na tela, sem salto. O tamanho ajustado à tela é medido só na
 * abertura e no ResizeObserver do palco.
 *
 * Zoom e arraste: só transform (translate e scale) na placa, escrito num
 * requestAnimationFrame. A escala vai de 1 (ajustada à tela) até o tamanho
 * real do arquivo (um pixel do arquivo por pixel CSS), no mínimo 2×. O ponto
 * sob o ponteiro (ou o centro, nos botões e teclas) fica parado no zoom.
 *   - roda do mouse e pinça do trackpad (ctrl + roda): zoom no ponteiro;
 *   - pinça no toque (dois dedos, Pointer Events): zoom e arraste juntos;
 *   - duplo clique (mouse) ou duplo toque: ajustada ↔ 2× no ponto;
 *   - arrastar (mouse, caneta ou um dedo) move a imagem ampliada;
 *   - botões − / + / ajustar e as teclas − + 0; as setas movem a vista, como
 *     uma rolagem (seta para baixo mostra o que está abaixo).
 * Os botões e as teclas animam o zoom (CSS, --duration-medium); os gestos
 * seguem o dedo, sem transição. will-change só durante o gesto.
 *
 * Fecha com o ×, com o Esc e com um clique ou toque fora da imagem quando ela
 * não está ampliada; o foco volta ao link que abriu. A página atrás não rola
 * (data-modal-open no <html>, como na prévia do currículo).
 *
 * Movimento reduzido (D60): abre e fecha sem fade (sem o quadro "antes" que
 * dispara a transição) e o zoom dos botões vai seco (o base.css corta a
 * transição do transform).
 *
 * O listener da roda não é passivo de propósito: ele impede o zoom da página
 * inteira (ctrl + roda) e a rolagem, só dentro do visualizador aberto.
 */

const DOUBLE_SCALE = 2; // zoom do duplo clique e o limite mínimo do zoom
const STEP = 1.5; // fator dos botões e das teclas + e −
const WHEEL_RATE = 0.002; // roda do mouse: um passo (100px) ≈ 1,22×
const PINCH_RATE = 0.01; // pinça do trackpad (ctrl + roda), deltas pequenos
const WHEEL_LINE = 16; // px por linha, quando a roda conta em linhas
const WHEEL_IDLE_MS = 150; // fim do gesto da roda (tira o will-change)
const PAN_STEP = 64; // px por seta
const TAP_SLOP = 8; // px: até aqui é toque ou clique, não arraste
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP = 24; // px entre os dois toques
const CLOSE_FALLBACK_MS = 600; // caso o transitionend não chegue (aba em segundo plano)
const EPSILON = 0.001;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

interface Point {
  x: number;
  y: number;
}

type Gesture =
  | { kind: 'pan'; start: Point; x0: number; y0: number }
  | { kind: 'pinch'; dist: number; mid: Point; scale0: number; x0: number; y0: number };

export function setupImageViewer(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-image-viewer]');
  if (!dialog) return;
  const stage = dialog.querySelector<HTMLElement>('[data-viewer-stage]');
  const plate = dialog.querySelector<HTMLElement>('[data-viewer-plate]');
  const img = dialog.querySelector<HTMLImageElement>('[data-viewer-img]');
  const level = dialog.querySelector<HTMLElement>('[data-viewer-level]');
  const zoomIn = dialog.querySelector<HTMLElement>('[data-viewer-in]');
  const zoomOut = dialog.querySelector<HTMLElement>('[data-viewer-out]');
  const fit = dialog.querySelector<HTMLElement>('[data-viewer-fit]');
  const closeButton = dialog.querySelector<HTMLElement>('[data-viewer-close]');
  if (!stage || !plate || !img || !level || !zoomIn || !zoomOut || !fit || !closeButton) return;

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let opener: HTMLElement | null = null;
  let session = 0; // troca a cada abertura e fechamento: a carga antiga não troca a imagem
  let closing = false;
  let fallback = 0;

  // Medidas (abertura e ResizeObserver).
  let natW = 1; // largura do arquivo
  let natH = 1;
  let plateW = 1; // placa ajustada à tela (imagem + respiro), em px CSS
  let plateH = 1;
  let availW = 1; // área do palco, sem o padding
  let availH = 1;
  let center: Point = { x: 0, y: 0 }; // centro da área, na janela
  let maxScale = DOUBLE_SCALE;

  // Vista.
  let scale = 1;
  let x = 0;
  let y = 0;
  let ticking = false;

  const render = () => {
    ticking = false;
    plate.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    level.textContent = `${Math.round(scale * 100)}%`;
    zoomOut.setAttribute('aria-disabled', String(scale <= 1 + EPSILON));
    zoomIn.setAttribute('aria-disabled', String(scale >= maxScale - EPSILON));
    fit.setAttribute('aria-disabled', String(scale <= 1 + EPSILON));
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(render);
  };

  /** Escala e deslocamento, dentro dos limites: a imagem ampliada não sai da área. */
  const setView = (nextScale: number, nextX: number, nextY: number, animate = false) => {
    scale = clamp(nextScale, 1, maxScale);
    const limitX = Math.max(0, (plateW * scale - availW) / 2);
    const limitY = Math.max(0, (plateH * scale - availH) / 2);
    x = clamp(nextX, -limitX, limitX);
    y = clamp(nextY, -limitY, limitY);
    plate.toggleAttribute('data-animate', animate && !reduced.matches);
    request();
  };

  /** Zoom com o ponto (na janela) parado sob o ponteiro. */
  const zoomAt = (nextScale: number, point: Point, animate = false) => {
    const target = clamp(nextScale, 1, maxScale);
    const px = point.x - center.x;
    const py = point.y - center.y;
    const ratio = target / scale;
    setView(target, px - (px - x) * ratio, py - (py - y) * ratio, animate);
  };

  const reset = (animate = false) => setView(1, 0, 0, animate);

  const toggleAt = (point: Point) => {
    if (scale > 1 + EPSILON) reset(true);
    else zoomAt(Math.min(DOUBLE_SCALE, maxScale), point, true);
  };

  /** Lê o palco e a placa; depois escreve o tamanho ajustado da imagem. */
  const measure = () => {
    const rect = stage.getBoundingClientRect();
    const style = getComputedStyle(stage);
    const left = Number.parseFloat(style.paddingLeft) || 0;
    const right = Number.parseFloat(style.paddingRight) || 0;
    const top = Number.parseFloat(style.paddingTop) || 0;
    const bottom = Number.parseFloat(style.paddingBottom) || 0;
    const inset = plate.hasAttribute('data-bare')
      ? 0
      : Number.parseFloat(getComputedStyle(plate).paddingLeft) || 0;
    availW = Math.max(1, rect.width - left - right);
    availH = Math.max(1, rect.height - top - bottom);
    center = { x: rect.left + left + availW / 2, y: rect.top + top + availH / 2 };
    // Ajustada à tela, sem passar do tamanho do arquivo.
    const factor = Math.max(
      0.01,
      Math.min(1, (availW - 2 * inset) / natW, (availH - 2 * inset) / natH),
    );
    const width = Math.max(1, Math.round(natW * factor));
    const height = Math.max(1, Math.round(natH * factor));
    plateW = width + 2 * inset;
    plateH = height + 2 * inset;
    maxScale = Math.max(DOUBLE_SCALE, natW / width);
    img.style.width = `${width}px`;
    img.style.height = `${height}px`;
  };

  // ── Abrir e fechar ──────────────────────────────────────────────────────

  const open = (trigger: HTMLElement): void => {
    if (dialog.open) return;
    const picture = trigger.querySelector('img');
    const full = trigger.dataset.zoomSrc ?? '';
    const shown = picture?.currentSrc || full;
    if (!shown) return;
    session += 1;
    const id = session;
    opener = trigger;
    natW = Number(trigger.dataset.zoomWidth) || picture?.naturalWidth || 1;
    natH = Number(trigger.dataset.zoomHeight) || picture?.naturalHeight || 1;
    img.alt = picture?.alt ?? '';
    img.src = shown;
    plate.toggleAttribute('data-bare', trigger.hasAttribute('data-zoom-bare'));
    scale = 1;
    x = 0;
    y = 0;
    plate.removeAttribute('data-animate');

    root.setAttribute('data-modal-open', '');
    dialog.removeAttribute('data-state');
    dialog.showModal();
    measure();
    render();
    closeButton.focus({ preventScroll: true });
    // Uma leitura de estilo fixa a opacidade 0; só então o estado "open" liga o
    // fade. Com movimento reduzido, sem a leitura: abre seco.
    if (!reduced.matches) void getComputedStyle(dialog).opacity;
    dialog.setAttribute('data-state', 'open');

    // A maior largura, só agora; entra quando estiver pronta para desenhar.
    if (full && full !== shown) {
      const loader = new Image();
      loader.src = full;
      loader
        .decode()
        .then(() => {
          if (id === session && dialog.open) img.src = full;
        })
        .catch(() => {});
    }
  };

  const finish = (): void => {
    if (!closing) return;
    closing = false;
    window.clearTimeout(fallback);
    dialog.removeAttribute('data-state');
    dialog.close();
    session += 1;
    img.removeAttribute('src');
    root.removeAttribute('data-modal-open');
    opener?.focus({ preventScroll: true });
    opener = null;
  };

  const close = (): void => {
    if (!dialog.open || closing) return;
    closing = true;
    if (reduced.matches) return finish();
    dialog.setAttribute('data-state', 'closing');
    fallback = window.setTimeout(finish, CLOSE_FALLBACK_MS);
  };

  dialog.addEventListener('transitionend', (event) => {
    if (event.target === dialog && event.propertyName === 'opacity') finish();
  });

  // Esc: o <dialog> fecharia seco; fechamos pela saída em fade.
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  // Só o clique comum: com modificador, o navegador abre a nova aba (D184).
  for (const link of document.querySelectorAll('[data-zoom-src]'))
    link.setAttribute('aria-haspopup', 'dialog');
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLElement>('[data-zoom-src]');
    if (!link || dialog.contains(link)) return;
    event.preventDefault();
    open(link);
  });

  // ── Controles ───────────────────────────────────────────────────────────

  const enabled = (button: HTMLElement) => button.getAttribute('aria-disabled') !== 'true';
  zoomIn.addEventListener('click', () => {
    if (enabled(zoomIn)) zoomAt(scale * STEP, center, true);
  });
  zoomOut.addEventListener('click', () => {
    if (enabled(zoomOut)) zoomAt(scale / STEP, center, true);
  });
  fit.addEventListener('click', () => {
    if (enabled(fit)) reset(true);
  });
  closeButton.addEventListener('click', close);

  dialog.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || closing) return;
    const zoomed = scale > 1 + EPSILON;
    switch (event.key) {
      case '+':
      case '=':
        zoomAt(scale * STEP, center, true);
        break;
      case '-':
      case '_':
        zoomAt(scale / STEP, center, true);
        break;
      case '0':
        reset(true);
        break;
      case 'ArrowLeft':
        if (!zoomed) return;
        setView(scale, x + PAN_STEP, y, true);
        break;
      case 'ArrowRight':
        if (!zoomed) return;
        setView(scale, x - PAN_STEP, y, true);
        break;
      case 'ArrowUp':
        if (!zoomed) return;
        setView(scale, x, y + PAN_STEP, true);
        break;
      case 'ArrowDown':
        if (!zoomed) return;
        setView(scale, x, y - PAN_STEP, true);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  // ── Gestos ──────────────────────────────────────────────────────────────

  const pointers = new Map<number, Point>();
  let gesture: Gesture | null = null;
  let down: Point = { x: 0, y: 0 };
  let moved = false;
  let downOnPlate = false;
  let lastTap = { time: 0, x: 0, y: 0 };
  let lastPointerType = 'mouse';

  const startPan = (point: Point) => {
    gesture = { kind: 'pan', start: point, x0: x, y0: y };
    if (scale > 1 + EPSILON) plate.setAttribute('data-dragging', '');
  };

  const pair = () => {
    const [a, b] = [...pointers.values()];
    if (!a || !b) return null;
    return {
      dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  };

  const endGesture = () => {
    gesture = null;
    plate.removeAttribute('data-dragging');
    plate.style.removeProperty('will-change');
  };

  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    lastPointerType = event.pointerType;
    stage.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    plate.removeAttribute('data-animate');
    plate.style.willChange = 'transform';
    if (pointers.size === 1) {
      down = point;
      moved = false;
      downOnPlate = plate.contains(event.target as Node);
      startPan(point);
    } else if (pointers.size === 2) {
      const now = pair();
      moved = true;
      plate.removeAttribute('data-dragging');
      if (now) gesture = { kind: 'pinch', ...now, scale0: scale, x0: x, y0: y };
    }
  });

  stage.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (gesture.kind === 'pinch') {
      const now = pair();
      if (!now) return;
      const next = clamp((gesture.scale0 * now.dist) / gesture.dist, 1, maxScale);
      const ratio = next / gesture.scale0;
      const startX = gesture.mid.x - center.x;
      const startY = gesture.mid.y - center.y;
      setView(
        next,
        now.mid.x - center.x - (startX - gesture.x0) * ratio,
        now.mid.y - center.y - (startY - gesture.y0) * ratio,
      );
      return;
    }
    const dx = point.x - gesture.start.x;
    const dy = point.y - gesture.start.y;
    if (!moved && Math.hypot(point.x - down.x, point.y - down.y) > TAP_SLOP) moved = true;
    if (scale > 1 + EPSILON) setView(scale, gesture.x0 + dx, gesture.y0 + dy);
  });

  const release = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);

    // Da pinça para um dedo só: o arraste continua com o que ficou.
    if (pointers.size === 1) {
      const [rest] = [...pointers.values()];
      if (rest) startPan(rest);
      return;
    }
    if (pointers.size > 0) return;
    endGesture();
    if (moved || event.type !== 'pointerup') return;

    const point = { x: event.clientX, y: event.clientY };
    // Duplo toque (toque e caneta; o mouse usa o dblclick abaixo).
    if (event.pointerType !== 'mouse' && downOnPlate) {
      const now = event.timeStamp;
      const near = Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < DOUBLE_TAP_SLOP;
      if (now - lastTap.time < DOUBLE_TAP_MS && near) {
        lastTap = { time: 0, x: 0, y: 0 };
        toggleAt(point);
        return;
      }
      lastTap = { time: now, ...point };
      return;
    }
    // Clique ou toque fora da imagem, sem zoom: fecha.
    if (!downOnPlate && scale <= 1 + EPSILON) close();
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  stage.addEventListener('dblclick', (event) => {
    if (lastPointerType !== 'mouse' || !plate.contains(event.target as Node)) return;
    toggleAt({ x: event.clientX, y: event.clientY });
  });

  let wheelIdle = 0;
  stage.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? WHEEL_LINE : event.deltaMode === 2 ? availH : 1;
      const rate = event.ctrlKey ? PINCH_RATE : WHEEL_RATE;
      plate.style.willChange = 'transform';
      zoomAt(scale * Math.exp(-event.deltaY * unit * rate), { x: event.clientX, y: event.clientY });
      window.clearTimeout(wheelIdle);
      wheelIdle = window.setTimeout(() => {
        if (!gesture) plate.style.removeProperty('will-change');
      }, WHEEL_IDLE_MS);
    },
    { passive: false },
  );

  // Janela mudou de tamanho (ou girou) com o visualizador aberto: reajusta.
  new ResizeObserver(() => {
    if (!dialog.open) return;
    measure();
    setView(scale, x, y);
  }).observe(stage);
}
