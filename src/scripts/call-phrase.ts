/*
 * A frase da chamada (D279): as formas dos trechos marcados se criam uma vez por
 * visita, quando a frase inteira aparece. O movimento está no CSS
 * (CallPhrase.astro); este script:
 *   1. Mede de quanto cada palavra tem de recuar para a linha começar junta,
 *      sem o espaço dos ícones (--push-*), e põe data-motion="ready".
 *   2. Troca para "play" quando a frase está descoberta. Na home ela fica atrás
 *      do hero (cortina, D137), e o IntersectionObserver já desconta o que a
 *      seção corta.
 *   3. No fim, tira tudo: sobra o texto comum, sem animação viva.
 * Se o texto mudar de tamanho antes, mede de novo; durante, termina na hora.
 * Com movimento reduzido (D60), a frase fica pronta.
 */

const GAPS = ['select', 'label', 'target'] as const;

/** Quanto da frase precisa estar à vista, ou quanto da janela ela já ocupa. */
const SHOWN = 0.9;
const FILLED = 0.6;
/** De 5 em 5%: com zoom alto, a frase passa da janela e só uma parte cabe por vez. */
const STEPS = Array.from({ length: 21 }, (_, step) => step / 20);

export function setupCallPhrase(phrase: HTMLElement): void {
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;

  const units = [...phrase.querySelectorAll<HTMLElement>('[data-unit]')];
  let width = 0;
  let height = 0;

  const clear = () => {
    delete phrase.dataset.motion;
    for (const unit of units) {
      delete unit.dataset.push;
      for (const gap of GAPS) unit.style.removeProperty(`--push-${gap}`);
    }
  };

  const prepare = () => {
    clear();
    // Primeiro só leitura, depois só escrita.
    const boxes = units.map((unit) => unit.getBoundingClientRect());
    const moves: { unit: HTMLElement; gap: string; by: number }[] = [];
    units.forEach((unit, index) => {
      const gap = unit.dataset.gap;
      const space = unit.querySelector<HTMLElement>('[data-gap-size]');
      if (!gap || !space) return;
      const style = getComputedStyle(space);
      let by =
        space.getBoundingClientRect().width +
        Number.parseFloat(style.marginInlineStart) +
        Number.parseFloat(style.marginInlineEnd);
      // O ponto final encosta na palavra enquanto a etiqueta não existe.
      if (gap === 'label') by += Number.parseFloat(getComputedStyle(unit).marginInlineEnd);
      const own = boxes[index]!;
      for (let next = index + 1; next < units.length; next++) {
        const box = boxes[next]!;
        if ((box.top + box.bottom) / 2 > own.bottom) break; // outra linha
        moves.push({ unit: units[next]!, gap, by });
      }
    });
    for (const { unit, gap, by } of moves) {
      unit.dataset.push = '';
      unit.style.setProperty(`--push-${gap}`, `${-by}px`);
    }
    phrase.dataset.motion = 'ready';
  };

  const finish = () => {
    shown.disconnect();
    resized.disconnect();
    reduce.removeEventListener('change', finish);
    clear();
  };

  const play = () => {
    shown.disconnect();
    phrase.dataset.motion = 'play';
    const running = phrase.getAnimations({ subtree: true }).map((animation) => animation.finished);
    void Promise.allSettled(running).then(finish);
  };

  const shown = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      const window = entry.rootBounds?.height ?? 0;
      const filled = window > 0 && entry.intersectionRect.height >= window * FILLED;
      if (entry.intersectionRatio >= SHOWN || filled) play();
    },
    { threshold: STEPS },
  );

  const resized = new ResizeObserver(([entry]) => {
    const box = entry!.contentRect;
    if (box.width === width && Math.abs(box.height - height) < 1) return;
    width = box.width;
    height = box.height;
    if (phrase.dataset.motion === 'play') finish();
    else prepare();
  });

  reduce.addEventListener('change', finish);
  resized.observe(phrase);
  shown.observe(phrase);
}
