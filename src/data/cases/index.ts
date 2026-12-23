/**
 * Cases publicados (etapa 5). Cada case entra aqui quando a página dele fica
 * pronta: 5a, Suitcase; 5b e 5c, App nativo do Klubi, Navegação TC e Testes
 * Kenoby. Na etapa 6, cada um ganhou o content.en, com a mesma estrutura do PT
 * (conferida abaixo, no build). A ordem é a da timeline (D31), mas quem dá os vizinhos da navegação
 * entre cases é o caseNeighbors, em src/data/home.ts.
 */
import { timelineIn, type TimelineItem } from '../home';
import type { Locale } from '../../i18n/ui';
import { klubi } from './klubi';
import { suitcase } from './suitcase';
import { tc } from './tc';
import { kenoby } from './kenoby';
import type { CaseContent, CaseEntry, CaseMedia, CaseTickerItem } from './types';

export const cases: CaseEntry[] = [klubi, suitcase, tc, kenoby];

/** A forma de uma mídia, sem os textos: tipo, arquivo e lugar no grid. */
function mediaShape(media: CaseMedia | CaseTickerItem): unknown {
  if (media.type === 'ticker')
    return { type: media.type, rows: media.rows.map((row) => row.map(mediaShape)) };
  if (media.type === 'strip') return { type: media.type, items: media.items.map(mediaShape) };
  const src = typeof media.src === 'string' ? media.src : media.src.src;
  const { cols, start, tablet, tabletStart, bare, maxWidth, poster, stillPoster, controls } =
    media as Partial<Record<string, unknown>>;
  const posterSrc = (poster as { src?: string } | undefined)?.src;
  return {
    type: media.type,
    src,
    cols,
    start,
    tablet,
    tabletStart,
    bare,
    maxWidth,
    posterSrc,
    stillPoster,
    controls,
  };
}

/**
 * A forma de um case, sem os textos (etapa 6): os idiomas têm os mesmos blocos,
 * na mesma ordem, com as mesmas mídias no mesmo lugar e o mesmo número de big
 * numbers, parágrafos, itens de lista e linhas da ficha. Só o texto muda.
 */
function caseShape(content: CaseContent): string {
  return JSON.stringify({
    feature: content.feature && mediaShape(content.feature),
    numbers: content.numbers.map((number) =>
      Array.isArray(number.value) ? number.value.length : 1,
    ),
    intro: content.intro.length,
    facts: [content.facts.team.length, content.facts.period.length],
    image: content.meta.image,
    blocks: content.blocks.map((block) => {
      switch (block.kind) {
        case 'section':
          return {
            kind: block.kind,
            text: block.text.length,
            list: block.list?.length,
            layout: block.layout,
            link: block.link?.href,
            media: block.media?.map(mediaShape),
          };
        case 'media':
          return { kind: block.kind, media: block.media.map(mediaShape) };
        case 'text':
          return { kind: block.kind, text: block.text.length };
        case 'scrub':
          return { kind: block.kind, src: block.src, colors: block.colors?.length };
        default:
          return { kind: block.kind };
      }
    }),
  });
}

// Todo idioma de um case com a forma do PT; diferença quebra o build (um bloco
// ou uma imagem esquecida na tradução não passa despercebido).
for (const entry of cases) {
  const { pt } = entry.content;
  if (!pt) continue;
  const reference = caseShape(pt);
  for (const [locale, content] of Object.entries(entry.content)) {
    if (content && locale !== 'pt' && caseShape(content) !== reference) {
      throw new Error(
        `Case "${entry.slug}": content.${locale} não tem a mesma estrutura do content.pt.`,
      );
    }
  }
}

/** Os cases com conteúdo num idioma, para as rotas estáticas. */
export function casesIn(locale: Locale): { entry: CaseEntry; content: CaseContent }[] {
  return cases.flatMap((entry) => {
    const content = entry.content[locale];
    return content ? [{ entry, content }] : [];
  });
}

/**
 * O item da timeline de um case (anos, empresa, nome do case), com os textos
 * do idioma: o slug é o anchor dele (D45). Slug fora da timeline quebra o build.
 */
export function timelineItemOf(slug: string, locale: Locale): TimelineItem {
  const item = timelineIn(locale).find((entry) => entry.anchor === slug && entry.caseHref);
  if (!item) throw new Error(`cases: "${slug}" não é o anchor de um case da timeline.`);
  return item;
}
