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

  if (window.CSS && CSS.supports(VIEW_TIMELINE)) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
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
