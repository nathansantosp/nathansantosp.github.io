/**
 * Idiomas do site. PT é o padrão e fica na raiz (/); EN fica em /en/ (etapa 6).
 * Aqui ficam só os textos de interface. O conteúdo das seções fica em
 * src/data/home.ts e o dos cases em src/data/cases/, os dois por idioma.
 */
export const locales = ['pt', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'pt';

/** Valor do atributo lang e do hreflang de cada idioma. */
export const htmlLang: Record<Locale, string> = {
  pt: 'pt-BR',
  en: 'en',
};

/**
 * D240: chave do localStorage com a escolha manual no PT/EN (LangToggle). Com
 * ela guardada, a home em PT não redireciona mais (Base.astro, langRedirect).
 */
export const LANG_STORAGE_KEY = 'lang';

const pt = {
  'site.title': 'Nathan Santos · Senior Product Designer',
  'site.description':
    'Senior Product Designer em São Paulo. Há 10+ anos resolvo problemáticas e transformo complexidade em clareza, em fintech, traveltech, HR tech e ecommerce.',
  'lang.label': 'Idioma',
  'lang.other': 'English',
  'lang.pt': 'Português',
  'lang.en': 'English',
  'theme.light': 'Mudar para o tema claro',
  'theme.dark': 'Mudar para o tema escuro',
  'nav.label': 'Principal',
  'nav.cases': 'Cases',
  'nav.about': 'Sobre',
  'logo.home': 'Nathan Santos, página inicial',
  'email.copied': 'Copiado!',
  'email.announce': 'E-mail copiado',
  'skip.main': 'Ir para o conteúdo',
  // D189: botão de voltar ao topo (ScrollTop), no tablet e no celular.
  'scroll.top': 'Voltar ao topo',
  'link.external': 'abre em nova aba',
  'cases.view': 'Ver case',
  'cases.soon': 'Case em breve',
  // D302: tag das linhas sem case, na trajetória consolidada.
  'cases.soonTag': 'Em breve',
  'cases.stack': 'Trajetória',
  'cases.compare': 'Comparar capa e raio-x',
  'cases.compareValue': '{value}% em raio-x',
  'caseNav.label': 'Outros cases',
  'caseNav.prev': 'Anterior',
  'caseNav.next': 'Próximo',
  'process.label': 'Sobre este portfólio',
  'process.meta': 'Veja também',
  'process.title': 'Como este portfólio foi feito',
  'case.impact': 'Impacto',
  'case.context': 'Contexto e desafio',
  'case.facts': 'Ficha técnica',
  'case.facts.company': 'Empresa',
  'case.facts.role': 'Papel',
  'case.facts.team': 'Time',
  'case.facts.period': 'Quando',
  // D162: nome do índice fixo das seções do case (CaseIndex).
  'case.index': 'Seções do case',
  // D187: o item 00 do índice, que junta Impacto, Contexto e desafio e Ficha técnica.
  'case.index.intro': 'Introdução',
  // D173: botão que amplia cada imagem do case ({alt} é o texto alternativo) e o
  // rótulo que segue o cursor sobre ela (sugestão, D180).
  'case.media.zoom': 'Ampliar imagem: {alt}',
  'case.media.zoomCursor': 'Ampliar',
  // 7a: vídeo sem a barra de controles (a capa do Klubi): o nome acessível é o nome curto
  // do vídeo + o estado e a ação, que mudam ao tocar e pausar (CaseMedia, case-video.ts).
  'case.video.playing': 'Tocando. Clique, Enter ou espaço para pausar.',
  'case.video.paused': 'Pausado. Clique, Enter ou espaço para reproduzir.',
  // D173: visualizador de imagem ampliada (ImageViewer).
  'viewer.title': 'Imagem ampliada',
  'viewer.hint':
    'Use + e − ou a roda do mouse para o zoom, as setas para mover a imagem e Esc para fechar.',
  'viewer.zoomIn': 'Aumentar o zoom',
  'viewer.zoomOut': 'Diminuir o zoom',
  'viewer.fit': 'Ajustar à tela',
  'viewer.close': 'Fechar a imagem ampliada',
  // Pedido do Nathan (etapa 8): as filas de telas (CaseTicker, CaseStrip) também
  // rolam de lado com o dedo, o trackpad, o mouse e as setas. {n} e {total}: a linha.
  'case.ticker.row': 'Fila de telas, rolável para o lado com as setas',
  'case.ticker.rowOf': 'Fila {n} de {total}, rolável para o lado com as setas',
  'case.strip.row': 'Faixa de telas, rolável para o lado com as setas',
  'about.tags': 'Setores e competências',
  'footer.contact': 'Contato',
  'footer.linkedin': 'LinkedIn',
  'footer.resume': 'Currículo',
  'footer.privacy': 'Privacidade',
  'resume.title': 'Currículo de Nathan Santos',
  'resume.frame': 'Prévia do currículo em PDF',
  'resume.download': 'Baixar o currículo em PDF',
  'resume.close': 'Fechar a prévia do currículo',
} as const;

export type UIKey = keyof typeof pt;

// Inglês americano (D238).
const en: Record<UIKey, string> = {
  'site.title': 'Nathan Santos · Senior Product Designer',
  'site.description':
    'Senior Product Designer in São Paulo. For 10+ years I’ve solved problems and turned complexity into clarity in fintech, traveltech, HR tech and ecommerce.',
  'lang.label': 'Language',
  'lang.other': 'Português',
  'lang.pt': 'Português',
  'lang.en': 'English',
  'theme.light': 'Switch to the light theme',
  'theme.dark': 'Switch to the dark theme',
  'nav.label': 'Main',
  'nav.cases': 'Cases',
  'nav.about': 'About',
  'logo.home': 'Nathan Santos, home',
  'email.copied': 'Copied!',
  'email.announce': 'Email address copied',
  'skip.main': 'Skip to content',
  'scroll.top': 'Back to top',
  'link.external': 'opens in a new tab',
  'cases.view': 'View case',
  'cases.soon': 'Case coming soon',
  'cases.soonTag': 'Coming soon',
  'cases.stack': 'Career path',
  'cases.compare': 'Compare cover and x-ray',
  'cases.compareValue': '{value}% x-ray',
  'caseNav.label': 'More cases',
  'caseNav.prev': 'Previous',
  'caseNav.next': 'Next',
  'process.label': 'About this portfolio',
  'process.meta': 'See also',
  'process.title': 'How this portfolio was made',
  'case.impact': 'Impact',
  'case.context': 'Context and challenge',
  'case.facts': 'Project facts',
  'case.facts.company': 'Company',
  'case.facts.role': 'Role',
  'case.facts.team': 'Team',
  'case.facts.period': 'When',
  'case.index': 'Case sections',
  'case.index.intro': 'Introduction',
  'case.media.zoom': 'Enlarge image: {alt}',
  'case.media.zoomCursor': 'Enlarge',
  'case.video.playing': 'Playing. Click, Enter or Space to pause.',
  'case.video.paused': 'Paused. Click, Enter or Space to play.',
  'viewer.title': 'Enlarged image',
  'viewer.hint':
    'Use + and − or the mouse wheel to zoom, the arrow keys to move the image and Esc to close.',
  'viewer.zoomIn': 'Zoom in',
  'viewer.zoomOut': 'Zoom out',
  'viewer.fit': 'Fit to screen',
  'viewer.close': 'Close the enlarged image',
  'case.ticker.row': 'Row of screens, scrolls sideways with the arrow keys',
  'case.ticker.rowOf': 'Row {n} of {total}, scrolls sideways with the arrow keys',
  'case.strip.row': 'Strip of screens, scrolls sideways with the arrow keys',
  'about.tags': 'Sectors and skills',
  'footer.contact': 'Contact',
  'footer.linkedin': 'LinkedIn',
  'footer.resume': 'Resume',
  'footer.privacy': 'Privacy',
  'resume.title': 'Nathan Santos, resume',
  'resume.frame': 'Resume preview (PDF)',
  'resume.download': 'Download the resume as PDF',
  'resume.close': 'Close the resume preview',
};

export const ui: Record<Locale, Record<UIKey, string>> = { pt, en };

export function isLocale(value: string | undefined): value is Locale {
  return locales.includes(value as Locale);
}

/** Idioma da página atual a partir de Astro.currentLocale; PT quando não houver. */
export function getLocale(current: string | undefined): Locale {
  return isLocale(current) ? current : defaultLocale;
}

export function useTranslations(locale: Locale) {
  return (key: UIKey): string => ui[locale][key];
}

/**
 * Base do site (opção `base` do astro.config.mjs), sempre com barra no fim:
 * '/' na raiz do domínio, ou '/portfolio/' se o site rodar num subcaminho,
 * como numa prévia em usuario.github.io/portfolio/.
 */
const base = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

/** Põe a base do site no caminho: '/favicon.ico' → '/portfolio/favicon.ico' */
export function withBase(path: string): string {
  return `${base}${path.replace(/^\/+/, '')}`;
}

/** Tira a base do site do caminho: '/portfolio/en/' → '/en/' */
export function withoutBase(pathname: string): string {
  return pathname.startsWith(base) ? `/${pathname.slice(base.length)}` : pathname;
}

/** O texto como âncora: "Ficha técnica" → "ficha-tecnica". */
export function anchorOf(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Caminho sem o prefixo de idioma: /en/case/x/ → /case/x/ */
export function stripLocale(pathname: string): string {
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    const prefix = `/${locale}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return pathname.slice(prefix.length) || '/';
    }
  }
  return pathname;
}

/** Caminho de uma página num idioma: ('en', '/case/x/') → /en/case/x/ */
export function localePath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return locale === defaultLocale ? clean : `/${locale}${clean}`;
}
