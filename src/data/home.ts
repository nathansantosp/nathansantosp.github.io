/**
 * Textos e dados da home, por idioma (etapas 4 e 6). Os textos PT seguem o
 * CLAUDE.md e as seções 7 e 8 do PLANO.md, sem mudança. Rótulos de interface
 * (botões, avisos) ficam em src/i18n/ui.ts.
 *
 * Inglês (D6, D237, D238, D239): americano, números pela convenção do inglês
 * ("3.2x", "1M+", "2M+"). Os textos de display (hero, chamada) precisam caber
 * no layout: confira as quebras no navegador depois de mudar.
 */
import type { ImageMetadata } from 'astro';
import type { Locale } from '../i18n/ui';
import klubiCover from '../assets/cases/klubi/capa.webp';
import suitcaseCover from '../assets/cases/suitcase/capa.webp';
import tcCover from '../assets/cases/tc-navegacao/capa.webp';
import kenobyCover from '../assets/cases/kenoby/capa.webp';

export interface HeroText {
  nameFirst: string;
  nameLast: string;
  /** O destaque em negrito, no começo da chamada. */
  leadStrong: string;
  /** O resto da chamada, em 3 linhas com quebra explícita (D74); a primeira continua o destaque. */
  leadLines: [string, string, string];
  /** O local, em 2 linhas, quebrado antes de "em" (D98). */
  placeFirst: string;
  placeLast: string;
}

/** Hero. */
export const hero: Record<Locale, HeroText> = {
  pt: {
    nameFirst: 'nathan',
    nameLast: 'santos',
    leadStrong: '10+ anos',
    leadLines: [' resolvendo', 'problemáticas e transformando', 'complexidade em clareza'],
    placeFirst: 'Senior Product Designer', // D98
    placeLast: 'em São Paulo, Brasil',
  },
  en: {
    nameFirst: 'nathan',
    nameLast: 'santos',
    leadStrong: '10+ years',
    leadLines: [' solving problems', 'and turning complexity', 'into clarity'],
    placeFirst: 'Senior Product Designer',
    placeLast: 'in São Paulo, Brazil',
  },
};

/**
 * Um pedaço da chamada: texto comum ou um trecho marcado (CallPhrase.astro).
 * end: a pontuação colada no trecho. Entre os pedaços entra um espaço.
 */
export type CallPart =
  string | { mark: 'select' | 'label' | 'target' | 'marker'; text: string; end?: string };

/** Chamada (D18, D209, D279): em display, 3 linhas a partir de 66rem. */
export const chamada: Record<Locale, readonly CallPart[]> = {
  pt: [
    'Percorrendo o',
    { mark: 'select', text: 'caminho' },
    'do problema certo ao produto que',
    { mark: 'label', text: 'encanta', end: '.' },
    'Perto de produto, dados e tecnologia, sempre em busca da',
    { mark: 'target', text: 'solução' },
    'para o problema que',
    { mark: 'marker', text: 'vale resolver.' },
  ],
  en: [
    'Walking the',
    { mark: 'select', text: 'path' },
    'from the right problem to a product people',
    { mark: 'label', text: 'love', end: '.' },
    'Close to product, data and technology, always looking for the',
    { mark: 'target', text: 'solution' },
    'to the problem',
    { mark: 'marker', text: 'worth solving.' },
  ],
};

export interface AboutText {
  /** A frase depois do "10+" (o número é o mesmo nos dois idiomas). */
  lead: string;
  /** Dois parágrafos curtos (D275; eram três, D77). */
  paragraphs: [string, string];
  /** D121: o nome do arquivo na legenda da lente do raio-x (legível, não o do build). */
  xrayName: string;
  photoAlt: string;
  /** As 8 tags da presentation, na ordem dela: setor (contorno) e competência (preenchida). */
  tags: readonly { kind: 'sector' | 'skill'; label: string }[];
}

