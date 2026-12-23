// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Styleguide só no ambiente local (decisão D22): a rota /styleguide existe
 * no `npm run dev` e fica fora do build que vai para o ar.
 * @type {import('astro').AstroIntegration}
 */
const styleguideLocal = {
  name: 'styleguide-local',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({
        pattern: '/styleguide',
        entrypoint: new URL('./src/styleguide/index.astro', import.meta.url),
      });
    },
  },
};

/** @typedef {{ weight: number, style: 'normal' | 'italic', src: [string] }} FontVariant */

/**
 * Um arquivo por peso e estilo. Só o subset latin: ele cobre todos os acentos
 * do português e a pontuação tipográfica (travessão, aspas curvas, reticências).
 * @returns {[FontVariant, ...FontVariant[]]}
 */
function titilliumVariants() {
  /** @type {FontVariant[]} */
  const variants = [];
  // 200 e 300 saíram (D233): sem uso; voltam junto com os tokens quando alguém precisar.
  for (const weight of [400, 600, 700, 900]) {
    for (const style of /** @type {const} */ (['normal', 'italic'])) {
      // Itálico só no 400: o único uso é o <em> do rodapé (peso regular). O styleguide
      // (local) mostra o <em> no mesmo peso.
      if (style === 'italic' && weight !== 400) continue;
      variants.push({
        weight,
        style,
        src: [`@fontsource/titillium-web/files/titillium-web-latin-${weight}-${style}.woff2`],
      });
    }
  }
  const [first, ...rest] = variants;
  if (!first) throw new Error('Nenhuma variante da Titillium Web encontrada.');
  return [first, ...rest];
}

// Os slugs dos cases que o Framer também servia na raiz (D266).
const OLD_CASE_SLUGS = [
  'klubi-native-app',
  'suitcase-design-system',
  'tc-navigation-pattern',
  'kenoby-psychometric-tests',
];

const SITE = 'https://nathansantos.design';

// A página do processo tem um endereço em cada idioma (o processPath do src/data/home.ts), e o
// sitemap só junta sozinho as páginas com o mesmo caminho (D312).
const PROCESS_LINKS = [
  { lang: 'pt-BR', url: `${SITE}/case/como-este-portfolio-foi-feito/` },
  { lang: 'en', url: `${SITE}/en/case/how-this-portfolio-was-made/` },
];

export default defineConfig({
  site: SITE,

  // Pastas com index.html e URLs terminando em "/", como o GitHub Pages serve.
  trailingSlash: 'always',

  // Espaços entre elementos seguem a regra do HTML (o padrão do Astro 7 remove
  // quebras de linha entre elementos, o que cola palavras destacadas no texto).
  compressHTML: true,

  // Estilos dentro do HTML: o GitHub Pages guarda a página por 10 minutos, e um deploy apaga
  // o CSS antigo. Com o CSS em arquivo, quem tinha a página guardada via o site desmontado.
  build: { inlineStylesheets: 'always' },

  // PT na raiz (/), EN em /en/.
  i18n: {
    locales: ['pt', 'en'],
    defaultLocale: 'pt',
    routing: { prefixDefaultLocale: false },
  },

  // Titillium Web sai dos arquivos do pacote @fontsource instalado pelo npm:
  // o build não depende de internet nem do Google Fonts.
  fonts: [
    {
      provider: fontProviders.local(),
      options: { variants: titilliumVariants() },
      name: 'Titillium Web',
      cssVariable: '--font-titillium',
      fallbacks: ['sans-serif'],
    },
  ],

  // D266: endereços antigos do Framer, sem /case/, levam aos cases novos.
  // No build estático, cada um vira uma página que redireciona (meta refresh)
  // e aponta o canonical para o destino.
  redirects: Object.fromEntries(OLD_CASE_SLUGS.map((slug) => [`/${slug}/`, `/case/${slug}/`])),

  prefetch: { prefetchAll: true },

  devToolbar: { enabled: false },

  integrations: [
    styleguideLocal,
    sitemap({
      filter: (page) =>
        !/\/404\/?$/.test(page) &&
        !OLD_CASE_SLUGS.some((slug) => new URL(page).pathname === `/${slug}/`),
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', en: 'en' } },
      serialize: (item) =>
        PROCESS_LINKS.some(({ url }) => url === item.url)
          ? { ...item, links: PROCESS_LINKS }
          : item,
    }),
  ],
});
