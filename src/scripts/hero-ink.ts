/*
 * Mancha de tinta no hero e na 404 (D284, no lugar da lupa do D136). Quem a cria
 * e conduz é o hero-spec.ts, com o mouse ou com o dedo (D141).
 *
 * O ponteiro deixa tinta azul por onde passa. Ela escorre, faz redemoinhos e
 * seca das bordas para dentro. Por dentro da tinta aparece a planta do hero: o
 * nome em contorno, a chamada e o local, as linhas e os pontos do grid, e a
 * caixa e a etiqueta de cada elemento, com a especificação lida do código.
 *
 *   1. A planta é um canvas 2D desenhado a partir do texto e das medidas reais,
 *      só no resize ou quando o grid é redesenhado. Cada canal de cor guarda uma
 *      camada: vermelho, o grid; verde e azul, os elementos (alternados, porque
 *      cada um anda para um lado na saída pelo scroll).
 *   2. A tinta é uma simulação de fluido em WebGL2 (velocidade, pressão e
 *      redemoinho numa grade baixa; a tinta, numa mais fina). A borda sai de um
 *      corte no valor da tinta, então é nítida em qualquer tamanho.
 *   3. O último passo pinta: azul onde há tinta, um azul mais fundo na borda e a
 *      planta em --paper por cima.
 *
 * Desempenho: roda só enquanto há tinta na tela; seca, para de vez. Com o
 * ponteiro parado por --hero-ink-rest, ele também para de pintar, a tinta seca e o texto
 * volta; no próximo movimento, pinta de novo. Nada de layout por quadro. Quadros
 * lentos descem a qualidade (LEVELS). Sem
 * WebGL2 ou sem textura de meia precisão, não há mancha: ficam o spec e o
 * halftone. Movimento reduzido (D60): o hero-spec.ts não a cria, e o CSS a esconde.
 */
import { toMs, toPx } from './units';
import { idle, parseColor } from './xray-analysis';

export interface HeroInk {
  /** Ponto do ponteiro (mouse ou dedo), em px da seção (sem transform). */
  moveTo(x: number, y: number): void;
  show(): void;
  hide(): void;
  /** Clique ou toque: a gota cresce --hero-ink-press e respinga; release() a devolve. */
  press(): void;
  release(): void;
  /** Uma gota corre sozinha uma vez, para mostrar que dá para pintar. */
  hint(): void;
  /** Mede de novo e refaz a planta (chame depois do resize). */
  refresh(): void;
}

export interface InkOptions {
  /** Seção baixa (a faixa do processo): grades menores, na proporção da altura. */
  low?: boolean;
}

export interface InkSources {
  /** O grid da seção com o texto original. */
  text: HTMLElement;
  /** A camada spec (hero-spec.ts): as caixas e as etiquetas. */
  spec: HTMLElement;
}

/** Linhas do grid em px da seção: verticais (x) e horizontais (y), cada uma com
 * a borda de cima ou da esquerda da faixa de --line-width. */
interface GridLines {
  xs: number[];
  ys: number[];
  /** As horizontais vão de left a right. */
  left: number;
  right: number;
}

/**
 * Qualidade, da melhor para a mais leve: o lado menor das grades da simulação, em
 * células, os passos da pressão e a densidade máxima da tela. Desce um nível
 * quando os quadros passam de SLOW; sem placa de vídeo, já começa no último.
 */
const LEVELS = [
  { flow: 128, ink: 512, pressure: 16, density: 2 },
  { flow: 96, ink: 320, pressure: 10, density: 1 },
  { flow: 64, ink: 192, pressure: 6, density: 1 },
] as const;
/** ms por quadro, na mediana de SAMPLE quadros. Acima de 33: a economia de bateria
 * limita a tela a 30 quadros por segundo, e isso não é lentidão. */
const SLOW = 40;
const TOO_SLOW = 120; // ms: nem no nível mais leve dá, e a mancha sai
const SAMPLE = 24;
/** Quanto esperar o navegador avisar que compilou, em ms (alguns nunca avisam). */
const COMPILE_WAIT = 2000;
/** Força do redemoinho e quanto do movimento do ponteiro empurra a tinta. */
const SWIRL = 4;
const PUSH = 0.42;
/** Quanto a borda da tinta se alisa, por segundo. */
const TENSION = 40;
const MAX_SPEED = 2400; // px/s
/** O clique: o tempo mínimo da gota crescida, em s, e o respingo (jatos e força). */
const PRESS_TIME = 0.28;
const JETS = 7;
const SPLASH = 1500; // px/s
/** Elementos com posição própria na planta (o hero tem 4). */
const MAX_PARTS = 6;
/** Lado menor (px) em que uma seção baixa (InkOptions.low) usa as grades inteiras: abaixo
 * dele, usa menos células, do mesmo tamanho das do hero. */
