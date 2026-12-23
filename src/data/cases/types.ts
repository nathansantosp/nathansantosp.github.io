/**
 * Tipos das páginas de case (etapa 5a; template na seção 9 do PLANO.md, D4).
 *
 * Por que um arquivo TypeScript por case (e não uma content collection): as
 * imagens entram por import (ImageMetadata), conferidas no build, como as capas
 * da home em src/data/home.ts; os blocos são uniões tipadas, e um erro de
 * digitação num tipo de bloco ou numa coluna quebra o `astro check`. Os textos
 * ficam em strings simples, exatamente como nos docs, sem Markdown para
 * interpretar. Se os textos crescerem muito, a troca por uma collection em YAML
 * mantém estes mesmos tipos (como schema).
 *
 * Cada case tem o conteúdo por idioma (content.pt, content.en). A rota em PT
 * (src/pages/case/[slug].astro) publica todo case com content.pt; a do inglês
 * (src/pages/en/case/[slug].astro, etapa 6), todo case com content.en. Os dois
 * idiomas têm a mesma estrutura de blocos e mídias (src/data/cases/index.ts
 * confere no build): só os textos mudam.
 */
import type { ImageMetadata } from 'astro';
import type { Locale } from '../../i18n/ui';

/**
 * Colunas do corpo do case no desktop que um item de mídia ocupa. D162: no
 * desktop de 5 colunas, a coluna 1 é do índice fixo e o corpo fica nas colunas
 * 2 a 5 da página: 4 colunas, contadas de 1 a 4 a partir da coluna 2.
 */
export type DesktopSpan = 1 | 2 | 3 | 4;
/** Colunas do grid do tablet (4). */
export type TabletSpan = 2 | 3 | 4;

/**
 * Lugar de um item de mídia no grid. No celular, todo item ocupa a largura
 * toda (D170: mesmo ilegível; o clique amplia, D173). Itens que cabem na mesma
 * fileira ficam lado a lado e ganham a mesma altura (a imagem fica inteira,
 * centrada na placa).
 */
export interface MediaPlacement {
  /** Colunas do corpo no desktop (4, as colunas 2 a 5 da página: D162). Padrão: 4. */
  cols?: DesktopSpan;
  /** Coluna de início no corpo do desktop (1 = coluna 2 da página). Padrão: a próxima livre. */
  start?: DesktopSpan;
  /**
   * Colunas no tablet (4). Padrão: 4, uma por linha como no celular (sugestão,
   * 5a: em par, as imagens de interface ficavam com 292px no tablet, ilegíveis).
   * 2 ou 3 só para mídia que fica legível em par (ex.: telas de celular).
   */
  tablet?: TabletSpan;
  /** Coluna de início no tablet. Padrão: a próxima livre. */
  tabletStart?: 1 | 2 | 3;
  /**
   * Sem a placa clara (sugestão, 5a): para mídia que já tem fundo próprio e
   * opaco, pensado para o escuro (ex.: telas do app do Klubi). Padrão: com placa.
   */
  bare?: boolean;
}

export interface CaseImage extends MediaPlacement {
  type: 'image';
  src: ImageMetadata;
  /**
   * Texto alternativo descritivo, no idioma do conteúdo (o da página). Também
   * dá o nome do botão que amplia a imagem (D173): "Ampliar imagem: {alt}".
   */
  alt: string;
}

/**
 * Vídeo curto (MP4 em public/, com poster), sem som, em loop. Só toca quando
 * aparece na tela e para fora dela; com movimento reduzido, não toca sozinho.
 * Com os controles nativos (pausar), a não ser com controls: false.
 */
export interface CaseVideo extends MediaPlacement {
  type: 'video';
  /** Caminho em public/, sem a base (ex.: '/media/klubi/onboarding.mp4'). */
  src: string;
  poster: ImageMetadata;
  /** Nome acessível do vídeo: o que ele mostra. */
  label: string;
  /** Dia em que o vídeo entrou no ar (AAAA-MM-DD) e duração em segundos, para os buscadores (video-schema.ts). */
  uploaded: string;
  seconds: number;
  /**
   * O poster só com o vídeo parado (sugestão, 5c): com movimento reduzido e sem
   * JavaScript. Para o vídeo cujo primeiro quadro é outra cena (a capa animada
   * do Klubi abre num celular branco): com o poster de sempre, a imagem
   * trocaria de cena ao começar a tocar. Padrão: o poster sempre.
   */
  stillPoster?: boolean;
  /**
   * Sem a barra de controles nativa (5c, decisão do Nathan na capa do Klubi).
   * Para pausar sem ela: o clique (ou toque) no vídeo, e Enter ou espaço com o
   * foco nele (o vídeo entra na ordem do Tab, com o aviso no nome acessível).
   * Segue sem tocar sozinho com movimento reduzido e parado fora da tela.
   * Padrão: true.
   */
  controls?: boolean;
}

