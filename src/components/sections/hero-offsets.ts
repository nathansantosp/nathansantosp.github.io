/*
 * Recuos óticos do nome do hero (D54: ajuste local do Hero, fora dos tokens).
 * Em em do Display, para valer em qualquer tamanho. O Hero aplica pelo
 * define:vars; o styleguide lê daqui para a demonstração do display-hero.
 *
 * Medido no navegador (Titillium Web 700, tracking −0,04em, varrendo os pixels
 * de um canvas em 1000px):
 *   nathan: o desenho do "n" começa 0,062em depois da caixa; o recuo puxa a
 *           linha para a esquerda, e o traço encosta na margem.
 *   santos: alinhado à direita (D95); o desenho do último "s" passa 0,0055em
 *           da caixa; o recuo põe o traço na margem.
 * Mudou peso, tracking ou fonte: meça de novo.
 */
export const heroOffsets = {
  /** margin-inline-start de "nathan", em em. */
  nathan: -0.062,
  /** margin-inline-end de "santos", em em. */
  santosEnd: 0.006,
} as const;

/** As duas variáveis locais, prontas para define:vars ou um atributo style. */
export const heroOffsetVars = {
  'hero-offset-nathan': `${heroOffsets.nathan}em`,
  'hero-offset-santos-end': `${heroOffsets.santosEnd}em`,
} as const;
