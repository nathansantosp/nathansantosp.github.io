/**
 * Dados das animações Lottie (etapa 5c) para o build: proporção, quadros e
 * quadro estático de src/assets/lottie-info.json (gerado pelo script de mídia,
 * kind 'lottie') e o poster, o quadro estático em WebP (kind 'frame'), em
 * src/assets/cases/<case>/lottie/<nome>.webp. O nome é a pasta do data.json
 * (ex.: '/media/klubi/lottie/tela-home/data.json' → 'tela-home').
 *
 * Um src que não está no lottie-info quebra o build (rode npm run media).
 */
import type { ImageMetadata } from 'astro';
import info from '../assets/lottie-info.json';

interface LottieData {
  width: number;
  height: number;
  /** Largura máxima de exibição em px (as imagens dentro estão em até 2x). */
  displayWidth: number;
  fr: number;
  frames: number;
  /** Quadro estático (movimento reduzido, D60). */
  still: number;
}

const posters = import.meta.glob<{ default: ImageMetadata }>('../assets/cases/*/lottie/*.webp', {
  eager: true,
});

export interface LottieInfo extends LottieData {
  name: string;
  poster?: ImageMetadata;
}

export function lottieInfo(src: string): LottieInfo {
  const name = src.split('/').at(-2) ?? '';
  const data = (info as Record<string, LottieData>)[name];
  if (!src.endsWith('/data.json') || !data) {
    throw new Error(`Lottie "${src}" não está em src/assets/lottie-info.json (npm run media).`);
  }
  const poster = Object.entries(posters).find(([path]) => path.endsWith(`/lottie/${name}.webp`));
  return { ...data, name, poster: poster?.[1].default };
}