/**
 * Animação Lottie (etapa 5c), desenhada pelo lottie_light (SVG), só nas páginas
 * que têm uma. O data.json sai do script de mídia (kind 'lottie'), em
 * public/media/…/<nome>/data.json; a proporção, o quadro estático e a largura
 * máxima vêm de src/assets/lottie-info.json, e o poster (o quadro estático em
 * WebP, kind 'frame') de src/assets/cases/<case>/lottie/<nome>.webp, se existir.
 *
 * Só baixa o JSON perto da tela; toca em loop, sem som, só visível, e pausa
 * fora da tela e com a aba escondida. Com movimento reduzido (D60), o quadro
 * estático (o poster, sem baixar a animação). Sem JavaScript, o poster.
 */
export interface CaseLottie extends MediaPlacement {
  type: 'lottie';
  /** Caminho do data.json em public/, sem a base (ex.: '/media/klubi/lottie/tela-home/data.json'). */
  src: string;
  /** Nome acessível da animação: o que ela mostra. */
  label: string;
  /**
   * Largura máxima em px (a animação fica centrada na placa). Padrão: a
   * displayWidth do manifesto de mídia (as imagens dentro dela estão em até 2x).
   */
  maxWidth?: number;
}

/** Um item do ticker: uma tela em imagem ou em Lottie. */
export type CaseTickerItem =
  | { type: 'image'; src: ImageMetadata; alt: string }
  | { type: 'lottie'; src: string; label: string };

/**
 * Ticker de telas (D50): uma ou duas linhas de telas que andam de lado com o
 * scroll da página e param quando ele para; com duas, cada uma anda para um
 * lado. Ocupa a largura do corpo (as colunas 2 a 5 do desktop; a largura toda
 * abaixo), uma tela por coluna do grid (duas colunas no celular). As cópias
 * que fecham o loop ficam escondidas do leitor de tela, com texto alternativo
 * vazio. Com movimento reduzido, parado. Sem as telas ampliáveis (andam).
 */
export interface CaseTicker {
  type: 'ticker';
  /** Nome acessível do grupo (ex.: "Telas do app novo"). */
  label: string;
  /** Uma linha, ou duas (a segunda anda para o outro lado). 3 telas ou mais por linha. */
  rows: [CaseTickerItem[]] | [CaseTickerItem[], CaseTickerItem[]];
}

/**
 * Faixa de telas presa (sugestão, 5c; CaseStrip.astro): as telas lado a lado,
 * nas colunas 2 a 5 do desktop (ao lado do índice do case) e na largura toda
 * do grid abaixo dele. Ao chegar no topo, a faixa fica presa na tela e o
 * scroll da página a move na horizontal, da primeira tela alinhada à esquerda
 * da faixa até a última alinhada à direita; só então a página segue. As telas ficam na maior altura que cabe
 * abaixo do header, desde que caibam --case-strip-fit telas na largura (3,5 no
 * desktop, 2,5 no tablet, 1,2 no celular). Com movimento reduzido ou sem
 * JavaScript e sem animação por scroll no navegador: uma faixa com rolagem
 * lateral própria, sem prender. Vai direto na seção (fora do CaseMedia).
 */
export interface CaseStrip {
  type: 'strip';
  /** Nome acessível do grupo (ex.: "Oito telas do app novo"). */
  label: string;
  /** 2 telas ou mais, na ordem. */
  items: CaseTickerItem[];
}

export type CaseMedia = CaseImage | CaseVideo | CaseLottie | CaseTicker | CaseStrip;

/**
 * Um parágrafo do texto de uma seção (5c): texto simples ou em partes, para
 * pôr um trecho em negrito ({ strong }, renderizado em <strong>, sem HTML
 * cru). Ex.: ['conversão de ', { strong: '2,5% para 8%' }, '.'].
 */
export type CaseParagraph = string | (string | { strong: string })[];

/** Um item de lista no texto de uma seção: o começo em negrito e o resto. */
export interface CaseListItem {
  /** O começo do item, em negrito (ex.: "2,8"). */
  strong: string;
  /** O resto, depois de um espaço (ex.: "na Play Store"). */
  text: string;
}

export interface CaseLink {
  label: string;
  href: string;
}

