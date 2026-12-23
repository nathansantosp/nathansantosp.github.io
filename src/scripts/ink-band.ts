/*
 * A mancha de tinta na faixa do processo (ProcessBand.astro, D305): a mesma do hero
 * (hero-ink.ts, D284), que segue o mouse em cima da faixa (D307: só com o mouse).
 *
 *   - Sem o mouse em cima, a faixa fica sem tinta. No toque, não há mancha (o toque
 *     abre o link).
 *   - A planta mostra as colunas do grid, o texto e a seta, com a caixa e a
 *     especificação de cada um (data-spec), numa cópia decorativa e invisível. O texto
 *     com data-spec-plain aparece sem caixa nem etiqueta.
 *
 * Desempenho: o WebGL só é criado quando a faixa chega perto da tela, num aparelho com
 * mouse, e só anima com o mouse nela. Movimento reduzido (D60): nada disso.
 */
import { createHeroInk, type HeroInk } from './hero-ink';
import { colorLabel, specOf } from './spec-text';
import { idle } from './xray-analysis';

/** Quantas vezes criar de novo se o navegador derrubar o WebGL. */
const RETRIES = 2;

export function setupInkBand(section: HTMLElement): void {
  const source = section.querySelector<HTMLElement>(':scope > .grid');
  const grid = section.querySelector<HTMLElement>('[data-ink-grid]');
  if (!source || !('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const wide = window.matchMedia('(min-width: 48rem)');
  const originals = [...source.querySelectorAll<HTMLElement>('[data-spec]')];
  let labels: { original: HTMLElement; label: HTMLElement }[] = [];
  let layer: HTMLElement | null = null;
  let ink: HeroInk | null = null;
  let making = false;
  let losses = 0;
  let near = false;
  let inside = false; // o mouse está na faixa e a mancha atual o segue

  /** A cópia com as caixas e as etiquetas: de onde a tinta lê a planta. */
  const buildLayer = () => {
    const copy = source.cloneNode(true) as HTMLElement;
    // Sem link na cópia: nada para focar nem para clicar.
    for (const link of copy.querySelectorAll('a')) {
      const block = document.createElement('div');
      block.className = link.className;
      for (const { name, value } of link.attributes)
        if (name.startsWith('data-astro')) block.setAttribute(name, value);
      block.append(...link.childNodes);
      link.replaceWith(block);
    }
    copy.classList.add('hero-inspect');
    labels = originals.flatMap((original) => {
      const key = original.dataset.spec ?? '';
      const holder = copy.querySelector<HTMLElement>(`[data-spec="${key}"]`);
      if (!holder) return [];
      const box = document.createElement('div');
      box.className = 'hero-inspect__box';
      box.dataset.specKey = key;
      box.dataset.specPart = 'spec';
      box.append(...holder.childNodes);
      holder.append(box);
      if (original.hasAttribute('data-spec-plain')) return [];
      const label = document.createElement('span');
      label.className = 'spec-label hero-inspect__label';
      box.append(label);
      return [{ original, label }];
    });
    const next = document.createElement('div');
    next.className = 'hero-spec-layer';
    next.setAttribute('aria-hidden', 'true');
    next.append(copy);
    source.after(next);
    return next;
  };

  const writeLabels = () => {
    for (const { original, label } of labels) {
      const icon = original.querySelector('svg');
      if (icon) {
        const size = Math.round(icon.getBoundingClientRect().width);
        const color = colorLabel(getComputedStyle(icon).color);
        label.textContent = wide.matches ? `icon · ${size}/${size} · ${color}` : `icon · ${size}`;
      } else {
        const spec = specOf(original);
        label.textContent = wide.matches ? spec.full : spec.short;
      }
    }
  };

  const ensure = () => {
    if (ink || making || !near || !fine.matches || reduce.matches || losses > RETRIES) return;
    making = true;
    void Promise.all([document.fonts.ready, idle()]).then(async () => {
      layer ??= buildLayer();
      writeLabels();
      const made = await createHeroInk(
        section,
        grid,
        { text: source, spec: layer },
        (forGood) => {
          ink = null;
          inside = false; // a próxima mancha começa a seguir no próximo movimento
          losses = forGood ? Number.POSITIVE_INFINITY : losses + 1;
          ensure();
        },
        { low: true },
      );
      making = false;
      if (made === 'lost') {
        losses += 1;
        ensure();
        return;
      }
      ink = made;
      // Sem WebGL2 neste navegador: não tenta de novo.
      if (!made) losses = Number.POSITIVE_INFINITY;
    });
  };

  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      ensure();
    },
    { rootMargin: '100% 0px' },
  ).observe(section);

  section.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || !ink || reduce.matches) return;
      const box = section.getBoundingClientRect();
      ink.moveTo(event.clientX - box.left, event.clientY - box.top);
      if (!inside) ink.show();
      inside = true;
    },
    { passive: true },
  );
  section.addEventListener(
    'pointerleave',
    () => {
      inside = false;
      ink?.hide();
    },
    { passive: true },
  );

  const refresh = () => {
    if (layer) writeLabels();
    ink?.refresh();
  };
  new ResizeObserver(refresh).observe(section);
  // A troca de tema muda a cor escrita nas etiquetas.
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      inside = false;
      ink?.hide();
    } else refresh(); // a planta feita com a cópia escondida sai sem o texto
    ensure();
  });
  fine.addEventListener('change', ensure);
}
