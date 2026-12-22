/*
 * Visitas e cliques medidos no Umami (D277), sem cookies.
 *
 * Marcação: data-track="Nome do evento" no link, e data-track-<nome>="valor"
 * para cada detalhe (data-track-case, data-track-local). Quando outro script
 * assume o clique (preventDefault), vale o nome de data-track-prevented: o
 * e-mail copiado em vez de aberto, a prévia do currículo em vez do download.
 * Sem esse atributo, um clique cancelado não conta (o deslize na timeline).
 *
 * Por que não o data-umami-event do próprio Umami: ele cancela o clique, espera
 * a resposta do servidor e só então abre o endereço. Isso abriria o programa de
 * e-mail depois de copiar e o PDF por cima da prévia. Aqui o clique só é lido,
 * e o envio (fetch com keepalive, do Umami) termina mesmo com a página saindo.
 *
 * Com o Umami bloqueado ou fora do ar, window.umami não existe e nada acontece.
 */
import { analytics, REFERRER_STORAGE_KEY } from '../data/analytics';

type EventData = Record<string, string>;
interface Payload {
  name?: string;
  referrer?: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    umami?: { track(name: string, data?: EventData): Promise<unknown> | void };
    umamiBeforeSend?: (type: string, payload: Payload) => Payload | undefined;
    /** Ligado pelo redirecionamento da home (Base.astro): esta página está de saída. */
    langRedirecting?: boolean;
  }
}

function takeReferrer(): string {
  try {
    const value = sessionStorage.getItem(REFERRER_STORAGE_KEY) ?? '';
    // A página que redireciona só guarda; quem lê e apaga é a de destino.
    if (!window.langRedirecting) sessionStorage.removeItem(REFERRER_STORAGE_KEY);
    return value;
  } catch {
    return '';
  }
}

const referrer = takeReferrer();

window[analytics.beforeSend] = (_type, payload) => {
  if (window.langRedirecting) return undefined;
  return referrer ? { ...payload, referrer } : payload;
};

function onClick(event: MouseEvent): void {
  const link = (event.target as Element | null)?.closest?.<HTMLElement>('[data-track]');
  if (!link) return;
  const { track, trackPrevented, ...rest } = link.dataset;
  const name = event.defaultPrevented ? trackPrevented : track;
  if (!name) return;
  const data: EventData = {};
  for (const [key, value] of Object.entries(rest)) {
    // trackCase → case, trackLocal → local.
    if (value && /^track[A-Z]/.test(key)) data[key.slice(5).toLowerCase()] = value;
  }
  void window.umami?.track(name, data);
}

// No window, depois dos ouvintes do document: o preventDefault deles já valeu.
window.addEventListener('click', onClick);
// O botão do meio abre em outra aba e não dispara click.
window.addEventListener('auxclick', (event) => {
  if (event.button === 1) onClick(event);
});

/*
 * O Umami entra por aqui, depois do load, e não por uma tag no HTML. Se o
 * servidor dele não responder, uma tag com defer seguraria os scripts do site,
 * e qualquer uma seguraria o load, que a timeline espera para ligar as
 * transições. Nesta ordem, o umamiBeforeSend também já existe quando a visita é
 * contada. A página que está de saída (redirecionamento) nem carrega o script.
 */
function loadUmami(): void {
  const script = document.createElement('script');
  script.src = analytics.src;
  script.dataset.websiteId = analytics.websiteId;
  script.dataset.domains = analytics.domains;
  script.dataset.excludeHash = 'true';
  script.dataset.beforeSend = analytics.beforeSend;
  document.head.append(script);
}

if (!window.langRedirecting) {
  if (document.readyState === 'complete') loadUmami();
  else window.addEventListener('load', loadUmami, { once: true });
}
