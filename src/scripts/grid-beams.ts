/*
 * Os feixes de luz do fundo de grid (GridBackground.astro). As linhas do grid não
 * aparecem: só os pontos onde elas se cruzam. Um feixe sai de um cruzamento,
 * revela a linha até o próximo e, em cada um, segue ou vira. Cada ponto acende
 * quando a cabeça do feixe passa por ele.
 *
 * Um feixe é um caminho sorteado perto do que está na tela. Cada trecho reto é
 * uma caixa do tamanho dele (overflow: clip) com um rastro que atravessa por
 * dentro: só transform e opacity (Web Animations), e tudo sai do DOM no fim.
 * O layout só é lido no sorteio, nunca no scroll. Sem feixes com movimento
 * reduzido (D60), com a aba escondida e nas seções fora da tela.
 */
import { toPx } from './units';

/** Onde um feixe pode correr: um contêiner de horizontais e as linhas dele, em px. */
export interface BeamField {
  container: HTMLElement;
  xs: number[]; // verticais, da esquerda para a direita
  ys: number[]; // horizontais, de cima para baixo
  height: number;
  /** D120: abaixo desta altura, só a primeira e a última vertical continuam. */
  cut: number | null;
}

interface Point {
  x: number;
  y: number;
  node: boolean; // cruzamento (acende) ou ponta solta (some)
}

const REACH = 640; // px: quanto um feixe anda, mais ou menos
const LEAP = 420; // px: a maior distância até a próxima horizontal
const LOOSE = 280; // px: quanto ele anda numa vertical sem cruzamento à frente
const FROM_NODE = 0.9; // chance de sair de um cruzamento, quando há algum na tela
const LIMIT = { wide: 4, narrow: 2 };
const EVERY = { min: 500, max: 1300 }; // ms entre um feixe e outro

const fields = new Map<HTMLElement, BeamField[]>();
const live = new Map<HTMLElement, Set<HTMLElement>>();
const visible = new Set<HTMLElement>();
let started = false;

const pick = <T>(list: readonly T[]): T | undefined =>
  list[Math.floor(Math.random() * list.length)];

/** Sorteia o caminho: do ponto de partida, um cruzamento de cada vez. */
function route(field: BeamField, top: number, bottom: number): Point[] {
  const { xs, ys, height, cut } = field;
  const edge = (column: number) => column === 0 || column === xs.length - 1;
  const open = (column: number, y: number) => edge(column) || cut === null || y < cut;

  const rows = ys.flatMap((y, row) => (y > top && y < bottom ? [row] : []));
  let row = Math.random() < FROM_NODE ? (pick(rows) ?? -1) : -1;
  let y: number;
  let column: number;
  if (row >= 0) {
    y = ys[row]!;
    column = Math.floor(Math.random() * xs.length);
  } else {
    y = top + Math.random() * (bottom - top);
    const columns = xs.flatMap((_, index) => (open(index, y) ? [index] : []));
    column = pick(columns) ?? 0;
  }

  const points: Point[] = [{ x: xs[column]!, y, node: row >= 0 }];
  let gone = 0;
  let from = '';
  while (gone < REACH) {
    const ways: { way: string; weight: number }[] = [];
    if (row >= 0 && column > 0) ways.push({ way: 'left', weight: 1 });
    if (row >= 0 && column < xs.length - 1) ways.push({ way: 'right', weight: 1 });
    if (y > 1) ways.push({ way: 'up', weight: 1 });
    if (y < height - 1 && open(column, y + 2)) ways.push({ way: 'down', weight: 1 });
    const back = { left: 'right', right: 'left', up: 'down', down: 'up' }[from];
    const bag = ways.filter(({ way }) => way !== back).map(({ way }) => way);
    const way = pick(bag);
    if (!way) break;
    from = way;

    if (way === 'left' || way === 'right') {
      const next = column + (way === 'right' ? 1 : -1);
      gone += Math.abs(xs[next]! - xs[column]!);
      column = next;
      points.push({ x: xs[column]!, y, node: true });
      continue;
    }
    const down = way === 'down';
    const next = down
      ? ys.findIndex((line) => line > y + 1)
      : ys.findLastIndex((line) => line < y - 1);
    const line = ys[next];
    if (line !== undefined && Math.abs(line - y) <= LEAP) {
      gone += Math.abs(line - y);
      row = next;
      y = line;
      points.push({ x: xs[column]!, y, node: true });
      continue;
    }
    // Sem cruzamento por perto: anda um pouco e some no caminho.
    const stop = Math.min(height, Math.max(0, y + (down ? LOOSE : -LOOSE)));
    points.push({ x: xs[column]!, y: stop, node: false });
    break;
  }
  return points;
}

