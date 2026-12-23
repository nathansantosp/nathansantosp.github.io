/**
 * Um vídeo da página como dado estruturado (VideoObject do schema.org), para os
 * buscadores saberem o que ele mostra. A capa é o poster, em até 1200px.
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { htmlLang, type Locale } from '../i18n/ui';

export interface VideoInfo {
  /** Endereço do arquivo, já com a base do site. */
  src: string;
  poster: ImageMetadata;
  /** O que o vídeo mostra; o começo, até o primeiro ":" ou ",", vira o nome. */
  label: string;
  /** Dia em que entrou no ar (AAAA-MM-DD). */
  uploaded: string;
  seconds: number;
}

export async function videoSchema(video: VideoInfo, locale: Locale, site: URL | undefined) {
  const poster = await getImage({
    src: video.poster,
    format: 'webp',
    width: Math.min(video.poster.width, 1200),
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: (video.label.split(/[:,]/)[0] ?? video.label).trim(),
    description: video.label,
    thumbnailUrl: new URL(poster.src, site).href,
    contentUrl: new URL(video.src, site).href,
    uploadDate: `${video.uploaded}T12:00:00-03:00`,
    duration: `PT${video.seconds}S`,
    inLanguage: htmlLang[locale],
  };
}
