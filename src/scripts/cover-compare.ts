/*
 * Capas da timeline com o slider de comparação (4c-2, D122; compare.ts,
 * src/styles/compare.css, Cases.astro). Sugestão nos detalhes.
 *
 * Na seção presa (timeline.ts avisa a etapa com o evento timeline:state e o
 * progresso de cada quadro com onProgress):
 *   - Troca de case (D39): a capa que entra começa na posição que o scroll
 *     manda (descendo, em 0, a imagem normal inteira; subindo, D123, na
 *     posição final) e o scroll volta a controlar; a que sai fica como está
 *     até sumir. Uma capa ativa por vez.
 *   - Scroll: enquanto o item é o atual, o trecho da etapa dele entre
 *     --compare-scroll-start e --compare-scroll-end (10% e 70%) leva a barra
 *     de 0 até a largura de uma coluna do grid (a primeira: a barra termina
 *     alinhada à borda direita dela). D123: a barra cresce sempre no sentido
 *     da descida; subindo, faz o caminho contrário, da posição final até 0.
 *   - A pessoa arrasta a barra ou usa o teclado: daí em diante o scroll não
 *     mexe mais nela, até a próxima troca de case.
 *   - A trajetória consolidada (D87) não tem capa: todas inativas, e a volta
 *     dela para o último item conta como troca.
 *
 * Na lista (sem a seção presa: tela baixa ou movimento reduzido, D60), o scroll
 * não move a barra: ela fica parada na largura de uma coluna, para o raio-x
 * aparecer, e a pessoa pode arrastar. Sem JavaScript, só a capa normal.
 *
 * O lado raio-x: a imagem manual do item (campo xray em src/data/home.ts),
 * carregada só quando o item fica perto de ser mostrado (D47: timeline.ts
 * libera as imagens do item atual e do próximo), ou, enquanto ela não existe,
 * a planta provisória (xray-analysis.ts), desenhada uma vez num canvas, num
 * momento livre, quando a capa do item carrega; nunca no scroll. O controle só
 * aparece quando esse lado está pronto.
 *
 * Medidas: a largura de uma coluna sai do grid-template-columns do palco
 * (.grid), lido no ResizeObserver; a largura de cada capa, no ResizeObserver
 * dela (compare.ts). Nada é medido no scroll.
 */
import { setupCompare, type CompareHandle } from './compare';
import { STAGE_QUERY } from './timeline';
import { analyze, decoded, drawBlueprint, idle } from './xray-analysis';

interface Cover {
  item: HTMLElement;
  image: HTMLImageElement;
  layer: HTMLImageElement | HTMLCanvasElement;
  compare: CompareHandle;
  prepared: boolean;
}

export interface CoverCompare {
  /** Progresso do scroll dentro da etapa do item (0 a 1), a cada quadro da timeline. */
  progress(index: number, local: number): void;
}

/**
 * Pinta a planta provisória no canvas (.compare__blueprint: cores e números dos
 * tokens, lidos do próprio canvas). Uma vez por imagem; fora do scroll.
 */
