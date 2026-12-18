/*
 * Animações Lottie da página de case (etapa 5c; CaseLottie.astro). Cada
 * [data-lottie] tem o caminho do data.json, o quadro estático (D60) e, quase
 * sempre, um poster (o mesmo quadro, em WebP) por baixo.
 *
 * Desempenho (a maior preocupação): nada baixa na carga da página. O
 * lottie_light (só o renderizador SVG, sem expressões) entra por import
 * dinâmico quando a primeira animação chega perto da tela, e cada data.json só
 * baixa perto da tela (IntersectionObserver com margem de uma tela). Um JSON é
 * baixado uma vez só, mesmo com várias cópias (o ticker).
 *
 * Montar uma animação é o passo caro: o lottie-web prepara os dados e cria o
 * SVG numa tarefa só, de 100 a 300ms nas telas mais pesadas (medido: Lance,
 * Clube, a entrega e a simulação), que não dá para dividir (só a leitura do
 * JSON sai dela, num momento ocioso à parte). Por isso as
 * animações são montadas uma por vez, só com o scroll parado (nada de scroll
 * há SETTLE, 200ms) e num momento ocioso (requestIdleCallback), as que estão
 * na tela primeiro: o scroll nunca trava, e enquanto isso o poster (o mesmo
 * quadro) segura o lugar. Cada uma toca só visível, pausa fora da tela e com a
 * aba escondida, e desenha só nos quadros do próprio arquivo
 * (setSubframe(false): 30 por segundo nas telas, não 60).
 *
 * Memória: a animação que fica a mais de duas telas de distância (o escopo
 * inteiro, no ticker) é desmontada (destroy): o SVG sai, o poster volta, e o
 * texto do JSON sai do cache quando nenhuma outra cópia o usa. Se a pessoa
 * voltar, ela baixa de novo (do cache HTTP) e é montada como da primeira vez.
 *
 * No ticker, a animação que está fora da janela dele (cortada pelo overflow:
 * clip) conta como fora da tela, e o "perto" vale para o ticker inteiro
 * ([data-lottie-scope]): o JSON baixa antes de ela entrar, mas a de poster só é
 * montada quando aparece na janela (as cópias do loop, quase nunca); a sem
 * poster, já perto, para não aparecer vazia.
 *
 * Vídeo por scroll (data-lottie-scrub; CaseScrub.astro, src/scripts/case-scrub.ts):
 * a animação é montada como as outras (perto da tela, com o scroll parado),
 * mas não toca: quem escolhe o quadro é o case-scrub.ts. Ao ficar pronta, ela
 * avisa com o evento 'lottie:ready' (detail: a animação) no [data-lottie]; ao
 * ser desmontada, com 'lottie:gone'.
 *
 * Movimento reduzido (D60): o poster é o quadro estático, e a animação nem
 * baixa; sem poster, ela baixa e para no quadro estático (goToAndStop). Se a
 * preferência mudar com a página aberta, segue a nova. Sem JavaScript, o
 * poster.
 */
import type { AnimationItem, LottiePlayer } from 'lottie-web';

interface Player {
  el: HTMLElement;
  stage: HTMLElement;
  url: string;
  still: number;
  hasPoster: boolean;
  inTicker: boolean;
  /** Vídeo por scroll: não toca; o quadro vem do case-scrub.ts. */
  scrub: boolean;
  near: boolean;
  visible: boolean;
  queued: boolean;
  anim?: AnimationItem;
}

/** Desmonta a animação a mais de FAR da tela (rootMargin, nas duas direções). */
const FAR = '200% 0px';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const players = new Map<Element, Player>();
/** O ticker (ou a própria animação) e as animações dentro dele. */
const scopes = new Map<Element, Player[]>();
const jsonCache = new Map<string, Promise<string>>();
let lottiePromise: Promise<LottiePlayer> | undefined;
const queue: Player[] = [];
let working = false;
let nearObserver: IntersectionObserver | undefined;
/** Último scroll: a montagem espera SETTLE ms sem scroll. */
let lastScroll = 0;
const SETTLE = 200;
let visibleObserver: IntersectionObserver | undefined;
let farObserver: IntersectionObserver | undefined;

const loadLottie = () =>
  (lottiePromise ??= import('lottie-web/build/player/lottie_light').then((m) => m.default));

