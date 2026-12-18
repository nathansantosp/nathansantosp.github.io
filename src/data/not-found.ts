/*
 * Textos da 404 (D245). Uma página só para os dois idiomas: o GitHub Pages
 * serve o /404.html da raiz para qualquer endereço que não existe, em qualquer
 * idioma e profundidade. Ela mostra um idioma por vez (src/pages/404.astro): o
 * do caminho (/en/…), senão a escolha guardada no PT/EN, senão o 1º idioma do
 * navegador, senão PT. Os links são absolutos (withBase), para funcionarem em
 * qualquer profundidade de URL.
 *
 * A lupa do hero desenha os textos de `notFound` em vetor (src/pages/404.astro
 * usa o mesmo efeito do hero): scripts/hero-glyphs.mjs lê as strings desse
 * objeto. Mudou um texto dele: rode `npm run glyphs` (o build confere). O
 * título e a descrição da aba (`notFoundMeta`) não passam pela lupa.
 */
import type { Locale } from '../i18n/ui';

export interface NotFoundText {
  /** O texto abaixo do "404". */
  message: string;
  /** O link para a home do idioma. */
  back: string;
}

export const notFound: Record<Locale, NotFoundText> = {
  pt: {
    message: 'Essa página não existe.',
    back: 'Página inicial',
  },
  en: {
    message: "This page doesn't exist.",
    back: 'Home',
  },
};

/** Título da aba e descrição da página, por idioma (sugestão, a validar). */
export const notFoundMeta: Record<Locale, { title: string; description: string }> = {
  pt: {
    title: 'Página não encontrada · Nathan Santos',
    description: notFound.pt.message,
  },
  en: {
    title: 'Page not found · Nathan Santos',
    description: notFound.en.message,
  },
};
