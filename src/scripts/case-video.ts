/*
 * Vídeos da página de case (CaseMedia.astro, etapa 5a). Cada [data-case-video]
 * é um MP4 sem som, em loop, sem src e com preload="none": a URL fica em
 * data-src e nada do vídeo baixa antes do poster.
 *
 * Carregamento (D248): quando o vídeo chega perto da tela (uma tela de
 * distância), o script espera o poster decodificar (a imagem de capa:
 * .case-media__still no stillPoster, o poster do <video> nos outros) e só então
 * põe o src. Assim o poster aparece primeiro e o vídeo baixa depois. Na
 * abertura, espera também a página carregar e o poster ser pintado: sem isso, o
 * primeiro quadro do vídeo às vezes aparecia antes da capa e atrasava o LCP. Com
 * movimento reduzido (D60), o src entra com preload="none" (só baixa se a
 * pessoa der play) e, sem controles, nem isso: o vídeo não toca.
 *
 * Reprodução: na tela (metade visível), toca; fora dela, para. Se a pessoa
 * pausar, ele fica pausado até ela dar play de novo. A troca do poster pelo
 * vídeo não dá salto: o poster do <video> fica até o primeiro quadro; o still
 * (stillPoster) some com um fade quando o vídeo começa a tocar (data-playing).
 *
 * data-label-playing / data-label-paused (controls: false): sem a barra de
 * controles, um <button> transparente por cima do vídeo (.case-media__toggle)
 * pausa e retoma com o clique, o toque, Enter ou espaço. O nome acessível dele
 * é o nome curto do vídeo + o estado atual e a ação ("Tocando. Clique… para
 * pausar" / "Pausado… para reproduzir"), e muda ao tocar e pausar. A descrição
 * longa fica em aria-describedby, também no botão, e o vídeo sai da leitura
 * (aria-hidden) para não ser anunciado duas vezes. Sem JavaScript,
 * nada disso: só o poster (e, com barra, a cópia do <noscript>).
 *
 * data-still-poster (5c, stillPoster): o poster só com movimento reduzido, posto
 * aqui no <video> (o primeiro quadro do vídeo é outra cena; com o poster
 * sempre, a imagem trocaria ao tocar).
 */

/** Espera no máximo isto pelo poster; se demorar (ou falhar), o vídeo segue. */
const POSTER_TIMEOUT = 2500;

function decodePoster(video: HTMLVideoElement): Promise<void> {
  const still = video.parentElement?.querySelector<HTMLImageElement>('.case-media__still');
  const url = still?.currentSrc || still?.src || video.poster;
  if (!url) return Promise.resolve();
  let image: HTMLImageElement;
  if (still && still.complete && still.naturalWidth > 0) image = still;
  else {
    image = new Image();
    image.src = url;
  }
  const decoded = image.decode().catch(() => undefined);
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, POSTER_TIMEOUT));
  return Promise.race([decoded, timeout]);
}

/** A página carregada e o que já está nela pintado (dois quadros). */
function pagePainted(): Promise<void> {
  return new Promise((resolve) => {
    const frames = () => requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    if (document.readyState === 'complete') frames();
    else window.addEventListener('load', frames, { once: true });
  });
}

export function setupCaseVideos(root: ParentNode = document): void {
  const videos = root.querySelectorAll<HTMLVideoElement>('video[data-case-video]');
  if (videos.length === 0) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = new WeakMap<
    HTMLVideoElement,
    {
      visible: boolean;
      userPaused: boolean;
      autoPause: boolean;
      autoPlay: boolean;
      ready: boolean;
    }
  >();

  /** Põe o src (uma vez só). preload "auto" para tocar já; "none" só baixa ao dar play. */
  const attach = (video: HTMLVideoElement, preload: 'auto' | 'none') => {
    if (video.getAttribute('src')) return;
    const src = video.dataset.src;
    if (!src) return;
    video.preload = preload;
    video.src = src;
  };

  const update = (video: HTMLVideoElement) => {
    const s = state.get(video);
    if (!s) return;
    const still = video.dataset.stillPoster;
    if (still && reduce.matches && video.paused && !video.poster) video.poster = still;
    if (!s.ready) return; // o poster ainda não decodificou: o vídeo espera
    if (s.visible && !reduce.matches && !s.userPaused) {
      attach(video, 'auto');
      if (!video.paused) return;
      s.autoPlay = true;
      video.play().catch(() => {
        s.autoPlay = false; // o navegador recusou (economia de dados): fica no poster
      });
    } else if (!video.paused) {
      s.autoPause = true;
      video.pause();
    }
  };

  // Perto da tela: poster primeiro, depois o src.
  const near = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const video = entry.target as HTMLVideoElement;
        near.unobserve(video);
        const s = state.get(video);
        if (!s) continue;
        void Promise.all([decodePoster(video), pagePainted()]).then(() => {
          s.ready = true;
          // Sem movimento reduzido: o src entra já (o vídeo começa quando estiver na tela).
          // Com movimento reduzido: só com controles (a pessoa pode dar play), sem baixar.
          if (!reduce.matches) attach(video, 'auto');
          else if (video.controls) attach(video, 'none');
          update(video);
        });
      }
    },
    { rootMargin: '100% 0px' },
  );

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        const s = state.get(video);
        if (!s) continue;
        s.visible = entry.isIntersecting;
        update(video);
      }
    },
    { threshold: 0.5 },
  );

  for (const video of videos) {
    const s = {
      visible: false,
      userPaused: false,
      autoPause: false,
      autoPlay: false,
      ready: false,
    };
    state.set(video, s);
    const plate = video.parentElement;
    const shortLabel = video.getAttribute('aria-label') ?? '';
    const labelPlaying = video.dataset.labelPlaying;
    const labelPaused = video.dataset.labelPaused;
    const toggleMode = Boolean(labelPlaying && labelPaused);

    const button = toggleMode ? document.createElement('button') : null;

    /** Nome acessível do botão do vídeo sem barra: nome curto + estado e ação. */
    const syncLabel = () => {
      button?.setAttribute(
        'aria-label',
        `${shortLabel}. ${video.paused ? labelPaused : labelPlaying}`,
      );
    };

    video.addEventListener('pause', () => {
      if (s.autoPause) s.autoPause = false;
      else if (!video.ended) s.userPaused = true;
      syncLabel();
    });
    video.addEventListener('play', () => {
      if (s.autoPlay) s.autoPlay = false;
      else s.userPaused = false;
      syncLabel();
    });
    // Primeiro quadro na tela: o still (stillPoster) pode sumir, sem salto.
    video.addEventListener('playing', () => plate?.setAttribute('data-playing', ''));
    near.observe(video);
    observer.observe(video);

    if (button) {
      button.type = 'button';
      button.className = 'case-media__toggle';
      const description = video.getAttribute('aria-describedby');
      if (description) button.setAttribute('aria-describedby', description);
      video.setAttribute('aria-hidden', 'true');
      syncLabel();
      plate?.append(button);
      button.addEventListener('click', () => {
        if (video.paused) {
          attach(video, 'auto'); // ainda sem src (movimento reduzido, ou antes do poster)
          video.play().catch(() => undefined);
        } else video.pause();
      });
    }
  }

  reduce.addEventListener('change', () => {
    for (const video of videos) {
      const s = state.get(video);
      // Saiu do movimento reduzido com o vídeo ainda sem src: entra agora.
      if (s?.ready && !reduce.matches) attach(video, 'auto');
      update(video);
    }
  });
}