const loadJson = (url: string) => {
  let text = jsonCache.get(url);
  if (!text) {
    text = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Lottie ${url}: ${r.status}`);
      return r.text();
    });
    jsonCache.set(url, text);
  }
  return text;
};

const idle = () =>
  new Promise<void>((resolve) => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout: 1000 });
    } else {
      setTimeout(resolve, 50);
    }
  });

/** Espera o scroll parar (SETTLE ms sem scroll) e um momento ocioso. */
async function settled(): Promise<void> {
  for (;;) {
    const wait = lastScroll + SETTLE - performance.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    await idle();
    if (performance.now() - lastScroll >= SETTLE) return;
  }
}

/**
 * Precisa da animação agora? Com movimento reduzido e poster, nunca. No
 * ticker, a de poster só quando aparece na janela.
 */
const wants = (p: Player) =>
  p.near && !(reduce.matches && p.hasPoster) && (!p.inTicker || !p.hasPoster || p.visible);

function update(p: Player): void {
  const anim = p.anim;
  if (!anim) return;
  if (reduce.matches) {
    anim.goToAndStop(p.still, true);
  } else if (p.scrub) {
    anim.pause();
  } else if (p.visible && !document.hidden) {
    anim.play();
  } else {
    anim.pause();
  }
}

/** Desmonta a animação: o SVG sai e o poster volta. */
function unmount(p: Player): void {
  const anim = p.anim;
  if (!anim) return;
  p.anim = undefined;
  anim.destroy();
  p.stage.replaceChildren();
  delete p.el.dataset.lottieReady;
  if (p.scrub) p.el.dispatchEvent(new CustomEvent('lottie:gone'));
  // O texto do JSON só fica no cache enquanto alguma cópia o usa.
  const inUse = [...players.values()].some(
    (other) => other.url === p.url && (other.anim || other.queued || other.near),
  );
  if (!inUse) jsonCache.delete(p.url);
}

function enqueue(p: Player): void {
  if (p.anim || p.queued || !wants(p)) return;
  p.queued = true;
  queue.push(p);
  // O JSON já começa a baixar; a montagem espera a vez.
  loadJson(p.url).catch(() => undefined);
  void work();
}

async function work(): Promise<void> {
  if (working) return;
  working = true;
  try {
    const lottie = await loadLottie();
    while (queue.length > 0) {
      // As que estão na tela primeiro.
      queue.sort((a, b) => Number(b.visible) - Number(a.visible));
      const p = queue.shift() as Player;
      p.queued = false;
      if (p.anim || !wants(p)) continue;
      let text: string;
      try {
        text = await loadJson(p.url);
      } catch {
        continue; // fica o poster
      }
      await settled();
      if (p.anim || !wants(p)) continue;
      // A leitura do JSON numa tarefa, a montagem em outra.
      const data: unknown = JSON.parse(text);
      await settled();
      if (p.anim || !wants(p)) continue;
      const anim = lottie.loadAnimation({
        container: p.stage,
        renderer: 'svg',
        loop: true,
        autoplay: false,
        // Um objeto por animação: o lottie-web altera os dados que recebe.
        animationData: data,
        assetsPath: p.url.slice(0, p.url.lastIndexOf('/') + 1),
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true },
      });
      anim.setSubframe(false);
      p.anim = anim;
      // A próxima só depois desta pronta: duas tarefas pesadas não se somam.
      await new Promise<void>((resolve) => {
        anim.addEventListener('data_failed', () => resolve());
        anim.addEventListener('error', () => resolve());
        // Desmontada antes de ficar pronta (foi para longe): segue a fila.
        anim.addEventListener('destroy', () => resolve());
        anim.addEventListener('DOMLoaded', () => {
          if (p.anim !== anim) return;
          update(p);
          // O primeiro quadro já está desenhado: o poster sai de baixo.
          if (p.scrub) p.el.dispatchEvent(new CustomEvent('lottie:ready', { detail: anim }));
          window.requestAnimationFrame(() => {
            if (p.anim === anim) p.el.dataset.lottieReady = '';
            resolve();
          });
        });
      });
    }
  } finally {
    working = false;
  }
}

export function setupCaseLotties(root: ParentNode = document): void {
  const els = root.querySelectorAll<HTMLElement>('[data-lottie]');
  if (els.length === 0) return;

  nearObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        for (const p of scopes.get(entry.target) ?? []) {
          p.near = entry.isIntersecting;
          if (p.near) enqueue(p);
        }
      }
    },
    { rootMargin: '100% 0px' },
  );

  visibleObserver ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const p = players.get(entry.target);
      if (!p) continue;
      p.visible = entry.isIntersecting;
      update(p);
      if (p.visible) enqueue(p);
    }
  });

  farObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) continue;
        for (const p of scopes.get(entry.target) ?? []) unmount(p);
      }
    },
    { rootMargin: FAR },
  );

  const fresh = new Set<Element>();
  for (const el of els) {
    if (players.has(el)) continue;
    const stage = el.querySelector<HTMLElement>('[data-lottie-stage]');
    const url = el.dataset.lottie;
    if (!stage || !url) continue;
    const p: Player = {
      el,
      stage,
      url,
      still: Number(el.dataset.lottieStill ?? 0),
      hasPoster: el.hasAttribute('data-lottie-poster'),
      inTicker: el.closest('[data-lottie-scope]') !== null,
      scrub: el.hasAttribute('data-lottie-scrub'),
      near: false,
      visible: false,
      queued: false,
    };
    players.set(el, p);
    const scope = el.closest('[data-lottie-scope]') ?? el;
    scopes.set(scope, [...(scopes.get(scope) ?? []), p]);
    fresh.add(scope);
    visibleObserver.observe(el);
  }
  for (const scope of fresh) {
    nearObserver.observe(scope);
    farObserver.observe(scope);
  }
}

// Na captura do document: conta também a rolagem lateral das filas do ticker
// (o scroll de um elemento não sobe até a janela).
document.addEventListener(
  'scroll',
  () => {
    lastScroll = performance.now();
  },
  { passive: true, capture: true },
);

document.addEventListener('visibilitychange', () => {
  for (const p of players.values()) update(p);
});

reduce.addEventListener('change', () => {
  for (const p of players.values()) {
    update(p);
    enqueue(p);
  }
});
