/** Tema claro ou escuro (D288). O escuro é o padrão (D10). */
export type Theme = 'dark' | 'light';

/** A escolha guardada no localStorage. O script do <head> (Base.astro) a lê antes de pintar. */
export const THEME_STORAGE_KEY = 'theme';

/** A cor da barra do navegador em cada tema: o --color-bg (tokens.css). */
export const themeColors: Record<Theme, string> = { dark: '#111111', light: '#ffffff' };
