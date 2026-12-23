/**
 * As páginas do site em Markdown, para ferramentas de IA: o llms.txt
 * (src/pages/llms.txt.ts) e uma versão de cada página em index.md
 * (src/pages/[...page].md.ts). Tudo sai dos mesmos dados do site, então um case
 * novo entra sozinho. Só texto: as imagens, os vídeos e o telefone ficam de fora.
 */
import {
  localePath,
  locales,
  ui,
  useTranslations,
  withBase,
  type Locale,
  type UIKey,
} from '../i18n/ui';
import { casesIn, timelineItemOf } from './cases';
import type { CaseContent, CaseParagraph } from './cases/types';
import {
  about,
  chamada,
  footer,
  privacyPath,
  processPath,
  timelineEarlierIn,
  timelineIn,
} from './home';
import { makingOf } from './making-of';
import { privacy } from './privacy';

export interface MarkdownPage {
  locale: Locale;
  /** Caminho da página no idioma, com a barra no fim ('/en/case/x/'). */
  path: string;
  title: string;
  description: string;
  body: string;
}

const join = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n\n');
const paragraph = (text: CaseParagraph) =>
  typeof text === 'string'
    ? text
    : text.map((part) => (typeof part === 'string' ? part : `**${part.strong}**`)).join('');
const absolute = (path: string, site: URL | undefined) =>
  /^[a-z]+:/i.test(path) ? path : new URL(path, site).href;
const link = (text: string, path: string, site: URL | undefined) =>
  `[${text}](${absolute(path, site)})`;

/** A chamada da home em texto corrido, sem as marcações. */
const callText = (locale: Locale) =>
  chamada[locale]
    .map((part) => (typeof part === 'string' ? part : `${part.text}${part.end ?? ''}`))
    .join(' ');

function home(locale: Locale, site: URL | undefined): string {
  const t = useTranslations(locale);
  const { lead, paragraphs } = about[locale];
  const contact = footer[locale];
  return join([
    '# Nathan Santos',
    ui[locale]['site.description'],
    callText(locale),
    `## ${t('nav.cases')}`,
    [
      ...timelineIn(locale).map((item) => {
        const text = `${item.years} · ${item.company} · ${item.role}: ${item.description}. ${item.highlight}.`;
        return item.caseHref
          ? `- ${text} ${link(`${t('cases.view')}: ${item.caseName}`, withBase(localePath(locale, item.caseHref)), site)}`
          : `- ${text} (${t('cases.soon')})`;
      }),
      ...timelineEarlierIn(locale).map(
        (item) =>
          `- ${item.years} · ${item.company} · ${item.role}: ${item.description} ${item.highlight}.`,
      ),
    ].join('\n'),
    `## ${t('nav.about')}`,
    `10+ ${lead}`,
    ...paragraphs,
    `## ${t('footer.contact')}`,
    [
      `- ${link(t('footer.linkedin'), contact.linkedin, site)}`,
      `- ${link(t('footer.resume'), withBase(contact.resume), site)}`,
    ].join('\n'),
  ]);
}

/** Um case; own: o que a página mostra a mais em cada seção, pela ordem dela (0 = a primeira). */
function caseBody(
  content: CaseContent,
  locale: Locale,
  facts: { years: string; role: string },
  own: { afterFacts?: string; sections?: Record<number, string> } = {},
): string {
  const t = useTranslations(locale);
  const row = (key: UIKey, value: string) => `- **${t(key)}:** ${value}`;
  let section = -1;
  return join([
    `# ${content.title}`,
    content.line,
    `## ${t('case.impact')}`,
    content.numbers
      .map(({ value, label }) => `- **${Array.isArray(value) ? value.join(' ') : value}** ${label}`)
      .join('\n'),
    `## ${t('case.context')}`,
    ...content.intro,
    `## ${t('case.facts')}`,
    [
      row('case.facts.company', `${content.facts.company} · ${content.facts.sector}`),
      row('case.facts.role', facts.role),
      row('case.facts.team', content.facts.team.join(', ')),
      row('case.facts.period', content.facts.period.join(' ')),
    ].join('\n'),
    own.afterFacts,
    ...content.blocks.map((block) => {
      if (block.kind === 'highlight') return `> ${block.text}`;
      if (block.kind === 'text') return join(block.text.map(paragraph));
      if (block.kind !== 'section') return '';
      section += 1;
      return join([
        `## ${block.title}`,
        ...block.text.map(paragraph),
        block.list?.map(({ strong, text }) => `- **${strong}** ${text}`).join('\n'),
        block.link && `[${block.link.label}](${block.link.href})`,
        own.sections?.[section],
      ]);
    }),
  ]);
}