const FULL_SIDE = 900;
/** Traço das letras do nome na planta, em px. */
const OUTLINE = 2;

const VERTEX = `#version 300 es
in vec2 a;
out vec2 uv;
void main() {
  uv = a * 0.5 + 0.5;
  gl_Position = vec4(a, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform vec2 cell;
uniform vec2 size;
uniform float dt;
`;

/** Distância do ponto ao trecho que o ponteiro andou neste quadro, em px. */
const SEGMENT = `
uniform vec2 from;
uniform vec2 to;
uniform float radius;
float reach() {
  vec2 p = uv * size - from;
  vec2 s = to - from;
  float t = clamp(dot(p, s) / max(dot(s, s), 0.0001), 0.0, 1.0);
  return length(p - s * t) / radius;
}
`;

const SHADERS = {
  move: `${HEAD}
uniform sampler2D flow;
uniform sampler2D source;
uniform float keep;
void main() {
  o = texture(source, uv - dt * texture(flow, uv).xy / size) * keep;
}`,
  // A tinta anda com o fluido, alisa a borda (tension, a tensão de superfície), encolhe a partir da borda (shrink, px/s) e desbota.
  ink: `${HEAD}
uniform sampler2D flow;
uniform sampler2D source;
uniform float keep;
uniform float shrink;
uniform float tension;
void main() {
  vec2 at = uv - dt * texture(flow, uv).xy / size;
  float c = texture(source, at).r;
  float l = texture(source, at - vec2(cell.x, 0.0)).r;
  float r = texture(source, at + vec2(cell.x, 0.0)).r;
  float b = texture(source, at - vec2(0.0, cell.y)).r;
  float t = texture(source, at + vec2(0.0, cell.y)).r;
  float d = texture(source, at + cell * vec2(1.0, 1.0)).r
          + texture(source, at + cell * vec2(-1.0, 1.0)).r
          + texture(source, at + cell * vec2(1.0, -1.0)).r
          + texture(source, at - cell).r;
  float even = (l + r + b + t) * 0.2 + d * 0.05;
  vec2 g = max(vec2(c) - vec2(min(l, r), min(b, t)), 0.0) / (cell * size);
  o = vec4(max(mix(c, even, tension) - dt * shrink * length(g), 0.0) * keep, 0.0, 0.0, 1.0);
}`,
  push: `${HEAD}${SEGMENT}
uniform sampler2D source;
uniform vec2 force;
void main() {
  float d = reach();
  o = vec4(mix(texture(source, uv).xy, force, exp(-d * d * 2.0) * 0.6), 0.0, 1.0);
}`,
  drop: `${HEAD}${SEGMENT}
void main() {
  o = vec4(1.0 - smoothstep(0.7, 1.18, reach()), 0.0, 0.0, 1.0);
}`,
  curl: `${HEAD}
uniform sampler2D flow;
void main() {
  float l = texture(flow, uv - vec2(cell.x, 0.0)).y;
  float r = texture(flow, uv + vec2(cell.x, 0.0)).y;
  float b = texture(flow, uv - vec2(0.0, cell.y)).x;
  float t = texture(flow, uv + vec2(0.0, cell.y)).x;
  o = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}`,
  // O redemoinho e uma ondulação lenta, para a tinta parada nunca congelar.
  swirl: `${HEAD}
uniform sampler2D flow;
uniform sampler2D curl;
uniform float strength;
uniform float time;
void main() {
  float l = texture(curl, uv - vec2(cell.x, 0.0)).r;
  float r = texture(curl, uv + vec2(cell.x, 0.0)).r;
  float b = texture(curl, uv - vec2(0.0, cell.y)).r;
  float t = texture(curl, uv + vec2(0.0, cell.y)).r;
  float c = texture(curl, uv).r;
  vec2 f = 0.5 * vec2(abs(t) - abs(b), abs(l) - abs(r));
  f *= strength * c / (length(f) + 0.0001);
  vec2 p = uv * size / 90.0;
  f += 70.0 * vec2(sin(p.y * 1.3 + time * 0.9) + sin(p.y * 0.6 - time * 1.3),
                   sin(p.x * 1.1 - time * 1.1) + sin(p.x * 0.7 + time * 0.8));
  o = vec4(clamp(texture(flow, uv).xy + f * dt, -2400.0, 2400.0), 0.0, 1.0);
}`,
  divergence: `${HEAD}
uniform sampler2D flow;
void main() {
  float l = texture(flow, uv - vec2(cell.x, 0.0)).x;
  float r = texture(flow, uv + vec2(cell.x, 0.0)).x;
  float b = texture(flow, uv - vec2(0.0, cell.y)).y;
  float t = texture(flow, uv + vec2(0.0, cell.y)).y;
  o = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`,
  pressure: `${HEAD}
uniform sampler2D source;
uniform sampler2D divergence;
void main() {
  float l = texture(source, uv - vec2(cell.x, 0.0)).r;
  float r = texture(source, uv + vec2(cell.x, 0.0)).r;
  float b = texture(source, uv - vec2(0.0, cell.y)).r;
  float t = texture(source, uv + vec2(0.0, cell.y)).r;
  o = vec4((l + r + b + t - texture(divergence, uv).r) * 0.25, 0.0, 0.0, 1.0);
}`,
  settle: `${HEAD}
uniform sampler2D flow;
uniform sampler2D source;
void main() {
  float l = texture(source, uv - vec2(cell.x, 0.0)).r;
  float r = texture(source, uv + vec2(cell.x, 0.0)).r;
  float b = texture(source, uv - vec2(0.0, cell.y)).r;
  float t = texture(source, uv + vec2(0.0, cell.y)).r;
  o = vec4(texture(flow, uv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0);
}`,
  paint: `${HEAD}
uniform sampler2D source;
uniform sampler2D plan;
uniform vec3 inkColor;
uniform vec3 edgeColor;
uniform vec3 lineColor;
uniform vec4 parts[${MAX_PARTS}];
uniform vec3 shifts[${MAX_PARTS}];
uniform int count;
void main() {
  float d = texture(source, uv).r;
  float w = max(fwidth(d), 0.0001);
  float body = smoothstep(0.4 - w, 0.4 + w, d);
  if (body <= 0.0) {
    o = vec4(0.0);
    return;
  }
  vec2 p = vec2(uv.x, 1.0 - uv.y) * size;
  float mark = texture(plan, p / size).r;
  for (int i = 0; i < ${MAX_PARTS}; i++) {
    if (i >= count) break;
    vec2 q = p - shifts[i].xy;
    vec4 box = parts[i];
    if (q.x < box.x || q.y < box.y || q.x > box.z || q.y > box.w) continue;
    // Em textureLod: dentro de um desvio, a derivada automática não vale.
    vec4 s = textureLod(plan, q / size, 0.0);
    mark = max(mark, (i % 2 == 0 ? s.g : s.b) * shifts[i].z);
  }
  float edge = 1.0 - smoothstep(0.58 - w, 0.58 + w, d);
  vec3 color = mix(mix(inkColor, lineColor, mark), edgeColor, edge);
  o = vec4(color * body, body);
}`,
} as const;