function draw(section: HTMLElement, field: BeamField, points: Point[]): void {
  const style = getComputedStyle(section);
  const trail = toPx(style.getPropertyValue('--grid-beam-length')) || 160;
  const speed = (Number.parseFloat(style.getPropertyValue('--grid-beam-speed')) || 200) / 1000;

  const beam = document.createElement('div');
  beam.className = 'grid-beam';
  beam.setAttribute('aria-hidden', 'true');
  const plays: (() => Animation)[] = [];

  const light = (point: Point, at: number) => {
    if (!point.node) return;
    const dot = document.createElement('span');
    dot.className = 'grid-beam__dot';
    dot.style.insetInlineStart = `${point.x}px`;
    dot.style.insetBlockStart = `${point.y}px`;
    beam.append(dot);
    plays.push(() =>
      dot.animate(
        [
          { opacity: 0, transform: 'scale(1)' },
          { opacity: 1, transform: 'scale(var(--grid-beam-dot-scale))', offset: 0.15 },
          { opacity: 0, transform: 'scale(1)' },
        ],
        { duration: 900, delay: at / speed, easing: 'ease-out', fill: 'both' },
      ),
    );
  };

  let gone = 0;
  light(points[0]!, 0);
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]!;
    const b = points[index]!;
    const flat = a.y === b.y;
    const length = Math.abs(flat ? b.x - a.x : b.y - a.y) + 1;
    const ahead = flat ? b.x > a.x : b.y > a.y;
    const segment = document.createElement('span');
    segment.className = `grid-beam__segment grid-beam__segment--${flat ? 'x' : 'y'}`;
    if (!ahead) segment.classList.add('grid-beam__segment--back');
    if (!a.node) segment.classList.add('grid-beam__segment--from');
    if (!b.node) segment.classList.add('grid-beam__segment--to');
    segment.style.insetInlineStart = `${Math.min(a.x, b.x)}px`;
    segment.style.insetBlockStart = `${Math.min(a.y, b.y)}px`;
    segment.style[flat ? 'inlineSize' : 'blockSize'] = `${length}px`;
    const ray = document.createElement('span');
    ray.className = 'grid-beam__ray';
    segment.append(ray);
    beam.append(segment);

    const axis = flat ? 'X' : 'Y';
    const ends = ahead ? [-trail, length] : [length, -trail];
    const at = gone;
    plays.push(() =>
      ray.animate(
        ends.map((value) => ({ transform: `translate${axis}(${value}px)` })),
        { duration: (length + trail) / speed, delay: at / speed, fill: 'both' },
      ),
    );
    gone += length;
    light(b, gone);
  }

  field.container.append(beam);
  let group = live.get(section);
  if (!group) live.set(section, (group = new Set()));
  group.add(beam);
  void Promise.allSettled(plays.map((play) => play().finished)).then(() => {
    group.delete(beam);
    beam.remove();
  });
}

/** Tira os feixes de uma seção: as linhas dela vão mudar de lugar. */
export function clearBeams(section: HTMLElement): void {
  const group = live.get(section);
  if (!group) return;
  live.delete(section);
  for (const beam of group) {
    for (const animation of beam.getAnimations({ subtree: true })) animation.cancel();
    beam.remove();
  }
}

const same = (a: BeamField[], b: BeamField[]): boolean =>
  a.length === b.length &&
  a.every((field, i) => {
    const other = b[i]!;
    return (
      field.container === other.container &&
      field.height === other.height &&
      field.cut === other.cut &&
      field.xs.join() === other.xs.join() &&
      field.ys.join() === other.ys.join()
    );
  });

/** As linhas de uma seção. Os feixes que correm nela só saem se alguma mudou. */
export function setBeamFields(section: HTMLElement, next: BeamField[]): void {
  if (same(fields.get(section) ?? [], next)) return;
  clearBeams(section);
  fields.set(section, next);
}

export function setBeamsVisible(section: HTMLElement, on: boolean): void {
  if (on) visible.add(section);
  else {
    visible.delete(section);
    clearBeams(section);
  }
}

function launch(): void {
  const limit = window.matchMedia('(min-width: 48rem)').matches ? LIMIT.wide : LIMIT.narrow;
  let running = 0;
  for (const group of live.values()) running += group.size;
  if (running >= limit) return;
  // O que está na tela de cada seção visível; a que ocupa mais tem mais chance.
  const spots = [...visible].flatMap((section) =>
    (fields.get(section) ?? []).flatMap((field) => {
      const rect = field.container.getBoundingClientRect();
      const top = Math.max(0, -rect.top);
      const bottom = Math.min(field.height, window.innerHeight - rect.top);
      return bottom - top > 80 && field.xs.length > 1
        ? [{ section, field, top, bottom, weight: bottom - top }]
        : [];
    }),
  );
  let ticket = Math.random() * spots.reduce((sum, spot) => sum + spot.weight, 0);
  const spot = spots.find((candidate) => (ticket -= candidate.weight) <= 0);
  if (!spot) return;
  const points = route(spot.field, spot.top + 8, spot.bottom - 8);
  if (points.length > 1) draw(spot.section, spot.field, points);
}

export function startBeams(): void {
  if (started || !('IntersectionObserver' in window)) return;
  started = true;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  reduce.addEventListener('change', () => {
    if (reduce.matches) for (const section of [...live.keys()]) clearBeams(section);
  });
  const next = () => {
    window.setTimeout(
      () => {
        if (!document.hidden && !reduce.matches) launch();
        next();
      },
      EVERY.min + Math.random() * (EVERY.max - EVERY.min),
    );
  };
  next();
}
