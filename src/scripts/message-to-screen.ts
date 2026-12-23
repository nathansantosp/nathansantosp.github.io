/*
 * "Da mensagem à tela" (MessageToScreen.astro; pedido do Nathan).
 *
 * O bloco fica preso no meio da tela e o scroll no trecho passa as etapas: a conversa
 * anda, o ponto do agente acende e a tela dele abre. Os botões da linha levam o scroll
 * até a etapa (com movimento reduzido, trocam a etapa no lugar, sem prender nada).
 *
 * Desempenho: um listener de scroll passivo, ligado só com o bloco perto da tela, e um
 * requestAnimationFrame por evento, que escreve o transform da linha e, na troca de
 * etapa, os atributos. Medidas só no ResizeObserver.
 */

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** O degradê no topo da conversa (rem; --space-64 no componente). */
const FADE = 4;

export function setupMessageToScreen(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>('[data-m2s-stage]');
  const log = root.querySelector<HTMLElement>('[data-m2s-log]');
  const list = root.querySelector<HTMLElement>('[data-m2s-list]');
  const fill = root.querySelector<HTMLElement>('[data-m2s-fill]');
  const steps = [...root.querySelectorAll<HTMLElement>('[data-m2s-step]')];
  const screens = [...root.querySelectorAll<HTMLElement>('[data-m2s-screen]')];
  const agents = [...root.querySelectorAll<HTMLElement>('[data-m2s-agent]')];
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-m2s-go]')];
  if (!stage || !log || !list || !fill || !steps.length) return;

  const wide = window.matchMedia('(min-width: 75rem)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const count = steps.length;
  let current = -1;
  let visible = false;
  let top = 0;
  let travel = 0;
  let frame = 0;

  // A altura da tela do CSS (100svh): não muda com a barra de endereço do celular.
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;block-size:var(--screen-height)';
  stage.append(probe);

  /** O vídeo de uma etapa: do começo quando ela chega, parado fora dela. */
  const videos = screens.flatMap((screen, index) => {
    const video = screen.querySelector<HTMLVideoElement>('[data-m2s-video]');
    if (!video) return [];
    const name = video.getAttribute('aria-label') ?? '';
    let paused = false; // pela pessoa
    let shown = false;
    const label = () => {
      const state = video.paused ? video.dataset.labelPaused : video.dataset.labelPlaying;
      video.setAttribute('aria-label', `${name} ${state ?? ''}`);
    };
    const update = () => {
      video.hidden = reduce.matches;
      if (index === current && visible && !paused && !reduce.matches) {
        if (!video.src) video.src = video.dataset.src ?? '';
        void video.play().catch(() => undefined);
      } else video.pause();
    };
    const toggle = () => {
      paused = !video.paused;
      update();
    };
    video.tabIndex = 0;
    video.setAttribute('role', 'button');
    video.addEventListener('playing', () => (video.dataset.started = ''), { once: true });
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    video.addEventListener('click', toggle);
    video.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      toggle();
    });
    label();
    const restart = () => {
      const on = index === current;
      if (on && !shown) {
        paused = false;
        if (video.src) video.currentTime = 0;
      }
      shown = on;
      update();
    };
    return [{ update, restart }];
  });

  /** No desktop, a etapa atual encosta no pé da conversa. */
  const place = () => {
    const step = steps[current];
    if (!step) return;
    const y = wide.matches ? log.clientHeight - (step.offsetTop + step.offsetHeight) : 0;
    list.style.transform = y ? `translate3d(0, ${Math.round(y)}px, 0)` : '';
  };

  const show = (index: number) => {
    if (index === current) return;
    current = index;
    steps.forEach((step, i) => {
      step.toggleAttribute('data-current', i === index);
      step.toggleAttribute('data-past', i < index);
    });
    agents.forEach((agent, i) => {
      agent.toggleAttribute('data-current', i === index);
      agent.toggleAttribute('data-reached', i < index);
    });
    buttons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    screens.forEach((screen, i) => {
      screen.toggleAttribute('data-on', i <= index);
      screen.toggleAttribute('inert', i !== index);
    });
    videos.forEach((video) => video.restart());
    place();
  };

  const line = (progress: number) => {
    fill.style.transform = `scaleX(${clamp((progress * count) / (count - 1), 0, 1).toFixed(4)})`;
  };

  const update = () => {
    frame = 0;
    if (!travel) return;
    const progress = clamp((top - root.getBoundingClientRect().top) / travel, 0, 1);
    line(progress);
    show(Math.min(count - 1, Math.floor(progress * count)));
  };
  const request = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  const measure = () => {
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const header =
      rem * Number.parseFloat(getComputedStyle(root).getPropertyValue('--header-height'));
    const screen = probe.offsetHeight;
    // No desktop, a conversa tem ao menos a altura da maior etapa, abaixo do degradê do
    // topo (4rem): numa janela baixa, nenhuma mensagem é cortada.
    log.style.minBlockSize = '';
    if (wide.matches) {
      const tallest = Math.max(...steps.map((step) => step.offsetHeight)) + FADE * rem;
      if (tallest > log.clientHeight) log.style.minBlockSize = `${Math.ceil(tallest)}px`;
    }
    const height = stage.offsetHeight;
    // Preso só quando o bloco inteiro cabe na tela.
    const pinned = !reduce.matches && height + header <= screen;
    root.toggleAttribute('data-pinned', pinned);
    if (pinned) {
      root.style.setProperty('--m2s-height', `${height}px`);
      top = Math.max(header, (screen - height) / 2);
      travel = root.offsetHeight - height;
      update();
    } else {
      travel = 0;
      show(Math.max(0, current));
      line(current / count);
    }
    place();
  };

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (!travel) {
        show(index);
        line(index / count);
        return;
      }
      const start = root.getBoundingClientRect().top + window.scrollY - top;
      window.scrollTo({ top: start + ((index + 0.5) / count) * travel, behavior: 'smooth' });
    });
  });

  root.dataset.ready = '';
  show(0);
  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(stage);
  window.addEventListener('resize', measure, { passive: true });
  reduce.addEventListener('change', () => {
    measure();
    videos.forEach((video) => video.update());
  });

  new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      videos.forEach((video) => video.update());
    },
    { threshold: 0.3 },
  ).observe(stage);

  new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        // As telas de baixo não carregariam sozinhas: estão recortadas.
        root.querySelectorAll('img').forEach((image) => (image.loading = 'eager'));
        window.addEventListener('scroll', request, { passive: true });
        request();
      } else window.removeEventListener('scroll', request);
    },
    { rootMargin: '50% 0px' },
  ).observe(root);
}