export const about: Record<Locale, AboutText> = {
  pt: {
    lead: 'anos resolvendo problemáticas em fintech, traveltech, HR tech e ecommerce, de startups a grandes empresas.',
    paragraphs: [
      'Além de designer, sou pai de um menino e de um bulldog, e ainda saio desmontando as coisas para entender como funcionam.',
      'Os resultados estão aqui, cheguei a eles aprendendo no processo, com acertos e erros que moldaram o que acredito e me fazem seguir melhorando.',
    ],
    xrayName: 'nathan-santos-retrato.jpg',
    photoAlt:
      'Retrato de Nathan Santos, de camiseta preta e barba curta, com um leve sorriso, diante de um fundo escuro.',
    tags: [
      { kind: 'sector', label: 'Fintech' },
      { kind: 'skill', label: 'product-discovery' },
      { kind: 'sector', label: 'Ecommerce' },
      { kind: 'skill', label: 'design-leadership' },
      { kind: 'sector', label: 'Traveltech' },
      { kind: 'skill', label: 'design-system' },
      { kind: 'sector', label: 'HR tech' },
      { kind: 'skill', label: 'ai-driven-design' },
    ],
  },
  en: {
    lead: 'years solving problems in fintech, traveltech, HR tech and ecommerce, from startups to large companies.',
    paragraphs: [
      'Besides being a designer, I’m a dad to a boy and a bulldog, and I still take things apart to understand how they work.',
      'The results are here, and I got to them by learning along the way, with wins and mistakes that shaped what I believe and keep me improving.',
    ],
    xrayName: 'nathan-santos-portrait.jpg',
    photoAlt:
      'Portrait of Nathan Santos in a black T-shirt, with a short beard and a slight smile, against a dark background.',
    tags: [
      { kind: 'sector', label: 'Fintech' },
      { kind: 'skill', label: 'product-discovery' },
      { kind: 'sector', label: 'Ecommerce' },
      { kind: 'skill', label: 'design-leadership' },
      { kind: 'sector', label: 'Traveltech' },
      { kind: 'skill', label: 'design-system' },
      { kind: 'sector', label: 'HR tech' },
      { kind: 'skill', label: 'ai-driven-design' },
    ],
  },
};

/**
 * O endereço de "Como este portfólio foi feito" (D305), sem o prefixo do idioma: sob
 * /case/, como os cases, com o título de cada idioma. É o nome do arquivo da página em src/pages/.
 */
export const processPath: Record<Locale, string> = {
  pt: '/case/como-este-portfolio-foi-feito/',
  en: '/case/how-this-portfolio-was-made/',
};

/** O e-mail de contato: rodapé, página de privacidade e security.txt. */
export const contactEmail = 'nathanssantosp@gmail.com';

/** O endereço da página de privacidade, sem o prefixo do idioma. */
export const privacyPath: Record<Locale, string> = { pt: '/privacidade/', en: '/privacy/' };

export interface FooterText {
  /** Duas linhas, quebra depois da vírgula (D75). A palavra entre colchetes vira <em>. */
  statementLines: [string, string];
  linkedin: string;
  /** O currículo do idioma (D29), em public/, sem a base. */
  resume: string;
}

export const footer: Record<Locale, FooterText> = {
  pt: {
    statementLines: ['IA em todas as etapas,', 'mas nenhuma [só] com IA.'],
    linkedin: 'https://www.linkedin.com/in/nathansantosp/',
    resume: '/curriculo/nathan-santos-curriculo-pt.pdf',
  },
  en: {
    statementLines: ['AI at every step,', 'but never [just] AI.'],
    linkedin: 'https://www.linkedin.com/in/nathansantosp/',
    resume: '/curriculo/nathan-santos-curriculo-en.pdf',
  },
};

/** Os textos de um item da timeline, num idioma. */
export interface TimelineText {
  highlight: string;
  /** Linha da pilha (D40): anos · empresa · rótulo ↑. A timeline separa as três partes pelo " · ". */
  stackLine: string;
  description: string;
  /** Nome do case, para o rótulo acessível do botão. Só item com case. */
  caseName?: string;
  /** Texto alternativo da capa. Só item com capa. */
  coverAlt?: string;
}

/** Um item da timeline: o que vale nos dois idiomas e os textos de cada um (text). */
export interface TimelineEntry {
  years: string;
  company: string;
  /** Cargo, igual nos dois idiomas (os cargos já são em inglês). */
  role: string;
  /**
   * Âncora do item na home (D45): #cases-<anchor>. É o slug do case quando há
   * case, para o "Cases" de dentro do case apontar para o item dele.
   */
  anchor: string;
  /** Caminho do case (D32), sem idioma e sem base. Sem ele: sem case. */
  caseHref?: string;
  /** Sem case ainda, mas anunciado: mostra "Case em breve" (D1). */
  soon?: boolean;
  cover?: ImageMetadata;
  /**
   * D122: o lado raio-x do slider de comparação da capa, feito à mão (mesma
   * proporção da capa, 2400 × 2400; otimizado como ela, com as mesmas larguras).
   * Sem ele, a timeline mostra uma planta provisória gerada da própria capa
   * (src/scripts/xray-analysis.ts). Só vale para item com capa.
   */
  xray?: ImageMetadata;
  text: Record<Locale, TimelineText>;
}