export async function paintBlueprint(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
): Promise<void> {
  const analysis = await analyze(image);
  await idle(400);
  const style = getComputedStyle(canvas);
  const number = (name: string, fallback: number) => {
    const value = Number.parseFloat(style.getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };
  const time = drawBlueprint(canvas, analysis, {
    background: style.backgroundColor,
    edge: style.color,
    grid: style.outlineColor,
    brightness: number('--xray-image-brightness', 0.12),
    columns: number('--xray-grid-columns', 12),
  });
  // Custo medido (ms): cada etapa da análise e o desenho, para o qa.
  canvas.dataset.xrayMs = [...analysis.steps, time].join('/');
}

export function setupCoverCompare(section: HTMLElement): CoverCompare | null {
  const stage = section.querySelector<HTMLElement>('[data-timeline-stage]');
  if (!stage || !('ResizeObserver' in window)) return null;

  let column = 0; // largura da primeira coluna do grid (px)
  let start = 0.1;
  let end = 0.7;
  // Seção presa ou lista: o mesmo palpite do CSS até a timeline avisar.
  let staged = window.matchMedia(STAGE_QUERY).matches && section.dataset.timeline !== 'off';
  let current = -1; // item atual na seção presa (count: a trajetória consolidada)
  let local = 0; // último progresso do item atual

  const covers: (Cover | null)[] = [];

  /** Posição da barra pelo scroll, para o item atual. */
  const scrollTarget = () => {
    const t = Math.min(1, Math.max(0, (local - start) / Math.max(0.01, end - start)));
    return t * column;
  };

  /** Prepara o lado raio-x da capa (uma vez), se a imagem dela já foi liberada. */
  const prepare = (cover: Cover | null | undefined, force = false) => {
    if (!cover || cover.prepared) return;
    if (!force && !('near' in cover.item.dataset)) return;
    cover.prepared = true;
    const { layer, image } = cover;
    let ready: Promise<void>;
    if (layer instanceof HTMLImageElement) {
      if (layer.loading === 'lazy') layer.loading = 'eager';
      ready = decoded(layer);
    } else {
      ready = paintBlueprint(layer, image);
    }
    ready.then(() => cover.compare.setReady()).catch(() => undefined);
  };

  // Outro tema (D288): a planta provisória é pintada de novo, com as cores dele.
  document.addEventListener('theme:change', () => {
    for (const cover of covers) {
      if (cover?.prepared && cover.layer instanceof HTMLCanvasElement)
        paintBlueprint(cover.layer, cover.image).catch(() => undefined);
    }
  });

  // Na lista, o raio-x de cada capa é preparado quando ela chega perto da tela.
  const near = new IntersectionObserver(
    (entries) => {
      if (staged) return;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cover = covers.find((c) => c?.item.contains(entry.target));
        prepare(cover, true);
      }
    },
    { rootMargin: '50% 0px' },
  );

  section.querySelectorAll<HTMLElement>('[data-timeline-item]').forEach((item, index) => {
    const root = item.querySelector<HTMLElement>('[data-compare]');
    const image = root?.querySelector<HTMLImageElement>('.timeline__image');
    const layer = root?.querySelector<HTMLImageElement | HTMLCanvasElement>('.compare__layer');
    if (!root || !image || !layer) {
      covers[index] = null;
      return;
    }
    const compare: CompareHandle | null = setupCompare(root, {
      // A largura mudou: a barra volta ao lugar certo sem esperar o scroll.
      onResize: () => {
        if (!compare || compare.interacted) return;
        if (!staged) compare.reset(column);
        else if (index === current) compare.reset(scrollTarget());
      },
    });
    if (!compare) {
      covers[index] = null;
      return;
    }
    covers[index] = { item, image, layer, compare, prepared: false };
    compare.reset(staged ? 0 : column);
    near.observe(root);
  });
  if (!covers.some(Boolean)) return null;

  // A coluna e o trecho da etapa, no resize (o palco é o grid da seção).
  new ResizeObserver(() => {
    const style = getComputedStyle(stage);
    const first = Number.parseFloat(style.gridTemplateColumns.split(' ')[0] ?? '');
    const changed = Number.isFinite(first) && first !== column;
    if (changed) column = first;
    const read = (name: string, fallback: number) => {
      const value = Number.parseFloat(style.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    start = read('--compare-scroll-start', start);
    end = read('--compare-scroll-end', end);
    if (!changed) return;
    covers.forEach((cover, index) => {
      if (!cover || cover.compare.interacted) return;
      if (!staged) cover.compare.reset(column);
      else if (index === current) cover.compare.reset(scrollTarget());
    });
  }).observe(stage);

  const toList = () => {
    staged = false;
    current = -1;
    for (const cover of covers) {
      if (!cover) continue;
      cover.compare.setActive(false);
      if (!cover.compare.interacted) cover.compare.reset(column);
    }
  };

  const show = (index: number, summary: boolean) => {
    if (!staged) {
      // A lista virou seção presa: todas voltam ao início.
      staged = true;
      current = -1;
      for (const cover of covers) cover?.compare.reset(0);
    }
    const next = summary ? covers.length : index;
    // A capa do item e a da próxima: a planta é desenhada antes de precisar.
    prepare(covers[index]);
    prepare(covers[index + 1]);
    if (next === current) return;
    // Entrou descendo: começo da etapa; subindo: fim dela (D123).
    local = current < 0 || next > current ? 0 : 1;
    current = next;
    covers.forEach((cover, i) => cover?.compare.setActive(i === current));
    // D122/D123: a capa que entra começa onde o scroll manda (0 descendo, a
    // posição final subindo), e o scroll volta a controlar.
    covers[current]?.compare.reset(scrollTarget());
  };

  section.addEventListener('timeline:state', (event) => {
    const detail = (event as CustomEvent<{ index: number; summary: boolean }>).detail;
    if (detail.index < 0) toList();
    else show(detail.index, detail.summary);
  });

  return {
    progress(index: number, value: number) {
      if (!staged || index !== current) return;
      local = value;
      const cover = covers[index];
      if (!cover) return;
      // A timeline libera as imagens fora de um aviso de etapa (ao entrar na tela).
      if (!cover.prepared) {
        prepare(cover);
        prepare(covers[index + 1]);
      }
      if (!cover.compare.interacted) cover.compare.follow(scrollTarget());
    },
  };
}
