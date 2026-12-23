// @ts-check
/**
 * Manifesto de mídia: tudo o que o site usa da pasta-raiz do portfólio
 * (../assets e ../refs) passa por aqui, e só por aqui.
 *
 * - `src` é relativo à pasta-raiz do portfólio (a pasta acima de www/).
 * - `out` é relativo a www/.
 * - kind 'svg': copia o SVG; com `currentColor`, as cores fixas viram
 *   currentColor e o CSS passa a controlar a cor.
 * - kind 'ico': gera um favicon.ico com os tamanhos pedidos, para navegadores
 *   que procuram /favicon.ico mesmo com o SVG declarado.
 * - kind 'image': redimensiona (nunca amplia) e converte com sharp, sem metadados.
 *   Imagens em src/assets/ ainda passam pelo Astro no build, que gera AVIF/WebP
 *   nos tamanhos certos; aqui guardamos só um original limpo e leve.
 * - kind 'og': imagem de compartilhamento 1200x630 (D41): a capa (src) cabe inteira,
 *   centralizada sobre #111111, sem ampliar. format 'jpeg' ou 'png'. bleed: sem a margem de
 *   48px, para uma arte que já é 1200x630 (a da home, D244, e as dos cases, D269).
 * - kind 'video': MP4 H.264 sem áudio (yuv420p, +faststart) com ffmpeg-static, na
 *   largura `width` e qualidade `crf` (menor = melhor), mais um poster .webp em
 *   src/assets/ tirado do segundo `posterAt`. Só recodifica se algo mudou.
 * - kind 'copy': copia o arquivo como está (PDF, por exemplo), sem conversão.
 *   `src` e `out` precisam ter a mesma extensão.
 *
 * - kind 'lottie': .lottie (zip) vira pasta com data.json minificado + imagens WebP, em
 *   public/. `displayWidth` = largura máxima em px em que aparece (as imagens ficam em até 2x);
 *   `still` = quadro estático do movimento reduzido (D60), anotado em src/assets/lottie-info.json.
 *   Efeitos (sombra, desfoque) saem porque o lottie_light não os desenha.
 *
 * - kind 'frame': um quadro (o segundo `at`) de um MP4 ou GIF, em WebP em src/assets/, na
 *   largura `width` (sem ampliar). Uso: o poster de um Lottie (o quadro `still` do
 *   movimento reduzido, tirado do MP4 equivalente), mostrado sem JavaScript e até o
 *   Lottie desenhar (CaseLottie, etapa 5c). `matte`: o preto ligado à borda vira
 *   transparente (o MP4 de um Lottie sem fundo sai sobre preto; os componentes do Klubi).
 *
 * - kind 'colors': trilha de cores do fundo de um vídeo por progresso (0–1), em JSON em src/assets/:
 *   { frames, colors: ["#rrggbb", …] } com `samples` cores; a cor i vale para o progresso i/(samples-1).
 *   Cada cor é a média das bordas esquerda e direita da tela (meio da altura) no quadro do GIF/MP4
 *   (ffmpeg-static), reamostrada linearmente pelo progresso, não pelo tempo.
 *
 * O script confere o manifesto antes de gravar (kind, formato, extensão de
 * `out`, pastas e itens repetidos), e o `npm run build` confere os tipos abaixo.
 * `src` fica sempre em assets/ ou refs/; `out`, em public/ ou src/assets/.
 *
 * Cada nova etapa acrescenta o que for usar. Os ajustes de assets que ficam
 * para o fim do projeto estão na seção 10 do PLANO.md.
 *
 * @typedef {{ kind: 'svg', src: string, out: string, currentColor?: boolean }} SvgJob
 * @typedef {{ kind: 'ico', src: string, out: string, sizes: number[] }} IcoJob
 * @typedef {{ kind: 'image', src: string, out: string, width: number, format: 'webp' | 'png' | 'jpeg', quality?: number }} ImageJob
 * @typedef {{ kind: 'copy', src: string, out: string }} CopyJob
 * @typedef {{ kind: 'og', src: string, out: string, format: 'jpeg' | 'png', bleed?: boolean }} OgJob
 * @typedef {{ kind: 'video', src: string, out: string, poster: string, width: number, crf: number, posterAt: number }} VideoJob
 * @typedef {{ kind: 'lottie', src: string, out: string, displayWidth: number, still: number }} LottieJob
 * @typedef {{ kind: 'frame', src: string, out: string, at: number, width: number, matte?: boolean }} FrameJob
 * @typedef {{ kind: 'colors', src: string, out: string, samples: number }} ColorsJob
 * @typedef {SvgJob | IcoJob | ImageJob | CopyJob | OgJob | VideoJob | LottieJob | FrameJob | ColorsJob} MediaJob
 */

