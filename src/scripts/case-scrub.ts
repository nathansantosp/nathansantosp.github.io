/*
 * Vídeo que avança com o scroll (sugestão, 5c; CaseScrub.astro).
 *
 * O CSS prende o painel (sticky) num trecho de --case-scrub-screens alturas de
 * tela. Este script lê o progresso do scroll nesse trecho (0 no topo dele, 1
 * quando o painel solta; --case-scrub-screens − 1 telas de scroll) e:
 *   1. leva a animação Lottie ao quadro do progresso (goToAndStop), só quando o
 *      quadro muda. A animação é montada pelo case-lottie.ts (perto da tela,
 *      com o scroll parado) e chega pelo evento 'lottie:ready';
 *   2. escreve a cor do fundo (--scrub-bg), interpolada entre as duas cores
 *      vizinhas da trilha (data-case-scrub-colors), só quando ela muda;
 *   3. nos últimos --case-scrub-fade do progresso (a saída da tela de celular
 *      no vídeo), escreve --scrub-end (0 a 1), só quando muda: o CSS some com a
 *      tela de celular (opacity) e mistura a cor ao fundo da página. O vídeo
 *      segue na mesma velocidade até o último quadro.
 *
 * Desempenho: listener passivo, no máximo um requestAnimationFrame por quadro,
 * só com o trecho na tela (IntersectionObserver). A leitura (getBoundingClientRect)
 * vem antes de qualquer escrita no quadro; a altura do painel vem de um
 * ResizeObserver, nada medido no scroll além disso.
 *
 * Movimento reduzido (D60): nada (o CSS deixa o painel parado, com o poster).
 */

interface Scrub {
  track: HTMLElement;
  panel: HTMLElement;
  colors: [number, number, number][];
  panelHeight: number;
  anim?: { totalFrames: number; goToAndStop: (value: number, isFrame?: boolean) => void };
  frame: number;
  color: string;
  end: number;
}

/** Um token numérico (sem unidade) do elemento; o padrão, sem ele. */
function tokenOf(element: Element, name: string, fallback: number): number {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** A cor do progresso p, entre as duas vizinhas da trilha. */
function colorAt(colors: [number, number, number][], p: number): string {
  if (colors.length === 0) return '';
  const x = p * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(x));
  const a = colors[Math.max(0, i)]!;
  const b = colors[Math.min(colors.length - 1, i + 1)]!;
  const t = colors.length < 2 ? 0 : x - i;
  const mix = a.map((value, k) => Math.round(value + (b[k]! - value) * t));
  return `rgb(${mix.join(' ')})`;
}

export function setupCaseScrubs(root: ParentNode = document): void {
  const tracks = [
    ...root.querySelectorAll<HTMLElement>('[data-case-scrub-track]:not([data-scrub-on])'),
  ];
  if (tracks.length === 0) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrubs = new Map<Element, Scrub>();
  const visible = new Set<Scrub>();
  let ticking = false;
  // O fim: a parte final do progresso em que a tela some e o fundo muda (token).
  let fade = 0;
  const readFade = () => {
    fade = Math.min(1, Math.max(0, tokenOf(tracks[0]!, '--case-scrub-fade', 0)));
  };
  readFade();

  const update = () => {
    ticking = false;
    if (reduce.matches) return;
    const vh = window.innerHeight;
    for (const s of visible) {
      const rect = s.track.getBoundingClientRect();
      const range = Math.max(1, rect.height - (s.panelHeight || vh));
      const p = Math.min(1, Math.max(0, -rect.top / range));
      const end = fade > 0 ? Math.max(0, (p - (1 - fade)) / fade) : 0;
      const rounded = Math.round(end * 1000) / 1000;
      if (rounded !== s.end) {
        s.end = rounded;
        s.panel.style.setProperty('--scrub-end', String(rounded));
      }
      if (s.anim) {
        const frame = Math.round(p * (s.anim.totalFrames - 1));
        if (frame !== s.frame) {
          s.frame = frame;
          s.anim.goToAndStop(frame, true);
        }
      }
      const color = colorAt(s.colors, p);
      if (color && color !== s.color) {
        s.color = color;
        s.panel.style.setProperty('--scrub-bg', color);
      }
    }
  };

  const request = () => {
    if (ticking || visible.size === 0) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  const onScreen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const s = scrubs.get(entry.target);
      if (!s) continue;
      if (entry.isIntersecting) visible.add(s);
      else visible.delete(s);
    }
    request();
  });

  const sizes = new ResizeObserver((entries) => {
    for (const entry of entries) {
      for (const s of scrubs.values()) {
        if (s.panel === entry.target) s.panelHeight = entry.borderBoxSize[0]?.blockSize ?? 0;
      }
    }
    readFade();
    request();
  });

  for (const track of tracks) {
    track.dataset.scrubOn = '';
    const panel = track.querySelector<HTMLElement>('[data-case-scrub-panel]');
    const lottie = track.querySelector<HTMLElement>('[data-lottie]');
    if (!panel || !lottie) continue;
    let colors: [number, number, number][] = [];
    try {
      colors = (JSON.parse(track.dataset.caseScrubColors ?? '[]') as string[]).map(hexToRgb);
    } catch {
      colors = [];
    }
    const s: Scrub = { track, panel, colors, panelHeight: 0, frame: -1, color: '', end: 0 };
    scrubs.set(track, s);
    lottie.addEventListener('lottie:ready', (event) => {
      s.anim = (event as CustomEvent<Scrub['anim']>).detail;
      s.frame = -1;
      // O quadro certo antes do primeiro desenho (o poster sai no quadro seguinte).
      update();
    });
    lottie.addEventListener('lottie:gone', () => {
      s.anim = undefined;
    });
    onScreen.observe(track);
    sizes.observe(panel);
  }

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  reduce.addEventListener('change', request);
}
