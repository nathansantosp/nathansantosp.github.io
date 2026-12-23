/*
 * Slider de versões (VersionSlider.astro; pedido do Nathan): duas barras do compare.ts
 * na mesma imagem e a lente do lens.ts por cima.
 *
 * As barras abrem com o scroll, de 0 até um terço (a) e dois terços (b), enquanto a
 * imagem sobe do pé ao meio da tela. A barra que a
 * pessoa pega fica com ela e, ao encostar na outra, a empurra.
 * A posição de cada uma também recorta as versões dentro da lente, só com transform.
 */
import { setupCompare, type CompareHandle } from './compare';
import { setupLens } from './lens';
import { decoded } from './xray-analysis';

/** Quanto a abertura leva quando as imagens ficam prontas com o slider já na tela (ms). */
const OPENING = 700;

export function setupVersionSlider(root: HTMLElement): void {
  const layer = (name: string) => root.querySelector<HTMLElement>(`[data-version-layer="${name}"]`);
  const layerA = layer('a');
  const layerB = layer('b');
  const lens = root.querySelector<HTMLElement>('[data-lens]');
  if (!layerA || !layerB) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const at = { a: 0, b: 0 };
  let a: CompareHandle | null = null;
  let b: CompareHandle | null = null;
  let frame = 0;
  /** Quando as imagens ficaram prontas; antes disso, só a última versão. */
  let readyAt = 0;

  /** De 0 (o topo da imagem no pé da tela) a 1 (o meio dela no meio da tela). */
  const open = () => {
    frame = 0;
    const width = a?.width ?? 0;
    if (!a || !b || !width || !readyAt) return;
    const t = reduce.matches ? 1 : Math.min(1, (performance.now() - readyAt) / OPENING);
    if (t < 1) request();
    const box = root.getBoundingClientRect();
    const range = (window.innerHeight + box.height) / 2;
    const seen = (window.innerHeight - box.top) / range;
    const k = reduce.matches ? 1 : Math.min(1, Math.max(0, seen)) * (1 - (1 - t) ** 3);
    a.follow(Math.min((k * width) / 3, b.interacted ? at.b : width));
    b.follow(Math.max((k * width * 2) / 3, a.interacted ? at.a : 0));
  };
  function request() {
    if (!frame) frame = window.requestAnimationFrame(open);
  }

  /** A posição nova: recorta a versão na lente como o compare.ts, só com transform. */
  const moved = (name: 'a' | 'b') => {
    const clip = root.querySelector<HTMLElement>(`[data-version-view="${name}"]`);
    const inner = clip?.firstElementChild as HTMLElement | null;
    return (px: number, width: number) => {
      at[name] = px;
      if (!clip || !inner) return;
      clip.style.transform = `translate3d(${px - width}px, 0, 0)`;
      inner.style.transform = `translate3d(${width - px}px, 0, 0)`;
    };
  };

  // A barra na mão da pessoa empurra a outra; o request() refaz o limite da que ainda
  // desliza com o scroll, para as duas não se cruzarem.
  a = setupCompare(layerA, {
    onMove: moved('a'),
    onDrag: (px) => {
      if (px > at.b) b?.place(px);
      request();
    },
    onResize: request,
  });
  b = setupCompare(layerB, {
    onMove: moved('b'),
    onDrag: (px) => {
      if (px < at.a) a?.place(px);
      request();
    },
    onResize: request,
  });
  if (!a || !b) return;

  const images = [...root.querySelectorAll('img')];
  const load = () => {
    images.forEach((image) => (image.loading = 'eager'));
    void Promise.allSettled(images.map((image) => decoded(image))).then(() => {
      a?.setReady();
      b?.setReady();
      if (lens && !reduce.matches) setupLens(root, lens);
      readyAt = performance.now();
      request();
    });
  };

  let loaded = false;
  new IntersectionObserver(
    ([entry]) => {
      const near = Boolean(entry?.isIntersecting);
      a?.setActive(near);
      b?.setActive(near);
      if (!near) {
        window.removeEventListener('scroll', request);
        return;
      }
      if (!loaded) load();
      loaded = true;
      window.addEventListener('scroll', request, { passive: true });
      request();
    },
    { rootMargin: '50% 0px' },
  ).observe(root);
}