function process(locale: Locale): string {
  const { content, own, years, role } = makingOf[locale];
  const table = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return caseBody(
    content,
    locale,
    { years, role },
    {
      afterFacts: join([
        `## ${own.conversation.label}`,
        own.conversation.steps
          .map(({ agent, message, action }) => `- **${agent}:** ${message} ${action}`)
          .join('\n'),
      ]),
      sections: {
        0: join(
          own.folder.map(({ label, items }) =>
            join([
              `### ${label}`,
              items.map(({ name, text }) => `- **${name}:** ${text}`).join('\n'),
            ]),
          ),
        ),
        2: join([
          own.plan.stages.map((stage, index) => `${index + 1}. ${stage}`).join('\n'),
          [
            table(own.agents.head),
            table(own.agents.head.map(() => '---')),
            ...own.agents.rows.map(({ name, scope, effort }) => table([name, scope, effort])),
          ].join('\n'),
        ]),
      },
    },
  );
}

function privacyBody(locale: Locale, site: URL | undefined): string {
  const { title, lead, sections, updated } = privacy[locale];
  return join([
    `# ${title}`,
    lead,
    ...sections.flatMap((section) => [
      `## ${section.title}`,
      ...section.text.map((parts) =>
        parts
          .map((part) => (typeof part === 'string' ? part : link(part.text, part.href, site)))
          .join(''),
      ),
    ]),
    `${updated}.`,
  ]);
}

/** Todas as páginas em Markdown, na ordem do llms.txt. */
export function markdownPages(site: URL | undefined): MarkdownPage[] {
  return locales.flatMap((locale) => [
    {
      locale,
      path: localePath(locale, '/'),
      title: 'Nathan Santos',
      description: ui[locale]['site.description'],
      body: home(locale, site),
    },
    ...casesIn(locale).map(({ entry, content }) => {
      const item = timelineItemOf(entry.slug, locale);
      return {
        locale,
        path: localePath(locale, `/case/${entry.slug}/`),
        title: item.caseName ?? content.title,
        description: content.meta.description,
        body: caseBody(content, locale, item),
      };
    }),
    {
      locale,
      path: localePath(locale, processPath[locale]),
      title: makingOf[locale].content.title,
      description: makingOf[locale].content.meta.description,
      body: process(locale),
    },
    {
      locale,
      path: localePath(locale, privacyPath[locale]),
      title: privacy[locale].title,
      description: privacy[locale].meta.description,
      body: privacyBody(locale, site),
    },
  ]);
}

/** O índice do site para ferramentas de IA (llmstxt.org), em inglês primeiro. */
export function llmsText(site: URL | undefined): string {
  const pages = markdownPages(site);
  const list = (locale: Locale) =>
    pages
      .filter((page) => page.locale === locale)
      .map(
        ({ path, title, description }) =>
          `- ${link(title, withBase(`${path}index.md`), site)}: ${description}`,
      )
      .join('\n');
  const contact = footer.en;
  return `${join([
    '# Nathan Santos',
    `> ${ui.en['site.description']}`,
    '## English',
    list('en'),
    '## Português',
    list('pt'),
    `## ${ui.en['footer.contact']}`,
    [
      `- ${link(ui.en['footer.linkedin'], contact.linkedin, site)}`,
      `- ${link(ui.en['footer.resume'], withBase(contact.resume), site)}`,
      `- ${link(`${ui.pt['footer.resume']} (PT)`, withBase(footer.pt.resume), site)}`,
    ].join('\n'),
  ])}\n`;
}
