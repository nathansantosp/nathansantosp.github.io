/**
 * Poda de dist/_astro depois do `astro build` (7a).
 *
 * Todo `import foto from '…webp'` faz o Vite/Astro emitir o arquivo ORIGINAL
 * (sem sufixo de largura, ex.: `capa.BInr3cpa.webp`) em dist/_astro, mesmo quando
 * a página só usa as variantes que o getImage gera (`capa.BInr3cpa_Z26OLL.avif`).
 * Esses originais nunca são pedidos (~60 arquivos, 5,7 MB) e o Astro não tem
 * opção para não emiti-los. Aqui, depois do build, apagamos as imagens de
 * dist/_astro que nenhum HTML, CSS, JS ou JSON do dist cita.
 *
 * Só mexe em dist/_astro e só em imagens raster; nada de public/ nem dos originais.
 */
import { readFile, readdir, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url);
const astroDir = new URL('_astro/', dist);
if (!existsSync(astroDir)) {
  console.log('prune-dist: sem dist/_astro, nada a fazer.');
  process.exit(0);
}

const IMAGE = /\.(webp|avif|png|jpe?g|gif)$/i;
const TEXT = /\.(html|css|js|mjs|json|xml|txt|webmanifest|svg)$/i;

let text = '';
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !TEXT.test(entry.name)) continue;
  text += await readFile(join(entry.parentPath, entry.name), 'utf8');
}

let count = 0;
let bytes = 0;
for (const name of await readdir(astroDir)) {
  if (!IMAGE.test(name) || text.includes(name)) continue;
  const file = new URL(name, astroDir);
  bytes += (await stat(file)).size;
  await rm(file);
  count += 1;
}
console.log(
  `prune-dist: ${count} imagem(ns) órfã(s) removida(s) de dist/_astro (${(bytes / 1048576).toFixed(2)} MB).`,
);