type Pass = keyof typeof SHADERS;

interface Target {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
}

/** Um par de texturas: lê de uma e escreve na outra. */
interface Pair {
  read: Target;
  write: Target;
}

interface Part {
  element: HTMLElement;
  box: [number, number, number, number];
}

/** A saída pelo scroll do elemento: quanto ele andou e a opacidade. */
export const exitOf = (element: HTMLElement): [number, number, number] => {
  const exit = element.closest('[data-hero-exit]');
  if (!exit) return [0, 0, 1];
  const current = getComputedStyle(exit);
  const matrix = new DOMMatrixReadOnly(current.transform);
  return [matrix.m41, matrix.m42, Number.parseFloat(current.opacity)];
};

/** As linhas do grid de fundo da seção, lidas do DOM. */
export function readGrid(section: HTMLElement, grid: HTMLElement, width: number): GridLines {
  const host = section.getBoundingClientRect();
  const box = grid.getBoundingClientRect();
  const left = box.left - host.left;
  const right = box.right - host.left;
  // As bordas da caixa (por dentro) e as das colunas (por fora), como no CSS.
  const xs = [left, right - width];
  for (const column of grid.querySelectorAll('.grid-bg__col')) {
    const rect = column.getBoundingClientRect();
    if (rect.width === 0) continue; // coluna que sai nesta largura
    xs.push(rect.left - host.left - width, rect.right - host.left);
  }
  const ys = [...grid.querySelectorAll('[data-grid-lines] > .grid-line')].map(
    (line) => line.getBoundingClientRect().top - host.top,
  );
  return { xs, ys, left, right };
}

/**
 * `onLost`: a mancha saiu da página. O navegador derrubou o WebGL (aba muito tempo
 * em segundo plano) ou, com `forGood`, o computador não acompanha nem no nível
 * mais leve.
 */
