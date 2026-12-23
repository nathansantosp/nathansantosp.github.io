/*
 * Salto suave até uma âncora da própria página (índice do case, D162; links do header,
 * D308). O link segue nativo: o endereço, o :target e o ponto de partida do Tab vão para
 * o destino. Aqui só entra o scroll-behavior: smooth no <html>, e só durante o salto,
 * para não suavizar os outros scrolls da página (a timeline, a volta do histórico).
 * Quem chama confere o movimento reduzido: com ele, o salto é seco.
 */
const FALLBACK_MS = 1500; // devolve o scroll-behavior se o scrollend não vier

const root = document.documentElement;
let fallback = 0;

const restore = () => {
  window.clearTimeout(fallback);
  window.removeEventListener('scrollend', restore);
  root.style.removeProperty('scroll-behavior');
};

/** Chame no clique, antes de o navegador seguir o link. */
export function smoothJump(): void {
  root.style.scrollBehavior = 'smooth';
  window.clearTimeout(fallback);
  fallback = window.setTimeout(restore, FALLBACK_MS);
  window.addEventListener('scrollend', restore, { once: true });
}

/** Clique simples, sem tecla nem outro botão: o que o navegador abre na mesma aba. */
export function isPlainClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