/** @type {MediaJob[]} */
const jobs = [
  // Marca
  {
    kind: 'svg',
    src: 'assets/logos/logo.svg',
    out: 'src/assets/brand/logo.svg',
    currentColor: true,
  },
  { kind: 'svg', src: 'refs/webclip.svg', out: 'public/favicon.svg' },
  { kind: 'ico', src: 'refs/webclip.svg', out: 'public/favicon.ico', sizes: [16, 32, 48] },
  {
    kind: 'image',
    src: 'refs/webclip.svg',
    out: 'public/apple-touch-icon.png',
    width: 180,
    format: 'png',
  },

  // Foto do Sobre (D19: a mesma da presentation)
  {
    kind: 'image',
    src: 'assets/fotos/original/nathan-04-preta-meio-corpo.png',
    out: 'src/assets/fotos/nathan-04-preta-meio-corpo.webp',
    width: 2048,
    format: 'webp',
  },

  // Capas dos cases para a timeline: quadradas, 2400x2400 (D269)
  {
    kind: 'image',
    src: 'assets/cases/klubi/klubi-capa-timeline.png',
    out: 'src/assets/cases/klubi/capa.webp',
    width: 2400,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/suitcase-capa-timeline.png',
    out: 'src/assets/cases/suitcase/capa.webp',
    width: 2400,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/tc-navegacao-capa-timeline.png',
    out: 'src/assets/cases/tc-navegacao/capa.webp',
    width: 2400,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/kenoby-capa-timeline.png',
    out: 'src/assets/cases/kenoby/capa.webp',
    width: 2400,
    format: 'webp',
  },

  // Case Suitcase (etapa 5a): 01 a 18, PNG como fonte; texto pequeno pede qualidade 88
  {
    kind: 'image',
    src: 'assets/cases/suitcase/01-suitcase-structure-team.png',
    out: 'src/assets/cases/suitcase/01-suitcase-structure-team.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/02-suitcase-clusters-design.png',
    out: 'src/assets/cases/suitcase/02-suitcase-clusters-design.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/03-suitcase-clusters-tecnologia.png',
    out: 'src/assets/cases/suitcase/03-suitcase-clusters-tecnologia.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/04-suitcase-clusters-documentation.png',
    out: 'src/assets/cases/suitcase/04-suitcase-clusters-documentation.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/05-suitcase-clusters-priorization.png',
    out: 'src/assets/cases/suitcase/05-suitcase-clusters-priorization.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/06-suitcase-monitoring-databases.png',
    out: 'src/assets/cases/suitcase/06-suitcase-monitoring-databases.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/07-suitcase-structure-doc-coda.png',
    out: 'src/assets/cases/suitcase/07-suitcase-structure-doc-coda.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/08-suitcase-structure-proccess.png',
    out: 'src/assets/cases/suitcase/08-suitcase-structure-proccess.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/09-suitcase-structure-files.png',
    out: 'src/assets/cases/suitcase/09-suitcase-structure-files.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/10-suitcase-structure-libraries.png',
    out: 'src/assets/cases/suitcase/10-suitcase-structure-libraries.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/11-suitcase-deliverables-playbooks.png',
    out: 'src/assets/cases/suitcase/11-suitcase-deliverables-playbooks.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/12-suitcase-deliverables-roadmap.png',
    out: 'src/assets/cases/suitcase/12-suitcase-deliverables-roadmap.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/13-suitcase-deliverables-tokens.png',
    out: 'src/assets/cases/suitcase/13-suitcase-deliverables-tokens.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/14-suitcase-deliverables-doc.png',
    out: 'src/assets/cases/suitcase/14-suitcase-deliverables-doc.webp',
    width: 2880,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/15-suitcase-improvements-releases.png',
    out: 'src/assets/cases/suitcase/15-suitcase-improvements-releases.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/16-suitcase-improvements-moscow.png',
    out: 'src/assets/cases/suitcase/16-suitcase-improvements-moscow.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/17-suitcase-improvements-research.jpg',
    out: 'src/assets/cases/suitcase/17-suitcase-improvements-research.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/suitcase/18-suitcase-improvements-library.png',
    out: 'src/assets/cases/suitcase/18-suitcase-improvements-library.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  // Prévia de link da home (D244): a arte pronta de refs/, 1200x630 inteira
  {
    kind: 'og',
    src: 'refs/seo-graphImage.png',
    out: 'public/og/home.jpg',
    format: 'jpeg',
    bleed: true,
  },

  // Prévia de link do case Suitcase (D41, D269): arte própria, 1200x630 inteira
  {
    kind: 'og',
    src: 'assets/cases/suitcase/suitcase-capa-og.png',
    out: 'public/og/case-suitcase.jpg',
    format: 'jpeg',
    bleed: true,
  },

  // Case Navegação TC (etapa 5b): 01 a 15; o GIF 16 não vai (D198)
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/01-tc-prototype-cover.png',
    out: 'src/assets/cases/tc-navegacao/01-tc-prototype-cover.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/02-tc-analysingContext-typesONavigation.png',
    out: 'src/assets/cases/tc-navegacao/02-tc-analysingContext-typesONavigation.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/03-tc-understandingProblems-userBehavior.png',
    out: 'src/assets/cases/tc-navegacao/03-tc-understandingProblems-userBehavior.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/04-understandingProblems-usability.png',
    out: 'src/assets/cases/tc-navegacao/04-understandingProblems-usability.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/05-tc-firstFlow-menuContent.png',
    out: 'src/assets/cases/tc-navegacao/05-tc-firstFlow-menuContent.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/06-tc-firstFlow-protoCover.png',
    out: 'src/assets/cases/tc-navegacao/06-tc-firstFlow-protoCover.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/07-tc-validate-highlightsCover.png',
    out: 'src/assets/cases/tc-navegacao/07-tc-validate-highlightsCover.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/08-tc-prototype-stage1.png',
    out: 'src/assets/cases/tc-navegacao/08-tc-prototype-stage1.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/09-tc-prototype-stage2.png',
    out: 'src/assets/cases/tc-navegacao/09-tc-prototype-stage2.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/10-tc-prototype-stage3.png',
    out: 'src/assets/cases/tc-navegacao/10-tc-prototype-stage3.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/11-tc-prototype-final_intro.png',
    out: 'src/assets/cases/tc-navegacao/11-tc-prototype-final_intro.webp',
    width: 2880,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/12-tc-prototype-final_step1.png',
    out: 'src/assets/cases/tc-navegacao/12-tc-prototype-final_step1.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/13-tc-prototype-final_step2.png',
    out: 'src/assets/cases/tc-navegacao/13-tc-prototype-final_step2.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/14-tc-prototype-final_step3.png',
    out: 'src/assets/cases/tc-navegacao/14-tc-prototype-final_step3.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/tc-navegacao/15-tc-prototype-final_step4.png',
    out: 'src/assets/cases/tc-navegacao/15-tc-prototype-final_step4.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  // Vídeo do protótipo TC (D198): MP4 sem áudio + poster
  {
    kind: 'video',
    src: 'assets/cases/tc-navegacao/tc-prototype_doc.mp4',
    out: 'public/media/tc-navegacao/prototipo.mp4',
    poster: 'src/assets/cases/tc-navegacao/prototipo-poster.webp',
    width: 1440,
    crf: 26,
    posterAt: 1,
  },
  // Prévia de link do case Navegação TC (D41)
  {
    kind: 'og',
    src: 'assets/cases/tc-navegacao/tc-navegacao-capa-og.png',
    out: 'public/og/case-tc-navegacao.jpg',
    format: 'jpeg',
    bleed: true,
  },
  // Case Testes psicométricos Kenoby (etapa 5b): 01 a 21
  {
    kind: 'image',
    src: 'assets/cases/kenoby/01-kenoby-intro.png',
    out: 'src/assets/cases/kenoby/01-kenoby-intro.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/02-kenoby-motivation.png',
    out: 'src/assets/cases/kenoby/02-kenoby-motivation.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/03-kenoby-aprendizados_oportunidades.png',
    out: 'src/assets/cases/kenoby/03-kenoby-aprendizados_oportunidades.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/04-kenoby-feedbacks_xpcdd.png',
    out: 'src/assets/cases/kenoby/04-kenoby-feedbacks_xpcdd.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/05-kenoby-posts_linkedin.png',
    out: 'src/assets/cases/kenoby/05-kenoby-posts_linkedin.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/06-kenoby-highlights_pesquisa.png',
    out: 'src/assets/cases/kenoby/06-kenoby-highlights_pesquisa.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/07-kenoby-hipoteses-cropped.png',
    out: 'src/assets/cases/kenoby/07-kenoby-hipoteses-cropped.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/08-kenoby-firstFlow.png',
    out: 'src/assets/cases/kenoby/08-kenoby-firstFlow.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/09-kenoby-impactos_devolutiva.png',
    out: 'src/assets/cases/kenoby/09-kenoby-impactos_devolutiva.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/10-kenoby-benchmark.png',
    out: 'src/assets/cases/kenoby/10-kenoby-benchmark.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/11-kenoby-validate-01.png',
    out: 'src/assets/cases/kenoby/11-kenoby-validate-01.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/12-kenoby-validate-02.png',
    out: 'src/assets/cases/kenoby/12-kenoby-validate-02.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/13-kenoby-prototype.png',
    out: 'src/assets/cases/kenoby/13-kenoby-prototype.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/14-kenoby-prototype-journey.png',
    out: 'src/assets/cases/kenoby/14-kenoby-prototype-journey.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/15-kenoby-prototype-feedbacks.png',
    out: 'src/assets/cases/kenoby/15-kenoby-prototype-feedbacks.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/16-kenoby-prototype-devolutiva.png',
    out: 'src/assets/cases/kenoby/16-kenoby-prototype-devolutiva.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/17-01-home.png',
    out: 'src/assets/cases/kenoby/17-01-home.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/18-05-test-feedback.png',
    out: 'src/assets/cases/kenoby/18-05-test-feedback.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/19-08-test.png',
    out: 'src/assets/cases/kenoby/19-08-test.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/20-07-test-feedback.png',
    out: 'src/assets/cases/kenoby/20-07-test-feedback.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  {
    kind: 'image',
    src: 'assets/cases/kenoby/21-10-end.png',
    out: 'src/assets/cases/kenoby/21-10-end.webp',
    width: 2400,
    format: 'webp',
    quality: 88,
  },
  // Prévia de link do case Kenoby (D41)
  {
    kind: 'og',
    src: 'assets/cases/kenoby/kenoby-capa-og.png',
    out: 'public/og/case-kenoby.jpg',
    format: 'jpeg',
    bleed: true,
  },

  // Case App nativo Klubi (etapa 5c)
  // Como era antes: 7 telas do app antigo (a 640px cabem em 2x de 320px)
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-01.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-01.webp',
    width: 640,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-02.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-02.webp',
    width: 640,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-03.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-03.webp',
    width: 640,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-04.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-04.webp',
    width: 640,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-05.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-05.webp',
    width: 640,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-06.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-06.webp',
    width: 640,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/old-app-screens/old-app-07.png',
    out: 'src/assets/cases/klubi/app-antigo/old-app-07.webp',
    width: 640,
    format: 'webp',
  },
  // Telas PNG do app novo para os tickers de Lançar e Vitrine (chat.png repete a TelaKris e fica de fora)
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/indicate-with-balance@2x.png',
    out: 'src/assets/cases/klubi/telas-novas/indicate-with-balance.webp',
    width: 824,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/clube-shop.png',
    out: 'src/assets/cases/klubi/telas-novas/clube-shop.webp',
    width: 824,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/fixed-bid.png',
    out: 'src/assets/cases/klubi/telas-novas/fixed-bid.webp',
    width: 824,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/consortium.png',
    out: 'src/assets/cases/klubi/telas-novas/consortium.webp',
    width: 824,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/consortium-plan-details.png',
    out: 'src/assets/cases/klubi/telas-novas/consortium-plan-details.webp',
    width: 824,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/simulate-insurance-celular-plan-settings.png',
    out: 'src/assets/cases/klubi/telas-novas/simulate-insurance-celular-plan-settings.webp',
    width: 824,
    format: 'webp',
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/new-app-screens/simulate-insurance-celular-credit-card-number-validated.png',
    out: 'src/assets/cases/klubi/telas-novas/simulate-insurance-celular-credit-card-number-validated.webp',
    width: 824,
    format: 'webp',
  },
  // Lotties (fonte única: Klubi-assets; o resto vem da raiz do case e de new-app-screens).
  // Telas das seções 5 (Lançar) e 6 (Vitrine) e o vídeo da lacuna. Tela de login
  // (TelaBoasVindas), entrega welcome-home, tela-lance e os 15
  // componentes animados não entram no site e foram retirados do manifesto.
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/Simulação de consórcio · fluxo completo.lottie',
    out: 'public/media/klubi/lottie/simulacao-consorcio/data.json',
    displayWidth: 400,
    still: 300,
  },
  // Vídeo por scroll (logo abaixo da ficha técnica): splash → walkthrough → blank.
  // Versão "progress-fix": a barra de progresso interna anima por retângulo (sem máscara),
  // sem diferença visual e mais leve de desenhar a cada quadro do scroll.
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/klubi-sequencia-completa-progress-fix.lottie',
    out: 'public/media/klubi/lottie/sequencia-scroll/data.json',
    displayWidth: 460,
    still: 632,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/new-app-screens/walkthrough.lottie',
    out: 'public/media/klubi/lottie/walkthrough/data.json',
    displayWidth: 320,
    still: 108,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/new-app-screens/onboarding.lottie',
    out: 'public/media/klubi/lottie/onboarding/data.json',
    displayWidth: 320,
    still: 60,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/Klubi-assets/Lottie-telas/TelaHome.lottie',
    out: 'public/media/klubi/lottie/tela-home/data.json',
    displayWidth: 320,
    still: 150,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/Klubi-assets/Lottie-telas/TelaClube.lottie',
    out: 'public/media/klubi/lottie/tela-clube/data.json',
    displayWidth: 320,
    still: 144,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/Klubi-assets/Lottie-telas/TelaPagamentos.lottie',
    out: 'public/media/klubi/lottie/tela-pagamentos/data.json',
    displayWidth: 320,
    still: 99,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/Klubi-assets/Lottie-telas/TelaKris.lottie',
    out: 'public/media/klubi/lottie/tela-kris/data.json',
    displayWidth: 320,
    still: 105,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/Klubi-assets/Lottie-telas/TelaPlano.lottie',
    out: 'public/media/klubi/lottie/tela-plano/data.json',
    displayWidth: 320,
    still: 24,
  },
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/new-app-screens/pre-rescue-send-document-proof-address.lottie',
    out: 'public/media/klubi/lottie/documentos/data.json',
    displayWidth: 320,
    still: 210,
  },
  // 8ª tela da Vitrine, como no portfólio antigo: checkout do resgate de crédito,
  // do código Pix à confirmação. Sem MP4/GIF de origem: sem poster.
  {
    kind: 'lottie',
    src: 'assets/cases/klubi/new-app-screens/credit-rescue-checkout-success.lottie',
    out: 'public/media/klubi/lottie/resgate-pix/data.json',
    displayWidth: 320,
    still: 618,
  },
  // Posters dos Lotties: o quadro `still` de cada um, tirado do MP4 (ou GIF) equivalente.
  // Sem JavaScript, com movimento reduzido e até o Lottie desenhar.
  // documentos não tem MP4 nem GIF de origem: sem poster (pendência).
  // Os quadros de walkthrough e onboarding vêm das sequências completas (GIF), que têm
  // o mesmo conteúdo; a posição exata do `still` no Lottie é aproximada.
  {
    kind: 'frame',
    src: 'assets/cases/klubi/Simulação de consórcio · fluxo completo.mp4',
    out: 'src/assets/cases/klubi/lottie/simulacao-consorcio.webp',
    at: 5,
    width: 800,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/splash → walkthrough → blank · sequência completa.gif',
    out: 'src/assets/cases/klubi/lottie/sequencia-scroll.webp',
    at: 9.5,
    width: 824,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/splash → walkthrough → blank · sequência completa.gif',
    out: 'src/assets/cases/klubi/lottie/walkthrough.webp',
    at: 6,
    width: 640,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/welcome → onboarding → home · sequência completa.gif',
    out: 'src/assets/cases/klubi/lottie/onboarding.webp',
    at: 8.4,
    width: 640,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/Klubi-assets/Videos-telas/TelaClube.mp4',
    out: 'src/assets/cases/klubi/lottie/tela-clube.webp',
    at: 4.8,
    width: 640,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/Klubi-assets/Videos-telas/TelaHome.mp4',
    out: 'src/assets/cases/klubi/lottie/tela-home.webp',
    at: 5,
    width: 640,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/Klubi-assets/Videos-telas/TelaKris.mp4',
    out: 'src/assets/cases/klubi/lottie/tela-kris.webp',
    at: 3.5,
    width: 640,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/Klubi-assets/Videos-telas/TelaPagamentos.mp4',
    out: 'src/assets/cases/klubi/lottie/tela-pagamentos.webp',
    at: 3.3,
    width: 640,
  },
  {
    kind: 'frame',
    src: 'assets/cases/klubi/Klubi-assets/Videos-telas/TelaPlano.mp4',
    out: 'src/assets/cases/klubi/lottie/tela-plano.webp',
    at: 0.8,
    width: 640,
  },
  // Capa animada do topo: MP4 (o Lottie, de 4096x2344, tem ~1.900 camadas e 6,4 MB de JSON
  // para o renderizador SVG). Poster: quadro com a composição completa.
  {
    kind: 'video',
    src: 'assets/cases/klubi/Klubi-assets/Cover/klubi-cover-animado.mp4',
    out: 'public/media/klubi/capa-animada.mp4',
    poster: 'src/assets/cases/klubi/capa-animada-poster.webp',
    width: 1920,
    crf: 28,
    posterAt: 12,
  },
  // Vídeo por scroll: trilha de cores do fundo (borda lateral da tela) por progresso 0–1.
  {
    kind: 'colors',
    src: 'assets/cases/klubi/splash → walkthrough → blank · sequência completa.gif',
    out: 'src/assets/klubi-scroll-colors.json',
    samples: 101,
  },
  // Olhar para dentro: os dois fluxos anteriores, largura de origem
  {
    kind: 'image',
    src: 'assets/cases/klubi/start-user-flow.png',
    out: 'src/assets/cases/klubi/start-user-flow.webp',
    width: 4000,
    format: 'webp',
    quality: 85,
  },
  {
    kind: 'image',
    src: 'assets/cases/klubi/end-user-flow.png',
    out: 'src/assets/cases/klubi/end-user-flow.webp',
    width: 4000,
    format: 'webp',
    quality: 85,
  },
  // Prévia de link do case Klubi (D41)
  {
    kind: 'og',
    src: 'assets/cases/klubi/klubi-capa-og.png',
    out: 'public/og/case-klubi.jpg',
    format: 'jpeg',
    bleed: true,
  },

  // Prévia de link de "Como este portfólio foi feito" (D313): uma arte para os dois idiomas
  {
    kind: 'og',
    src: 'assets/cases/making-of/making-of-capa-og.png',
    out: 'public/og/case-processo.jpg',
    format: 'jpeg',
    bleed: true,
  },

  // Currículo em PDF, um por idioma (D29): copiado como está
  {
    kind: 'copy',
    src: 'assets/curriculo/Nathan Santos · Currículo · nathansantos.design (PT).pdf',
    out: 'public/curriculo/nathan-santos-curriculo-pt.pdf',
  },
  {
    kind: 'copy',
    src: 'assets/curriculo/Nathan Santos · Currículo · nathansantos.design (EN).pdf',
    out: 'public/curriculo/nathan-santos-curriculo-en.pdf',
  },
];

export default jobs;