/** Uma seção da narrativa: título em destaque, texto, link e mídia. */
export interface CaseSectionBlock {
  kind: 'section';
  title: string;
  /**
   * Nome curto da seção no índice fixo (D186): 1 ou 2 palavras, diferente do
   * título (ex.: "Problema", "Imersão"), no idioma do conteúdo. O título da
   * seção não se repete no índice.
   */
  indexLabel: string;
  /** Parágrafos, exatamente como nos docs; com negrito, em partes (CaseParagraph). */
  text: CaseParagraph[];
  /**
   * Lista depois do texto (opcional; 5c, "O gatilho" do Klubi), em destaque:
   * cada item como um big number menor (display-s), numa caixa da cor inversa
   * ao fundo, nas colunas 2 a 5 do desktop (como os big numbers do Impacto),
   * 2 × 2 no tablet, um por linha no celular.
   */
  list?: CaseListItem[];
  /**
   * Composição da seção (sugestão, 5c). 'aside': no desktop, o texto nas
   * colunas 4 e 5, preso no topo até o fim da seção, e a mídia (uma
   * só, sem placa) na coluna 2, com a altura da tela (a largura pela
   * proporção). No tablet e no celular, empilhado como as outras. Padrão: o
   * texto nas colunas 3 e 4 e a mídia abaixo.
   */
  layout?: 'aside';
  /** Link para fora do site (seta ↗, nova aba: D65, D76). */
  link?: CaseLink;
  media?: CaseMedia[];
}

/** Só mídia, sem texto (ex.: uma sequência de telas entre duas seções). */
export interface CaseMediaBlock {
  kind: 'media';
  media: CaseMedia[];
}

/** Só texto, sem título (ex.: um parágrafo solto entre duas mídias). */
export interface CaseTextBlock {
  kind: 'text';
  text: CaseParagraph[];
}

/** Texto destacado: uma frase grande, em display. */
export interface CaseHighlightBlock {
  kind: 'highlight';
  text: string;
}

/**
 * Vídeo que avança com o scroll (sugestão, 5c; CaseScrub.astro): um painel do
 * tamanho da tela, preso enquanto a página rola --case-scrub-screens telas; no
 * meio, a animação Lottie de uma tela de celular, que avança quadro a quadro
 * com o scroll, e o fundo do painel acompanha o fundo da animação (colors). Com
 * movimento reduzido ou sem JavaScript, o painel com o poster, sem o trecho
 * longo de scroll. No fim, a tela some e o fundo vai ao da página
 * (--case-scrub-fade, dentro do mesmo trecho). Fica acima do índice do case
 * (--layer-case-scrub).
 */
export interface CaseScrubBlock {
  kind: 'scrub';
  /** Caminho do data.json em public/, sem a base (como o CaseLottie). */
  src: string;
  /** Nome acessível da animação: o que ela mostra. */
  label: string;
  /**
   * Cores do fundo por progresso, de 0 a 1 (a cor i vale em i / (n − 1)), do
   * script de mídia (kind 'colors'). Sem elas, o fundo da página.
   */
  colors?: string[];
}

export type CaseBlock =
  CaseSectionBlock | CaseMediaBlock | CaseTextBlock | CaseHighlightBlock | CaseScrubBlock;

/** Big number (D48): número ou resultado em destaque e uma linha de legenda. */
export interface CaseNumber {
  /** O número; em partes (D206), cada uma numa linha em todas as larguras. */
  value: string | string[];
  label: string;
}

/**
 * Ficha técnica (empresa e setor saem juntos, "Empresa · Setor"): os rótulos vêm do ui.ts (case.facts.*). D164: Time e Quando
 * em linhas, uma por item da lista (ex.: cada área do time numa linha; o fim do
 * período, "— mai/2023", na linha de baixo).
 */
export interface CaseFacts {
  company: string;
  sector: string;
  team: string[];
  period: string[];
}

export interface CaseContent {
  /** Título do case (o h1). "Capa" nos docs. */
  title: string;
  /**
   * D205: o mesmo título, quebrado em 2 linhas na abertura do case. Juntas por
   * um espaço, as duas partes têm de dar o title (o build confere).
   */
  titleLines: [string, string];
  /** Chamada logo abaixo do título. "Linha" nos docs. */
  line: string;
  /** Imagem ou vídeo de destaque. "Entrega" nos docs. Só uma página com destaque próprio fica sem (D295). */
  feature?: CaseMedia;
  numbers: CaseNumber[];
  /** "Contexto e desafio", em parágrafos. */
  intro: string[];
  facts: CaseFacts;
  blocks: CaseBlock[];
  /** Prévia de link (D41) e <title>. */
  meta: {
    title: string;
    description: string;
    /** Caminho em public/, sem a base: a imagem de 1200 × 630 do script de mídia. */
    image: string;
    imageAlt: string;
  };
}

export interface CaseEntry {
  /** Igual ao anchor do item na timeline (home.ts) e ao endereço (D32). */
  slug: string;
  content: Partial<Record<Locale, CaseContent>>;
}