/** Um item da timeline já num idioma (timelineIn): os textos no mesmo nível do resto. */
export type TimelineItem = Omit<TimelineEntry, 'text'> & TimelineText;

/**
 * Experiências anteriores à timeline (D99): entram só na trajetória consolidada,
 * o fim da timeline, sem item, imagem nem case.
 */
export interface TimelineEarlierEntry {
  years: string;
  company: string;
  role: string;
  text: Record<Locale, { highlight: string; description: string }>;
}

export type TimelineEarlierItem = Omit<TimelineEarlierEntry, 'text'> &
  TimelineEarlierEntry['text'][Locale];

const timelineEarlierEntries: TimelineEarlierEntry[] = [
  {
    years: '20 — 16',
    company: 'Becommerce / Mercado Livre',
    role: 'UX/UI Designer',
    text: {
      pt: {
        highlight: 'Operação centralizada',
        description: 'Escalando a operação de vendedores de marketplaces.',
      },
      en: {
        highlight: 'Centralized operations',
        description: 'Scaling operations for marketplace sellers.',
      },
    },
  },
];

/** Seção 8 do PLANO.md: os 6 itens da timeline. */
const timelineEntries: TimelineEntry[] = [
  {
    years: '26 — 25',
    company: 'Klubi',
    role: 'Lead Product Designer',
    anchor: 'klubi-native-app',
    caseHref: '/case/klubi-native-app/',
    cover: klubiCover,
    text: {
      pt: {
        highlight: '3x+ conversão e participação em 1/3 das vendas',
        stackLine: '26 — 25 · Klubi · 1/3 das vendas ↑',
        description: 'Criação de um novo app nativo para o Klubi',
        caseName: 'App nativo do Klubi',
        coverAlt: 'Capa do case do app nativo do Klubi.',
      },
      en: {
        highlight: '3x+ conversion and 1/3 of sales',
        stackLine: '26 — 25 · Klubi · 1/3 of sales ↑',
        description: 'Building a new native app for Klubi',
        caseName: 'Klubi native app',
        coverAlt: 'Cover of the Klubi native app case.',
      },
    },
  },
  {
    years: '25 — 24',
    company: 'Klubi',
    role: 'Senior Product Designer',
    anchor: 'klubi-acquisition',
    soon: true,
    text: {
      pt: {
        highlight: '5x+ conversão',
        stackLine: '25 — 24 · Klubi · 5x+ conversão ↑',
        description: 'Jornada de aquisição do site e ferramenta de experimentos do Klubi',
      },
      en: {
        highlight: '5x+ conversion',
        stackLine: '25 — 24 · Klubi · 5x+ conversion ↑',
        description: 'Website acquisition journey and experimentation tool for Klubi',
      },
    },
  },
  {
    years: '24 — 23',
    company: 'Mottu',
    role: 'Senior Product Designer',
    anchor: 'mottu',
    soon: true,
    text: {
      pt: {
        highlight: '1MI+ pedidos na plataforma',
        stackLine: '24 — 23 · Mottu · 1MI+ pedidos na plataforma ↑',
        description: 'Operacionalizando a jornada B2B do Mottu Entregas', // D99
      },
      en: {
        highlight: '1M+ orders on the platform',
        stackLine: '24 — 23 · Mottu · 1M+ orders on the platform ↑',
        description: 'Operationalizing the B2B journey of Mottu Entregas',
      },
    },
  },
  {
    years: '23 — 22',
    company: 'Hurb',
    role: 'Staff Product Designer · Design System',
    anchor: 'suitcase-design-system',
    caseHref: '/case/suitcase-design-system/',
    cover: suitcaseCover,
    text: {
      pt: {
        highlight: 'Suitcase Design System',
        stackLine: '23 — 22 · Hurb · Suitcase Design System ↑',
        description: 'Unificando todas as plataformas do Hurb numa só linguagem',
        caseName: 'Suitcase Design System, do Hurb',
        coverAlt: 'Capa do case do Suitcase Design System, do Hurb.',
      },
      en: {
        highlight: 'Suitcase Design System',
        stackLine: '23 — 22 · Hurb · Suitcase Design System ↑',
        description: 'Unifying all of Hurb’s platforms in one language',
        caseName: 'Suitcase Design System, by Hurb',
        coverAlt: 'Cover of the Suitcase Design System case, by Hurb.',
      },
    },
  },
  {
    years: '22 — 21',
    company: 'TC',
    role: 'Product Designer · Design System & Ops',
    anchor: 'tc-navigation-pattern',
    caseHref: '/case/tc-navigation-pattern/',
    cover: tcCover,
    text: {
      pt: {
        highlight: '8 produtos escalados',
        stackLine: '22 — 21 · TC · 8 produtos escalados ↑',
        description: 'Novo padrão de navegação para os produtos do TC',
        caseName: 'Novo padrão de navegação do TC',
        coverAlt: 'Capa do case do novo padrão de navegação do TC.',
      },
      en: {
        highlight: '8 products scaled',
        stackLine: '22 — 21 · TC · 8 products scaled ↑',
        description: 'A new navigation pattern for TC’s products',
        caseName: 'TC’s new navigation pattern',
        coverAlt: 'Cover of the TC new navigation pattern case.',
      },
    },
  },
  {
    years: '21 — 20',
    company: 'Kenoby',
    role: 'Product Designer',
    anchor: 'kenoby-psychometric-tests',
    caseHref: '/case/kenoby-psychometric-tests/',
    cover: kenobyCover,
    text: {
      pt: {
        highlight: '2MI+ candidaturas na plataforma',
        stackLine: '21 — 20 · Kenoby · 2MI+ candidaturas na plataforma ↑',
        description: 'Desenvolvimento dos novos testes psicométricos da Kenoby',
        caseName: 'Testes psicométricos da Kenoby',
        coverAlt: 'Capa do case dos testes psicométricos da Kenoby.',
      },
      en: {
        highlight: '2M+ applications on the platform',
        stackLine: '21 — 20 · Kenoby · 2M+ applications on the platform ↑',
        description: 'Building Kenoby’s new psychometric tests',
        caseName: 'Kenoby psychometric tests',
        coverAlt: 'Cover of the Kenoby psychometric tests case.',
      },
    },
  },
];

