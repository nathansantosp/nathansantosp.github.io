/*
 * Faixa de telas presa (sugestão, 5c; CaseStrip.astro).
 *
 * 1. Imagens: as telas são lazy, mas as que estão fora da tela na horizontal
 *    só carregariam ao entrar, já com a faixa andando. Quando a faixa chega a
 *    uma tela de distância, todas passam para eager.
 * 2. Movimento: o CSS faz sozinho onde há animation-timeline. Sem esse
 *    suporte (Firefox, por exemplo), este script prende a faixa
 *    (data-strip-js; o CSS só prende sem movimento reduzido) e escreve
 *    --strip-p (0 a 1: da faixa presa no topo até a última tela alinhada à
 *    direita), que o CSS converte em transform. Listener passivo, no máximo
 *    um requestAnimationFrame por quadro, só com a faixa na tela
 *    (IntersectionObserver); a altura da caixa presa vem de um
 *    ResizeObserver. A posição vem sempre do scroll.
 * 3. Rolagem lateral (pedido do Nathan, etapa 8; em todo navegador): presa, a
 *    faixa anda 1px para cada 1px de scroll da página, então o gesto lateral
 *    vira scroll da página, só dentro do trecho preso (da primeira tela
 *    alinhada à esquerda à última alinhada à direita: nunca aparece vão):
 *    - toque, caneta e mouse arrastam (touch-action: pan-y nas telas: o swipe
 *      vertical segue nativo; o lateral chega aqui), com inércia ao soltar
 *      (só transform se move: o scroll da página move a faixa);
 *    - o trackpad e o shift + roda (deltaX) andam a faixa; listener passivo
 *      (não segura o scroll vertical sobre a faixa);
 *    - as setas para os lados andam uma tela (suave; direto com movimento
 *      reduzido).
 *    Sem prender (movimento reduzido), a faixa é uma rolagem lateral nativa, e
 *    nada disso age (a caixa não é sticky).
 */
const VIEW_TIMELINE = 'animation-timeline: view()';

export function setupCaseStrips(root: ParentNode = document): void {
  const strips = [...root.querySelectorAll<HTMLElement>('[data-case-strip]:not([data-strip-on])')];
  if (strips.length === 0) return;
  for (const strip of strips) strip.dataset.stripOn = '';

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
  for (const strip of strips) near.observe(strip);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const strip of strips) setupSideways(strip, reduce);

  if (window.CSS && CSS.supports(VIEW_TIMELINE)) return;

  const visible = new Set<HTMLElement>();
  const stageHeight = new WeakMap<Element, number>();
  const last = new WeakMap<HTMLElement, number>();
  let ticking = false;

  const update = () => {
    ticking = false;
    if (reduce.matches) return;
    for (const strip of visible) {
      const rect = strip.getBoundingClientRect();
      const stage = strip.firstElementChild;
      const range = rect.height - (stage ? (stageHeight.get(stage) ?? 0) : 0);
      const raw = range > 0 ? -rect.top / range : 0;
      const p = Math.round(Math.min(1, Math.max(0, raw)) * 10000) / 10000;
      if (last.get(strip) === p) continue;
      last.set(strip, p);
      strip.style.setProperty('--strip-p', String(p));
    }
  };

  const request = () => {
    if (ticking || visible.size === 0) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  const onScreen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const strip = entry.target as HTMLElement;
      if (entry.isIntersecting) visible.add(strip);
      else visible.delete(strip);
    }
    request();
  });

  const sizes = new ResizeObserver((entries) => {
    for (const entry of entries) {
      stageHeight.set(entry.target, entry.borderBoxSize[0]?.blockSize ?? 0);
    }
    request();
  });

  for (const strip of strips) {
    strip.dataset.stripJs = '';
    onScreen.observe(strip);
    const stage = strip.firstElementChild;
    if (stage) sizes.observe(stage);
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  reduce.addEventListener('change', request);
}

/** Inércia ao soltar: a velocidade cai a 1/e a cada DECAY ms. */
const DECAY = 325;
/** Folga (px) para contar como dentro do trecho preso. */
const SLACK = 2;