export async function createHeroInk(
  section: HTMLElement,
  grid: HTMLElement | null,
  sources: InkSources,
  onLost: (forGood: boolean) => void,
  { low = false }: InkOptions = {},
): Promise<HeroInk | 'lost' | null> {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-ink';
  canvas.setAttribute('aria-hidden', 'true');
  const options: WebGLContextAttributes = {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  };
  // Sem a placa de vídeo (aceleração desligada no navegador), o processador
  // desenha: a tinta aparece do mesmo jeito, no nível mais leve.
  const fast = canvas.getContext('webgl2', { ...options, failIfMajorPerformanceCaveat: true });
  const gl = fast ?? canvas.getContext('webgl2', options);
  let level = fast ? 0 : LEVELS.length - 1;
  if (
    !gl ||
    !(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))
  )
    return null;

  // ── Programas ──────────────────────────────────────────────────────────
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  // Pede todos juntos e só pergunta pelo resultado quando ficam prontos: na
  // primeira visita, compilar leva uns 250ms, e perguntar antes trava a página.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const linking = (Object.keys(SHADERS) as Pass[]).map((name) => {
    const program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, SHADERS[name]));
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    return { name, program };
  });
  const programs = {} as Record<
    Pass,
    { program: WebGLProgram; at: Map<string, WebGLUniformLocation> }
  >;
  const deadline = performance.now() + COMPILE_WAIT;
  for (const { name, program } of linking) {
    if (parallel) {
      while (
        performance.now() < deadline &&
        !gl.isContextLost() &&
        !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
      )
        await new Promise((resolve) => window.setTimeout(resolve, 16));
    } else await idle();
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (import.meta.env.DEV)
        console.warn(`Tinta do hero (${name}):`, gl.getProgramInfoLog(program));
      return gl.isContextLost() ? 'lost' : null;
    }
    const at = new Map<string, WebGLUniformLocation>();
    const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < total; i += 1) {
      const uniform = gl.getActiveUniform(program, i)?.name;
      const location = uniform ? gl.getUniformLocation(program, uniform) : null;
      if (uniform && location) at.set(uniform, location);
    }
    programs[name] = { program, at };
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  await idle();
  if (gl.isContextLost()) return 'lost';
  section.append(canvas);

  // ── Tokens ─────────────────────────────────────────────────────────────
  const style = getComputedStyle(canvas);
  const colorOf = (property: string): [number, number, number] => {
    const probe = document.createElement('span');
    probe.style.color = `var(${property})`;
    section.append(probe);
    const [r, g, b] = parseColor(getComputedStyle(probe).color);
    probe.remove();
    return [r / 255, g / 255, b / 255];
  };
  const inkColor = colorOf('--color-hero-ink');
  const edgeColor = colorOf('--color-hero-ink-edge');
  const lineColor = colorOf('--color-hero-ink-line');
  /** Raio da gota, em px: o token tem clamp(), então quem resolve é o navegador. */
  const radiusOf = (): number => {
    const probe = document.createElement('span');
    probe.style.cssText = 'position: absolute; inline-size: var(--hero-ink-radius)';
    section.append(probe);
    const size = probe.getBoundingClientRect().width;
    probe.remove();
    return size;
  };
  const lineWidth = toPx(style.getPropertyValue('--line-width')) || 1;
  const dotRadius = (toPx(style.getPropertyValue('--grid-dot')) || 3) / 2;
  const dry = Math.max(500, toMs(style.getPropertyValue('--hero-ink-dry'), 2400)) / 1000;
  const pressSize = Math.max(1, Number.parseFloat(style.getPropertyValue('--hero-ink-press')) || 1);
  const rest = toMs(style.getPropertyValue('--hero-ink-rest'), 3000) / 1000;

  // ── Texturas ───────────────────────────────────────────────────────────
  let width = 0; // da seção, em px
  let height = 0;
  let radius = 0; // da gota
  let flow: Pair;
  let ink: Pair;
  let pressure: Pair;
  let curl: Target;
  let divergence: Target;
  const plan = gl.createTexture()!;

  const target = (w: number, h: number, inner: number, format: number): Target => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, gl.HALF_FLOAT, null);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, frame, width: w, height: h };
  };
  const free = (...targets: Target[]) => {
    for (const item of targets) {
      gl.deleteTexture(item.texture);
      gl.deleteFramebuffer(item.frame);
    }
  };
  const gridOf = (short: number): [number, number] => {
    const least = Math.min(width, height);
    const share = low ? Math.min(1, least / FULL_SIDE) : 1;
    const side = Math.min(Math.round(short * share), least);
    const scale = side / least;
    return [Math.round(width * scale), Math.round(height * scale)];
  };

  /** `keep`: a tinta que está na tela passa para as texturas novas. */
  const allocate = (keep = false) => {
    const before = keep && flow! ? ink.read : null;
    if (flow!) {
      if (!before) free(ink.read);
      free(flow.read, flow.write, ink.write, pressure.read, pressure.write, curl, divergence);
    }
    const [fw, fh] = gridOf(LEVELS[level]!.flow);
    const [iw, ih] = gridOf(LEVELS[level]!.ink);
    const two = () => target(fw, fh, gl.RG16F, gl.RG);
    const one = (w = fw, h = fh) => target(w, h, gl.R16F, gl.RED);
    flow = { read: two(), write: two() };
    pressure = { read: one(), write: one() };
    ink = { read: one(iw, ih), write: one(iw, ih) };
    if (before) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, before.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ink.read.frame);
      const { width: w, height: h } = before;
      gl.blitFramebuffer(0, 0, w, h, 0, 0, iw, ih, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      free(before);
    }
    curl = one();
    divergence = one();
  };

  const swap = (pair: Pair) => {
    const { read } = pair;
    pair.read = pair.write;
    pair.write = read;
  };

  /** Um passo: o programa `name`, com estes valores, desenhado em `to` (null: a tela). */
  const run = (
    name: Pass,
    to: Target | null,
    textures: Record<string, WebGLTexture>,
    values: Record<string, number | number[]> = {},
  ) => {
    const { program, at } = programs[name];
    const w = to?.width ?? canvas.width;
    const h = to?.height ?? canvas.height;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, w, h);
    let unit = 0;
    for (const [key, texture] of Object.entries(textures)) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(at.get(key) ?? null, unit);
      unit += 1;
    }
    const all: Record<string, number | number[]> = {
      cell: [1 / w, 1 / h],
      size: [width, height],
      ...values,
    };
    for (const [key, value] of Object.entries(all)) {
      const location = at.get(key) ?? null;
      if (typeof value === 'number') gl.uniform1f(location, value);
      else if (value.length === 2) gl.uniform2fv(location, value);
      else gl.uniform3fv(location, value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ── A planta ───────────────────────────────────────────────────────────
  let parts: Part[] = [];
  let moved = ''; // a última saída pelo scroll escrita
  let drawn = ''; // o que a última planta mostra

  /** O que muda a planta: o tamanho, as linhas do grid, as caixas e as etiquetas. */
  const planKey = () => {
    const host = section.getBoundingClientRect();
    const lines = grid && readGrid(section, grid, lineWidth);
    const boxes = [...sources.spec.querySelectorAll<HTMLElement>('[data-spec-part]')].map((box) => {
      const rect = box.getBoundingClientRect();
      const [x, y] = exitOf(box);
      const at = [rect.left - host.left - x, rect.top - host.top - y, rect.width, rect.height];
      return [...at.map((value) => value.toFixed(1)), box.textContent];
    });
    return JSON.stringify([canvas.width, canvas.height, lines, boxes]);
  };

  const drawPlan = () => {
    const sheet = document.createElement('canvas');
    const ratio = canvas.width / width;
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.scale(ratio, ratio);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';

    // No pixel da tela, como o navegador pinta o grid e as caixas: em 125% e 150%
    // de zoom, a linha cairia entre dois pixels e ficaria borrada e fora do lugar.
    const px = (value: number) => Math.round(value * ratio) / ratio;
    const thick = Math.max(1, Math.round(lineWidth * ratio)) / ratio;

    // O grid, em vermelho: as linhas mais fracas que os pontos.
    if (grid) {
      const lines = readGrid(section, grid, lineWidth);
      ctx.fillStyle = 'rgb(82 0 0)';
      for (const x of lines.xs) ctx.fillRect(px(x), 0, thick, height);
      for (const y of lines.ys) ctx.fillRect(lines.left, px(y), lines.right - lines.left, thick);
      ctx.fillStyle = 'rgb(255 0 0)';
      for (const x of lines.xs)
        for (const y of lines.ys) {
          ctx.beginPath();
          ctx.arc(px(x) + thick / 2, px(y) + thick / 2, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
    }

    const host = section.getBoundingClientRect();
    const range = document.createRange();
    parts = [];
    for (const box of sources.spec.querySelectorAll<HTMLElement>("[data-spec-part='spec']")) {
      if (box.getClientRects().length === 0 || parts.length === MAX_PARTS) continue;
      const original = sources.text.querySelector<HTMLElement>(
        `[data-spec="${box.dataset.specKey ?? ''}"]`,
      );
      if (!original) continue;
      const channel = parts.length % 2 ? 2 : 1;
      const mark = (alpha: number) => {
        const value = Math.round(alpha * 255);
        return channel === 1 ? `rgb(0 ${value} 0)` : `rgb(0 0 ${value})`;
      };
      const [shiftX, shiftY] = exitOf(original);
      const [copyX, copyY] = exitOf(box);

      /** Cada letra no lugar dela na página; a linha de base vem da própria fonte. */
      const write = (element: Element, dx: number, dy: number, outline: boolean, cut = false) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement;
          const text = node.textContent ?? '';
          if (!parent || !text.trim()) continue;
          const type = getComputedStyle(parent);
          ctx.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
          const ascent = ctx.measureText('n').fontBoundingBoxAscent;
          // O texto secundário e o terciário sobem um pouco: sobre o azul, precisam de mais contraste.
          ctx.fillStyle = ctx.strokeStyle = cut
            ? '#000'
            : mark(Math.sqrt(parseColor(type.color)[3]));
          let index = 0;
          for (const char of text) {
            range.setStart(node, index);
            index += char.length;
            if (!char.trim()) continue;
            range.setEnd(node, index);
            const rect = range.getBoundingClientRect();
            const x = rect.left - host.left - dx;
            const y = rect.top - host.top - dy + ascent;
            if (outline) {
              ctx.strokeStyle = mark(1);
              ctx.lineWidth = OUTLINE;
              ctx.strokeText(char, x, y);
            } else ctx.fillText(char, x, y);
          }
        }
      };

      write(original, shiftX, shiftY, original.hasAttribute('data-spec-hug'));

      // Os ícones: o mesmo desenho do SVG, no lugar e no traço dele.
      for (const icon of original.querySelectorAll('svg')) {
        const at = icon.getBoundingClientRect();
        const grid = icon.viewBox.baseVal;
        if (!at.width || !grid.width) continue;
        const line = getComputedStyle(icon);
        ctx.save();
        ctx.translate(at.left - host.left - shiftX, at.top - host.top - shiftY);
        ctx.scale(at.width / grid.width, at.height / grid.height);
        ctx.strokeStyle = mark(1);
        ctx.lineWidth = Number.parseFloat(line.strokeWidth) || 1;
        ctx.lineCap = line.strokeLinecap as CanvasLineCap;
        ctx.lineJoin = line.strokeLinejoin as CanvasLineJoin;
        for (const shape of icon.querySelectorAll('path'))
          ctx.stroke(new Path2D(shape.getAttribute('d') ?? ''));
        ctx.restore();
      }

      // A caixa e a etiqueta (clara, com o texto vazado).
      const rect = box.getBoundingClientRect();
      const left = rect.left - host.left - copyX;
      const top = rect.top - host.top - copyY;
      // A borda fica por fora da caixa, na mesma faixa das linhas do grid.
      const x1 = px(left - lineWidth);
      const y1 = px(top - lineWidth);
      const x2 = px(left + rect.width);
      const y2 = px(top + rect.height);
      ctx.strokeStyle = mark(1);
      ctx.lineWidth = thick;
      // data-spec-plain: só o texto, sem a caixa.
      if (!original.hasAttribute('data-spec-plain'))
        ctx.strokeRect(x1 + thick / 2, y1 + thick / 2, x2 - x1, y2 - y1);
      const area: Part['box'] = [left - 4, top - 4, left + rect.width + 4, top + rect.height + 4];
      const label = box.querySelector<HTMLElement>('.hero-inspect__label');
      if (label) {
        const tag = label.getBoundingClientRect();
        const x = tag.left - host.left - copyX;
        const y = tag.top - host.top - copyY;
        ctx.fillStyle = mark(1);
        ctx.fillRect(x, y, tag.width, tag.height);
        ctx.globalCompositeOperation = 'source-over';
        write(label, copyX, copyY, false, true);
        ctx.globalCompositeOperation = 'lighter';
        area[0] = Math.min(area[0], x - 2);
        area[1] = Math.min(area[1], y - 2);
        area[2] = Math.max(area[2], x + tag.width + 2);
        area[3] = Math.max(area[3], y + tag.height + 2);
      }
      parts.push({ element: original, box: area });
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, plan);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);

    // Libera a memória do desenho já (o Safari demora a fazer isso sozinho).
    sheet.width = sheet.height = 0;
    drawn = planKey();

    const { program, at } = programs.paint;
    gl.useProgram(program);
    gl.uniform1i(at.get('count') ?? null, parts.length);
    gl.uniform4fv(
      at.get('parts[0]') ?? null,
      parts.flatMap((part) => part.box),
    );
    moved = '';
    writeShifts();
  };

  /** A saída pelo scroll de cada elemento da planta (só estilo, sem layout). */
  function writeShifts() {
    if (parts.length === 0) return;
    const shifts = parts.flatMap((part) => exitOf(part.element));
    const key = shifts.join();
    if (key === moved) return;
    moved = key;
    gl!.useProgram(programs.paint.program);
    gl!.uniform3fv(programs.paint.at.get('shifts[0]') ?? null, shifts);
  }

  /** Até 2x de densidade e 4096px de lado: mais que isso não se vê e pesa. */
  const density = () =>
    Math.min(LEVELS[level]!.density, window.devicePixelRatio || 1, 4096 / Math.max(width, height));

  const measure = (keep = false) => {
    width = section.clientWidth;
    height = section.clientHeight;
    // Seção sem tamanho (página num painel fechado): espera o próximo resize.
    if (!width || !height) {
      window.cancelAnimationFrame(frame);
      frame = 0;
      on = false;
      intro = null;
      return;
    }
    radius = radiusOf();
    const ratio = density();
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    allocate(keep);
    drawPlan();
  };

  // ── O movimento ────────────────────────────────────────────────────────
  let inside = false; // o ponteiro está na seção
  let on = false; // e pinta (parado por `rest`, não)
  let still = 0; // há quanto tempo ele está parado, em s
  let targetX = 0;
  let targetY = 0;
  let tipX = 0;
  let tipY = 0;
  let grown = 0; // a gota nasce pequena e cresce
  let pressed = false; // clique ou dedo apertando
  let pressedAt = Number.NEGATIVE_INFINITY;
  let splash = false; // falta o respingo deste clique
  let swell = 1; // de 1 a --hero-ink-press
  let last = 0;
  let clock = 0;
  let dryFor = 0; // há quanto tempo não entra tinta nova, em s
  let frame = 0;
  let intro: { start: number; path: (t: number) => [number, number] } | null = null;

  /** Os quadros estão lentos: desce um nível; no último, se ainda travar, desiste. */
  let times: number[] = [];
  const pace = (time: number): boolean => {
    times.push(time);
    if (times.length < SAMPLE) return true;
    const middle = times.sort((a, b) => a - b)[SAMPLE / 2] ?? 0;
    times = [];
    if (level < LEVELS.length - 1) {
      if (middle > SLOW) {
        level += 1;
        measure(true);
      }
      return true;
    }
    return middle < TOO_SLOW;
  };

  const step = (now: number) => {
    if (last && !pace(now - last)) {
      dispose(true);
      return;
    }
    const dt = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    clock += dt;

    if (intro) {
      const t = (clock - intro.start) / 1.5;
      if (t >= 1) {
        intro = null;
        on = false;
      } else [targetX, targetY] = intro.path(t);
    }

    if (on && !intro) {
      still = pressed ? 0 : still + dt;
      if (still > rest) on = false;
    }

    if (on) {
      dryFor = 0;
      grown += (1 - grown) * (1 - Math.exp(-dt * 7));
      const fromX = tipX;
      const fromY = tipY;
      const follow = 1 - Math.exp(-dt * 16);
      tipX += (targetX - tipX) * follow;
      tipY += (targetY - tipY) * follow;
      // No WebGL o y cresce para cima.
      const from = [fromX, height - fromY];
      const to = [tipX, height - tipY];
      let forceX = ((tipX - fromX) / dt) * PUSH;
      let forceY = (-(tipY - fromY) / dt) * PUSH;
      const speed = Math.hypot(forceX, forceY);
      if (speed > MAX_SPEED) {
        forceX *= MAX_SPEED / speed;
        forceY *= MAX_SPEED / speed;
      }
      const wide = pressed || clock - pressedAt < PRESS_TIME;
      // Cresce rápido e volta mais devagar.
      swell += ((wide ? pressSize : 1) - swell) * (1 - Math.exp(-dt * (wide ? 14 : 7)));
      const size = radius * (0.25 + 0.75 * grown) * swell;
      if (splash) {
        splash = false;
        // Jatos para fora, em volta da gota: a borda sai irregular, como tinta.
        const turn = Math.random() * Math.PI;
        for (let i = 0; i < JETS; i += 1) {
          const angle = turn + ((i + Math.random() * 0.6) / JETS) * Math.PI * 2;
          const [x, y] = [Math.cos(angle), Math.sin(angle)];
          const force = SPLASH * (0.6 + Math.random() * 0.8);
          run(
            'push',
            flow.write,
            { source: flow.read.texture },
            {
              from: [to[0]! + x * radius * 0.5, to[1]! + y * radius * 0.5],
              to: [to[0]! + x * radius * 1.1, to[1]! + y * radius * 1.1],
              radius: radius * 0.3,
              force: [x * force, y * force],
            },
          );
          swap(flow);
        }
      }
      if (speed > 1) {
        run(
          'push',
          flow.write,
          { source: flow.read.texture },
          { from, to, radius: size * 0.9, force: [forceX, forceY] },
        );
        swap(flow);
      }
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      run('drop', ink.read, {}, { from, to, radius: size });
      gl.disable(gl.BLEND);
    } else {
      dryFor += dt;
      grown = 0;
      swell = 1;
    }

    run('curl', curl, { flow: flow.read.texture });
    run(
      'swirl',
      flow.write,
      { flow: flow.read.texture, curl: curl.texture },
      { dt, strength: SWIRL, time: clock },
    );
    swap(flow);
    run('divergence', divergence, { flow: flow.read.texture });
    for (let i = 0; i < LEVELS[level]!.pressure; i += 1) {
      run('pressure', pressure.write, {
        source: pressure.read.texture,
        divergence: divergence.texture,
      });
      swap(pressure);
    }
    run('settle', flow.write, { flow: flow.read.texture, source: pressure.read.texture });
    swap(flow);
    run(
      'move',
      flow.write,
      { flow: flow.read.texture, source: flow.read.texture },
      { dt, keep: Math.exp(-dt * 1.4) },
    );
    swap(flow);
    run(
      'ink',
      ink.write,
      { flow: flow.read.texture, source: ink.read.texture },
      {
        dt,
        keep: Math.exp((-dt * 0.55) / dry),
        shrink: radius / dry,
        tension: 1 - Math.exp(-dt * TENSION),
      },
    );
    swap(ink);

    writeShifts();
    run('paint', null, { source: ink.read.texture, plan }, { inkColor, edgeColor, lineColor });

    // Seca: a tinta desbota até o corte (0,4) em 1,7 × dry. Daí, para de vez.
    if (!on && dryFor > dry * 1.75) {
      stop();
      return;
    }
    frame = window.requestAnimationFrame(step);
  };

  const wake = () => {
    if (frame || lost || !width || !height) return;
    last = 0;
    frame = window.requestAnimationFrame(step);
  };

  function stop() {
    window.cancelAnimationFrame(frame);
    frame = 0;
    on = false;
    intro = null;
    for (const item of [flow.read, flow.write, ink.read, ink.write, pressure.read, null]) {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, item?.frame ?? null);
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
    }
  }

  let lost = false; // o navegador derrubou o WebGL
  let refreshTimer = 0;
  const listeners = new AbortController();
  const { signal } = listeners;
  function dispose(forGood: boolean) {
    window.cancelAnimationFrame(frame);
    window.clearTimeout(refreshTimer);
    listeners.abort();
    canvas.remove();
    lost = true;
    onLost(forGood);
  }
  canvas.addEventListener('webglcontextlost', () => dispose(false), { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && frame) stop();
    },
    { signal },
  );

  /** Espera o resize acabar e só refaz o que mudou. */
  const refresh = () => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      if (lost) return;
      const same =
        section.clientWidth === width &&
        section.clientHeight === height &&
        canvas.width === Math.round(width * density());
      if (!same) measure();
      else if (width && height && planKey() !== drawn) drawPlan();
    }, 200);
  };

  measure();
  // O grid redesenhou as linhas (resize, fontes): a planta também.
  section.addEventListener('grid-bg:drawn', refresh, { signal });
  // A janela foi para uma tela de outra densidade.
  const watchDensity = () =>
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        refresh();
        watchDensity();
      },
      { once: true, signal },
    );
  watchDensity();

  /** A gota (re)começa pequena onde o ponteiro está. */
  const start = () => {
    if (lost || !width || !height) return;
    if (!on) {
      tipX = targetX;
      tipY = targetY;
      grown = 0;
    }
    still = 0;
    on = true;
    wake();
  };

  return {
    moveTo(x, y) {
      if (intro) {
        // A pessoa chegou: a gota da entrada fica, e o ponteiro começa outra.
        intro = null;
        on = false;
      }
      if (x === targetX && y === targetY) return;
      targetX = x;
      targetY = y;
      if (inside) start();
    },
    show() {
      inside = true;
      start();
    },
    press() {
      if (!inside || lost) return;
      pressed = true;
      pressedAt = clock;
      splash = true;
      start();
    },
    release() {
      pressed = false;
    },
    hide() {
      inside = false;
      pressed = false;
      splash = false;
      pressedAt = Number.NEGATIVE_INFINITY;
      if (!intro) on = false;
    },
    // Entre "nathan" e "santos", se ninguém pintou nem rolou a página antes.
    hint() {
      if (lost || !width || on || frame || window.scrollY > height / 4) return;
      const path = (t: number): [number, number] => {
        const ease = t * t * (3 - 2 * t);
        return [
          width * (0.92 - 0.5 * ease),
          height * (0.3 + 0.24 * ease + 0.07 * Math.sin(t * Math.PI * 2)),
        ];
      };
      intro = { start: clock, path };
      [targetX, targetY] = path(0);
      start();
    },
    refresh,
  };
}