/** Os itens da timeline num idioma, na ordem da seção 8 do PLANO. */
export function timelineIn(locale: Locale): TimelineItem[] {
  return timelineEntries.map(({ text, ...item }) => ({ ...item, ...text[locale] }));
}

/** As experiências anteriores à timeline num idioma (D99). */
export function timelineEarlierIn(locale: Locale): TimelineEarlierItem[] {
  return timelineEarlierEntries.map(({ text, ...item }) => ({ ...item, ...text[locale] }));
}

/** Um vizinho na navegação entre cases (D152): o item da timeline e o ano de início dele. */
export interface CaseNeighbor {
  item: TimelineItem & { caseHref: string };
  /** O primeiro ano do item ("23 — 22" → "23"), para a linha de cima (sugestão). */
  year: string;
}

/**
 * Vizinhos de um case na ordem da timeline, só entre os itens com case
 * (caseHref), D152, com os textos do idioma. "prev" é o mais recente (acima na
 * timeline); "next", o mais antigo. O primeiro case não tem "prev"; o último,
 * não tem "next". O slug é o anchor do item (igual ao slug do case, D45). Slug
 * que não é de um case quebra o build, para um erro de digitação não sumir com
 * a navegação.
 */
export function caseNeighbors(
  slug: string,
  locale: Locale,
): { prev?: CaseNeighbor; next?: CaseNeighbor } {
  const cases = timelineIn(locale).filter((item): item is CaseNeighbor['item'] =>
    Boolean(item.caseHref),
  );
  const index = cases.findIndex((item) => item.anchor === slug);
  if (index === -1)
    throw new Error(`caseNeighbors: "${slug}" não é o anchor de um case da timeline.`);
  const neighbor = (item: CaseNeighbor['item'] | undefined): CaseNeighbor | undefined =>
    item && { item, year: item.years.split('—')[0]?.trim() ?? item.years };
  return { prev: neighbor(cases[index - 1]), next: neighbor(cases[index + 1]) };
}