/** Rolagem lateral da faixa presa (item 3 acima). */
function setupSideways(strip: HTMLElement, reduce: MediaQueryList): void {
  const stage = strip.querySelector<HTMLElement>('[data-case-strip-stage]');
  const track = stage?.querySelector<HTMLElement>('.case-strip__track');
  if (!stage || !track) return;

  /** Presa agora? (o CSS prende só sem movimento reduzido). */
  const pinned = () => getComputedStyle(stage).position === 'sticky';

  /** O trecho preso, em px do documento: do topo da faixa a top + range. */
  const zone = () => {
    const rect = strip.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    return { top, range: Math.max(0, rect.height - stage.offsetHeight) };
  };

  const inside = (z: { top: number; range: number }) => {
    const done = window.scrollY - z.top;
    return z.range > 0 && done >= -SLACK && done <= z.range + SLACK;
  };

  const go = (z: { top: number; range: number }, target: number, smooth = false) => {
    const top = Math.min(z.top + z.range, Math.max(z.top, target));
    window.scrollTo({ top, behavior: smooth && !reduce.matches ? 'smooth' : 'instant' });
    return top;
  };

  // Inércia (rAF; para com outro gesto).
  let glide = 0;
  const stopGlide = () => {
    if (glide) window.cancelAnimationFrame(glide);
    glide = 0;
  };
  const startGlide = (z: { top: number; range: number }, velocity: number) => {
    if (reduce.matches || Math.abs(velocity) < 0.1) return;
    let v = velocity; // px de scroll por ms
    let pos = window.scrollY;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      pos += v * dt;
      v *= Math.exp(-dt / DECAY);
      const top = go(z, pos);
      if (Math.abs(v) < 0.02 || top !== pos) {
        glide = 0;
        return;
      }
      glide = window.requestAnimationFrame(frame);
    };
    glide = window.requestAnimationFrame(frame);
  };
  window.addEventListener('wheel', stopGlide, { passive: true });
  window.addEventListener('touchstart', stopGlide, { passive: true });

  // Arrastar (toque, caneta e mouse).
  strip.dataset.stripDrag = '';
  let dragId = -1;
  let startX = 0;
  let startTop = 0;
  let dragZone = { top: 0, range: 0 };
  let samples: { x: number; t: number }[] = [];

  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    stopGlide();
    if (!pinned()) return;
    const z = zone();
    if (!inside(z)) return;
    if (event.pointerType === 'mouse') event.preventDefault(); // sem seleção nem arrasto da imagem
    dragId = event.pointerId;
    dragZone = z;
    startX = event.clientX;
    startTop = window.scrollY;
    samples = [{ x: event.clientX, t: event.timeStamp }];
    try {
      track.setPointerCapture(dragId);
    } catch {
      // ponteiro que já saiu: arrasta sem captura
    }
    strip.dataset.stripDragging = '';
  });

  track.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== dragId) return;
      go(dragZone, startTop + (startX - event.clientX));
      samples.push({ x: event.clientX, t: event.timeStamp });
      if (samples.length > 6) samples.shift();
    },
    { passive: true },
  );

  const release = (event: PointerEvent) => {
    if (event.pointerId !== dragId) return;
    dragId = -1;
    delete strip.dataset.stripDragging;
    if (event.type !== 'pointerup') return;
    // Velocidade dos últimos ~100ms até soltar (px por ms; o dedo para a
    // esquerda desce a página). Parado antes de soltar: sem inércia.
    const end = { x: event.clientX, t: event.timeStamp };
    const from = samples.find((s) => end.t - s.t <= 100);
    if (from && end.t > from.t) startGlide(dragZone, -(end.x - from.x) / (end.t - from.t));
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);

  // Trackpad e shift + roda: o deltaX vira scroll da página.
  strip.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || !pinned()) return;
      const z = zone();
      if (!inside(z)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      go(z, window.scrollY + event.deltaX * unit);
    },
    { passive: true },
  );

  // Setas: uma tela por vez.
  stage.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || !pinned()) return;
    const [first, second] = track.children as HTMLCollectionOf<HTMLElement>;
    if (!first || !second) return;
    event.preventDefault();
    stopGlide();
    const step = second.offsetLeft - first.offsetLeft;
    go(zone(), window.scrollY + (event.key === 'ArrowRight' ? step : -step), true);
  });
}
