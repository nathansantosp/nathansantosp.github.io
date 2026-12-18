/*
 * Refração da lente de vidro (Lens.astro; D106 a D108).
 *
 * O vidro desvia, na faixa da borda (--lens-glass-bevel), o que está por baixo
 * dele dentro da janela: backdrop-filter com o filtro SVG do Lens.astro
 * (feImage + feDisplacementMap). O mapa de desvio é desenhado aqui, num canvas
 * do tamanho da lente, a partir do retângulo arredondado do vidro: no centro,
 * neutro; na faixa da borda, o desvio aponta para dentro e cresce até a borda
 * num perfil de lente (um quarto de círculo), até --lens-glass-refraction px.
 *
 * Só no Chromium (o único que aplica url() no backdrop-filter hoje; detectado
 * por navigator.userAgentData) e com mouse ou caneta: no toque, a lente passeia
 * sozinha o tempo todo e o filtro a cada quadro pesaria no celular. Fora disso,
 * o atributo data-lens-refract não entra e o vidro fica só com o desfoque.
 *
 * Custo: o mapa só é refeito quando o tamanho, o raio ou os tokens mudam (no
 * resize, pelo ResizeObserver do lens.ts); nada roda por quadro aqui.
 */
import { toPx } from './units';

/** Mapa de desvio (R = x, G = y, 128 = neutro) de um retângulo arredondado. */
function drawMap(width: number, height: number, radius: number, bevel: number): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(width, height);
  const data = image.data;
  const r = Math.min(radius, width / 2, height / 2);
  const halfX = width / 2 - r;
  const halfY = height / 2 - r;

  for (let y = 0; y < height; y++) {
    const py = y + 0.5 - height / 2;
    const qy = Math.abs(py) - halfY;
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2;
      const qx = Math.abs(px) - halfX;
      // Distância até a borda (por dentro) e a normal para fora.
      let distance: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy);
        distance = r - length;
        nx = (qx / length) * Math.sign(px);
        ny = (qy / length) * Math.sign(py);
      } else if (qx > qy) {
        distance = r - qx;
        nx = Math.sign(px);
      } else {
        distance = r - qy;
        ny = Math.sign(py);
      }
      const t = Math.min(1, Math.max(0, 1 - distance / bevel));
      const strength = 1 - Math.sqrt(1 - t * t);
      const i = (y * width + x) * 4;
      // Amostra para dentro: o desvio é o contrário da normal.
      data[i] = 128 - Math.round(nx * strength * 127);
      data[i + 1] = 128 - Math.round(ny * strength * 127);
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export interface LensRefraction {
  /** Refaz o mapa, se o tamanho, o raio ou os tokens mudaram (chamar no resize). */
  update(): void;
  /** Para de ouvir a troca de ponteiro e tira a refração. */
  destroy(): void;
}

/**
 * Prepara a refração da lente de vidro (o lens.ts chama). Devolve null onde não
 * há refração (fora do Chromium ou sem as peças no HTML).
 */
export function setupLensRefraction(lens: HTMLElement): LensRefraction | null {
  const map = lens.querySelector<SVGFEImageElement>('[data-lens-refract-map]');
  const scale = lens.querySelector<SVGFEDisplacementMapElement>('[data-lens-refract-scale]');
  const move = lens.querySelector<HTMLElement>('[data-lens-move]');
  const glass = lens.querySelector<HTMLElement>('[data-lens-glass]');
  if (!map || !scale || !move || !glass || !('userAgentData' in navigator)) return null;

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let drawn = '';

  const update = () => {
    if (!fine.matches) {
      delete lens.dataset.lensRefract;
      return;
    }
    const width = move.offsetWidth;
    const height = move.offsetHeight;
    if (!width || !height) return;
    const style = getComputedStyle(lens);
    const radius = Number.parseFloat(getComputedStyle(glass).borderTopLeftRadius) || 0;
    const bevel = Math.max(1, toPx(style.getPropertyValue('--lens-glass-bevel')));
    const offset = Number.parseFloat(style.getPropertyValue('--lens-glass-refraction')) || 0;

    const key = `${width}×${height}·${radius}·${bevel}·${offset}`;
    if (key !== drawn) {
      const url = drawMap(width, height, radius, bevel);
      if (!url) return;
      drawn = key;
      map.setAttribute('href', url);
      map.setAttribute('width', String(width));
      map.setAttribute('height', String(height));
      // O desvio vai de −scale/2 a +scale/2: o máximo na borda é o token.
      scale.setAttribute('scale', String(offset * 2));
    }
    lens.dataset.lensRefract = '';
  };

  fine.addEventListener('change', update);
  return {
    update,
    destroy() {
      fine.removeEventListener('change', update);
      delete lens.dataset.lensRefract;
    },
  };
}
