/*
 * Rótulo que acompanha o ponteiro (CursorLabel.astro). Aparece sobre qualquer
 * elemento com data-cursor (a capa de um case, hoje; a timeline na 4b) e mostra
 * o data-cursor-label dele, ou o texto padrão do componente.
 *
 * Só com mouse ou caneta, em (hover: hover) and (pointer: fine). Em toque,
 * nada aparece. O rótulo é decorativo (aria-hidden): o link já tem nome.
 *
 * O rótulo fica centrado no ponteiro e a seta do sistema some sobre o alvo (CSS).
 * A posição é sempre em pixel inteiro, sem will-change e sem scale: texto numa
 * camada com translate fracionado ou em escala é reamostrado e fica borrado.
 *
 * Desempenho: listeners passivos, no máximo um requestAnimationFrame por quadro
 * e só transform e opacity escritos (o transform pelo script; a opacidade pelo
 * CSS, via data-state). Nada é medido. O acompanhamento suave é a transição do
 * transform no CSS (--duration-short); no movimento reduzido (D60), o base.css
 * corta essa transição e o rótulo vai direto para o ponteiro, só com o fade.
 */

export function setupCursorLabel(root: HTMLElement): void {
  const text = root.querySelector<HTMLElement>('[data-cursor-label-text]');
  if (!text) return;

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const fallbackLabel = text.textContent ?? '';

  // Metade do pill, em pixel inteiro (ResizeObserver, nada medido no scroll).
  let halfW = 0;
  let halfH = 0;
  new ResizeObserver(() => {
    halfW = Math.round(text.offsetWidth / 2);
    halfH = Math.round(text.offsetHeight / 2);
    if (target) request();
  }).observe(text);

  let x = 0;
  let y = 0;
  let target: Element | null = null;
  let shown = false;
  let entering = false;
  let ticking = false;

  const render = () => {
    ticking = false;
    const show = target !== null;
    if (show && entering) {
      // Entrou agora: vai direto para o ponteiro, sem deslizar de onde saiu.
      entering = false;
      root.dataset.snap = '';
      window.requestAnimationFrame(() => delete root.dataset.snap);
    }
    if (show)
      root.style.transform = `translate(${Math.round(x) - halfW}px, ${Math.round(y) - halfH}px)`;
    if (show === shown) return;
    shown = show;
    if (show) root.dataset.state = 'on';
    else delete root.dataset.state;
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(render);
  };

  const setTarget = (next: Element | null) => {
    if (next === target) return;
    if (next && !target) entering = true;
    target = next;
    if (next) {
      const label = next.getAttribute('data-cursor-label') || fallbackLabel;
      // A variante vem do valor do data-cursor ("case" ou "soon", D79).
      root.dataset.variant = next.getAttribute('data-cursor') ?? 'case';
      if (text.textContent !== label) text.textContent = label;
    }
    request();
  };

  document.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType === 'touch' || !fine.matches) return setTarget(null);
      x = event.clientX;
      y = event.clientY;
      const element = event.target instanceof Element ? event.target : null;
      setTarget(element?.closest('[data-cursor]') ?? null);
    },
    { passive: true },
  );

  // Saiu da janela.
  document.addEventListener(
    'pointerout',
    (event) => {
      if (event.relatedTarget === null) setTarget(null);
    },
    { passive: true },
  );

  document.addEventListener(
    'pointermove',
    (event) => {
      if (!target || event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      request();
    },
    { passive: true },
  );

  window.addEventListener('blur', () => setTarget(null));
  fine.addEventListener('change', () => {
    if (!fine.matches) setTarget(null);
  });
}
