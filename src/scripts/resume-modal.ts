/*
 * Prévia do currículo (ResumeModal.astro, D78).
 *
 * Melhoria progressiva: o link do rodapé (a[data-resume-open]) é um <a href
 * download> e continua assim. Só com JavaScript, e só onde o navegador mostra
 * PDF dentro da página (navigator.pdfViewerEnabled === true), o clique abre o
 * <dialog> com o PDF. Onde não há leitor (a maioria dos celulares), nada é
 * interceptado e o link baixa direto. Ctrl, Cmd, Shift, Alt e clique do meio
 * também seguem o comportamento nativo do link.
 *
 * O iframe só recebe o src na abertura (a home não paga o PDF) e o perde no
 * fim da saída. O PDF é o do link que abriu (o rodapé escolhe pelo idioma), e
 * o botão de baixar aponta para o mesmo arquivo.
 *
 * Fecha com Esc, com o botão e com clique no fundo; o foco volta ao link que
 * abriu. O fundo não rola: o atributo data-modal-open no <html> trava o
 * overflow (CSS do componente). Entrada e saída são só opacidade, no CSS
 * (data-state); sem ResizeObserver nem medição: nada é lido do layout.
 *
 * Limite do navegador: com o foco dentro do leitor de PDF, o Esc é do leitor e
 * não chega à página. O foco entra no botão de fechar, então o Esc funciona
 * até a pessoa clicar dentro do PDF.
 */

// Hint de abertura do leitor nativo: sem a barra e sem o painel lateral, que
// ficariam sob os botões flutuantes. Navegadores que não entendem ignoram.
const VIEWER_HASH = '#toolbar=0&navpanes=0';
// Rede de segurança caso o transitionend não chegue (aba em segundo plano).
const CLOSE_FALLBACK_MS = 600;

export function setupResumeModal(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-resume-modal]');
  if (!dialog) return;

  const frame = dialog.querySelector<HTMLIFrameElement>('[data-resume-frame]');
  const download = dialog.querySelector<HTMLAnchorElement>('[data-resume-download]');
  const closeButton = dialog.querySelector<HTMLElement>('[data-resume-close]');
  if (!frame || !download || !closeButton) return;

  const root = document.documentElement;
  let opener: HTMLElement | null = null;
  let closing = false;
  let fallback = 0;

  function open(link: HTMLAnchorElement): void {
    if (dialog!.open) return;
    opener = link;
    download!.href = link.href;
    frame!.src = `${link.href}${VIEWER_HASH}`;
    root.setAttribute('data-modal-open', '');
    dialog!.removeAttribute('data-state');
    dialog!.showModal();
    closeButton!.focus({ preventScroll: true });
    // Uma leitura de estilo fixa a opacidade 0; só então o estado "open" liga a transição.
    void getComputedStyle(dialog!).opacity;
    dialog!.setAttribute('data-state', 'open');
  }

  function finish(): void {
    if (!closing) return;
    closing = false;
    window.clearTimeout(fallback);
    dialog!.removeAttribute('data-state');
    dialog!.close();
    frame!.removeAttribute('src');
    root.removeAttribute('data-modal-open');
    opener?.focus({ preventScroll: true });
    opener = null;
  }

  function close(): void {
    if (!dialog!.open || closing) return;
    closing = true;
    dialog!.setAttribute('data-state', 'closing');
    // Termina quando a opacidade do painel acaba; o fallback cobre o resto.
    fallback = window.setTimeout(finish, CLOSE_FALLBACK_MS);
  }

  dialog.addEventListener('transitionend', (event) => {
    if (event.target === dialog && event.propertyName === 'opacity') finish();
  });

  // Esc: o <dialog> fecharia seco; fechamos pela saída em fade.
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  closeButton.addEventListener('click', close);

  // Clique no fundo: o alvo é o próprio <dialog> (o ::backdrop e o painel sem
  // filhos sob o ponteiro). Exige o pressionar também no fundo, para um
  // arrastar de seleção que termina fora não fechar.
  let pressedOnBackdrop = false;
  dialog.addEventListener('pointerdown', (event) => {
    pressedOnBackdrop = event.target === dialog;
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && pressedOnBackdrop) close();
    pressedOnBackdrop = false;
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (navigator.pdfViewerEnabled !== true) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
      'a[data-resume-open]',
    );
    if (!link) return;
    event.preventDefault();
    open(link);
  });
}
