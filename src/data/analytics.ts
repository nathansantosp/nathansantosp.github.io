/**
 * Medição de visitas sem cookies, com o Umami (D277). O script entra em toda
 * página por scripts/track.ts e só envia dados no domínio publicado: no ambiente
 * local e no preview, nada é contado.
 */
export const analytics = {
  src: 'https://cloud.umami.is/script.js',
  /** Público por natureza: aparece no HTML de qualquer site que usa o Umami. */
  websiteId: '1b77808b-34f2-404e-bdea-38d63ab69ee2',
  domains: 'nathansantos.design',
  /** Função global (scripts/track.ts) que revisa cada envio antes de sair. */
  beforeSend: 'umamiBeforeSend',
} as const;

/**
 * Chave do sessionStorage com a origem da visita durante o redirecionamento
 * PT → EN da home (D240). Sem ela, quem chega do LinkedIn com o navegador em
 * inglês contaria como vindo do próprio site. É apagada na leitura.
 */
export const REFERRER_STORAGE_KEY = 'visit-referrer';
