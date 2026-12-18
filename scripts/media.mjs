/**
 * Script de mídia.
 *
 * Lê os originais da pasta-raiz do portfólio (../assets e ../refs) e grava em
 * www/ só o que o site usa, no tamanho certo e sem metadados. Isso também tira
 * os metadados de proveniência (C2PA) que vêm nos arquivos baixados.
 *
 *   npm run media            processa tudo o que está em media.config.mjs
 *   npm run media -- --dry   confere o manifesto e só lista o que seria feito
 *   npm run media -- --only=<trecho>   processa só os itens cujo `out` contém o trecho
 *                            (ex.: --only=og/home); o manifesto inteiro é conferido igual
 *
 * Antes de gravar, confere o manifesto inteiro, inclusive as pastas: `src`
 * só em assets/ ou refs/, `out` só em public/ ou src/assets/. Se algo não
 * bater, para sem mexer em nada. Um item que falhar não impede os outros, e o
 * resumo no fim diz quantos falharam. Por último, lista os arquivos de
 * public/ e src/assets/ que não têm item no manifesto.
 *
 * kind 'video' usa o ffmpeg-static (devDependency). Se o binário faltar depois de um
 * npm install (scripts de instalação bloqueados), rode uma vez: npm rebuild ffmpeg-static
 * (ou: node node_modules/ffmpeg-static/install.js). O vídeo só é recodificado quando o
 * original ou o manifesto são mais novos que a saída.
 *
 * kind 'lottie' abre o .lottie (zip), converte as imagens para WebP, tira efeitos que o
 * lottie_light ignora e minifica (veja lottie.mjs). Grava data.json + imagens numa pasta e
 * anota largura, largura máxima de exibição, quadros e o quadro estático (`still`, movimento reduzido) em
 * src/assets/lottie-info.json, que o código do site importa.
 *
 * Não usa nada fora do projeto: o sharp vem pelo npm, em Windows e Mac.
 * O site não depende deste script para o build; os arquivos gerados ficam no git.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import jobs from './media.config.mjs';
import { processLottie } from './lottie.mjs';

const WWW = new URL('../', import.meta.url);
const ROOT = new URL('../../', import.meta.url);
const dry = process.argv.includes('--dry');
const only = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length);

/** Extensões aceitas em `out` para cada formato de imagem. */
const EXTENSIONS = { webp: ['.webp'], png: ['.png'], jpeg: ['.jpg', '.jpeg'] };

/** @param {number} bytes */
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

/** @param {unknown} size */
const isIconSize = (size) => Number.isInteger(size) && Number(size) >= 1 && Number(size) <= 256;

/**
 * Caminho relativo, com barras normais, sem '.' nem '..', dentro de uma das pastas.
 * Assim o manifesto nunca grava por cima de um original nem fora do projeto.
 * @param {string} path
 * @param {string[]} roots
 */
const isWithin = (path, roots) =>
  !path.includes('\\') &&
  !/^[a-z][a-z0-9+.-]*:/i.test(path) &&
  path.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..') &&
  roots.some((root) => path.startsWith(root));

/**
 * Confere um item do manifesto. Devolve os problemas encontrados (vazio se estiver certo).
 * @param {any} job
 * @returns {string[]}
 */
function problemsOf(job) {
  if (typeof job?.src !== 'string' || typeof job?.out !== 'string') {
    return ['precisa de `src` e `out`'];
  }

  /** @type {string[]} */
  const problems = [];
  if (!isWithin(job.src, ['assets/', 'refs/'])) {
    problems.push('`src` precisa ser um caminho relativo dentro de assets/ ou refs/');
  }
  if (!isWithin(job.out, ['public/', 'src/assets/'])) {
    problems.push('`out` precisa ser um caminho relativo dentro de public/ ou src/assets/');
  }
  const ext = extname(job.out).toLowerCase();

  if (job.kind === 'svg') {
    if (extname(job.src).toLowerCase() !== '.svg' || ext !== '.svg') {
      problems.push('kind "svg" pede `src` e `out` em .svg');
    }
  } else if (job.kind === 'ico') {
    if (ext !== '.ico') problems.push('kind "ico" pede `out` em .ico');
    if (!Array.isArray(job.sizes) || job.sizes.length === 0 || !job.sizes.every(isIconSize)) {
      problems.push('`sizes` precisa ser uma lista de inteiros entre 1 e 256');
    }
  } else if (job.kind === 'image') {
    const allowed = Object.hasOwn(EXTENSIONS, job.format) ? EXTENSIONS[job.format] : undefined;
    if (!allowed) {
      problems.push(`format "${job.format}" não existe; use webp, png ou jpeg`);
    } else if (!allowed.includes(ext)) {
      problems.push(`format "${job.format}" pede \`out\` em ${allowed.join(' ou ')}`);
    }
    if (!Number.isInteger(job.width) || job.width <= 0) {
      problems.push('`width` precisa ser um inteiro maior que zero');
    }
    if (
      job.quality !== undefined &&
      !(Number.isInteger(job.quality) && job.quality >= 1 && job.quality <= 100)
    ) {
      problems.push('`quality` vai de 1 a 100');
    }
  } else if (job.kind === 'og') {
    const allowed =
      job.format === 'png' ? ['.png'] : job.format === 'jpeg' ? ['.jpg', '.jpeg'] : undefined;
    if (!allowed) problems.push('kind "og" pede format png ou jpeg');
    else if (!allowed.includes(ext))
      problems.push(`format "${job.format}" pede \`out\` em ${allowed.join(' ou ')}`);
  } else if (job.kind === 'video') {
    if (ext !== '.mp4') problems.push('kind "video" pede `out` em .mp4');
    if (extname(job.src).toLowerCase() !== '.mp4') problems.push('kind "video" pede `src` em .mp4');
    if (typeof job.poster !== 'string' || !isWithin(job.poster, ['src/assets/'])) {
      problems.push('`poster` precisa ser um caminho .webp dentro de src/assets/');
    } else if (extname(job.poster).toLowerCase() !== '.webp') {
      problems.push('`poster` precisa terminar em .webp');
    }
    if (!Number.isInteger(job.width) || job.width <= 0) {
      problems.push('`width` precisa ser um inteiro maior que zero');
    }
    if (!Number.isInteger(job.crf) || job.crf < 18 || job.crf > 35) {
      problems.push('`crf` vai de 18 a 35 (menor = mais qualidade)');
    }
    if (typeof job.posterAt !== 'number' || job.posterAt < 0) {
      problems.push('`posterAt` é o segundo do quadro do poster (0 ou mais)');
    }
  } else if (job.kind === 'lottie') {
    if (extname(job.src).toLowerCase() !== '.lottie')
      problems.push('kind "lottie" pede `src` em .lottie');
    if (!job.out.endsWith('/data.json'))
      problems.push('kind "lottie" pede `out` terminando em /data.json');
    if (!Number.isInteger(job.displayWidth) || job.displayWidth <= 0) {
      problems.push('`displayWidth` é a largura máxima de exibição em px (inteiro)');
    }
    if (!Number.isInteger(job.still) || job.still < 0) {
      problems.push('`still` é o número do quadro estático (inteiro, 0 ou mais)');
    }
  } else if (job.kind === 'frame') {
    if (!['.mp4', '.gif'].includes(extname(job.src).toLowerCase())) {
      problems.push('kind "frame" pede `src` em .mp4 ou .gif');
    }
    if (ext !== '.webp' || !isWithin(job.out, ['src/assets/'])) {
      problems.push('kind "frame" pede `out` em .webp dentro de src/assets/');
    }
    if (!Number.isInteger(job.width) || job.width <= 0) {
      problems.push('`width` precisa ser um inteiro maior que zero');
    }
    if (job.matte !== undefined && typeof job.matte !== 'boolean') {
      problems.push('`matte` é true ou false');
    }
    if (typeof job.at !== 'number' || job.at < 0) {
      problems.push('`at` é o segundo do quadro (0 ou mais)');
    }
  } else if (job.kind === 'colors') {
    if (!['.mp4', '.gif'].includes(extname(job.src).toLowerCase())) {
      problems.push('kind "colors" pede `src` em .mp4 ou .gif');
    }
    if (ext !== '.json' || !isWithin(job.out, ['src/assets/'])) {
      problems.push('kind "colors" pede `out` em .json dentro de src/assets/');
    }
    if (!Number.isInteger(job.samples) || job.samples < 2 || job.samples > 400) {
      problems.push('`samples` é o número de cores (inteiro de 2 a 400)');
    }
  } else if (job.kind === 'copy') {
    // Copia como está: a extensão de `out` tem que ser a mesma do original.
    if (extname(job.src).toLowerCase() !== ext) {
      problems.push('kind "copy" pede `src` e `out` com a mesma extensão');
    }
  } else {
    problems.push(
      `kind "${job.kind}" não existe; use svg, ico, image, og, copy, video, frame, colors ou lottie`,
    );
  }

  return problems;
}

/**
 * Fundo preto → transparente (kind 'frame' com `matte`): o MP4 de um Lottie de
 * fundo transparente sai sobre preto. Só o preto ligado à borda do quadro vira
 * transparente (busca em largura a partir das bordas), então o preto de dentro
 * da arte (texto, fotos) fica. Na franja de 2px em volta, a borda suavizada
 * contra o preto: alfa = o maior canal / 255, e a cor dividida pelo alfa (vale
 * para arte clara ou de cor viva na borda, como os cards dos componentes).
 * @param {Buffer} data RGBA
 * @param {number} w
 * @param {number} h
 */
function blackToAlpha(data, w, h) {
  const BLACK = 12;
  const n = w * h;
  const max = (i) => Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const push = (i) => {
    if (bg[i] || max(i) > BLACK) return;
    bg[i] = 1;
    queue[tail++] = i;
  };
  for (let x = 0; x < w; x += 1) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < n - w) push(i + w);
  }
  const out = Buffer.from(data);
  for (let i = 0; i < n; i += 1) {
    if (bg[i]) {
      out[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    const y = (i - x) / w;
    let edge = false;
    for (let dy = -2; dy <= 2 && !edge; dy += 1) {
      for (let dx = -2; dx <= 2 && !edge; dx += 1) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < w && yy >= 0 && yy < h && bg[yy * w + xx]) edge = true;
      }
    }
    if (!edge) continue;
    const a = max(i) / 255;
    if (a <= 0) {
      out[i * 4 + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c += 1) out[i * 4 + c] = Math.min(255, Math.round(data[i * 4 + c] / a));
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return out;
}

/**
 * Troca as cores fixas do SVG por currentColor, para o CSS controlar a cor.
 * Não mexe em `none`, `transparent`, referências `url(#…)` nem no conteúdo de
 * <mask>. Cor dentro de `style`, bloco <style> ou atributo fora do formato
 * fill="…" (aspas simples, espaço no "=") não dá para trocar com segurança:
 * nesses casos o item falha e pede para limpar o SVG na origem.
 * @param {string} svg
 */
function toCurrentColor(svg) {
  if (/<style[\s>]/i.test(svg)) {
    throw new Error('o SVG tem bloco <style>; limpe as cores na origem');
  }
  if (/\sstyle\s*=\s*("[^"]*|'[^']*)\b(fill|stroke)\s*:/i.test(svg)) {
    throw new Error('o SVG tem cor dentro de style="…"; limpe as cores na origem');
  }
  const attributes = svg.match(/(?<![\w-])(fill|stroke)\s*=/gi)?.length ?? 0;
  const standard = svg.match(/(?<![\w-])(fill|stroke)="/g)?.length ?? 0;
  if (attributes !== standard) {
    throw new Error(
      'o SVG tem fill ou stroke fora do formato fill="…" (aspas simples ou espaço no "="); limpe as cores na origem',
    );
  }
  return svg.replace(
    /<mask\b[\s\S]*?<\/mask>|(?<![\w-])(fill|stroke)="(?!none"|transparent"|url\()[^"]*"/g,
    (match, attr) => (attr ? `${attr}="currentColor"` : match),
  );
}

/**
 * Monta um .ico com PNGs dentro (formato aceito por todos os navegadores atuais).
 * @param {Array<{ size: number, data: Buffer }>} pngs
 */
function packIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reservado
  header.writeUInt16LE(1, 2); // tipo: ícone
  header.writeUInt16LE(pngs.length, 4);

  const entries = Buffer.alloc(16 * pngs.length);
  let offset = header.length + entries.length;
  pngs.forEach(({ size, data }, index) => {
    const at = index * 16;
    entries.writeUInt8(size >= 256 ? 0 : size, at); // largura
    entries.writeUInt8(size >= 256 ? 0 : size, at + 1); // altura
    entries.writeUInt16LE(1, at + 4); // planos
    entries.writeUInt16LE(32, at + 6); // bits por pixel
    entries.writeUInt32LE(data.length, at + 8);
    entries.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });

  return Buffer.concat([header, entries, ...pngs.map(({ data }) => data)]);
}

if (!existsSync(new URL('assets/', ROOT))) {
  console.error(
    'Não encontrei a pasta assets/ acima de www/. O script precisa da pasta-raiz do portfólio completa.',
  );
  process.exit(1);
}

// 1. Confere o manifesto inteiro antes de gravar qualquer coisa.
const outs = new Set();
const invalid = [];
jobs.forEach((job, index) => {
  const label = `item ${index + 1}${typeof job?.out === 'string' ? ` (${job.out})` : ''}`;
  for (const problem of problemsOf(job)) invalid.push(`✗ ${label}: ${problem}`);
  if (typeof job?.out === 'string') {
    // Windows e Mac não diferenciam maiúsculas: "Capa.webp" e "capa.webp" são o mesmo arquivo.
    const key = job.out.toLowerCase();
    if (outs.has(key)) invalid.push(`✗ ${label}: \`out\` repetido`);
    outs.add(key);
  }
  if (typeof job?.poster === 'string') {
    const key = job.poster.toLowerCase();
    if (outs.has(key)) invalid.push(`✗ ${label}: \`poster\` repetido`);
    outs.add(key);
  }
});

if (invalid.length > 0) {
  console.error(invalid.join('\n'));
  console.error('\nCorrija o manifesto em scripts/media.config.mjs. Nada foi gravado.');
  process.exit(1);
}

// 2. Processa item por item; uma falha não impede os outros.
// As imagens dos Lotties vão para uma pasta compartilhada (_shared, ao lado das animações): ao
// processar todos, ela é refeita do zero (nada de imagem velha sobrando).
if (!dry && !only) {
  for (const dir of new Set(
    jobs.filter((j) => j.kind === 'lottie').map((j) => dirname(dirname(j.out)) + '/_shared'),
  )) {
    await rm(new URL(dir, WWW), { recursive: true, force: true });
  }
}
let failures = 0;
/** @type {Record<string, object>} */
const lottieInfo = {};

for (const job of jobs) {
  if (only && !job.out.includes(only)) continue;
  const src = new URL(job.src, ROOT);
  const out = new URL(job.out, WWW);

  if (!existsSync(src)) {
    console.error(`✗ original não encontrado: ${job.src}`);
    failures += 1;
    continue;
  }

  if (dry) {
    console.log(`· ${job.src} → ${job.out}`);
    continue;
  }

  if (job.kind === 'video') {
    // Pula se a saída já está em dia (mais nova que o original e que o manifesto).
    const poster = new URL(job.poster, WWW);
    if (existsSync(out) && existsSync(poster)) {
      const newest = Math.max(
        (await stat(src)).mtimeMs,
        (await stat(new URL('./media.config.mjs', import.meta.url))).mtimeMs,
      );
      if ((await stat(out)).mtimeMs >= newest && (await stat(poster)).mtimeMs >= newest) {
        console.log(`= ${job.out}  (em dia)`);
        continue;
      }
    }
  }

  try {
    await mkdir(dirname(fileURLToPath(out)), { recursive: true });

    if (job.kind === 'lottie') {
      const dir = dirname(fileURLToPath(out));
      const r = await processLottie(fileURLToPath(src), dir, {
        displayWidth: job.displayWidth,
        sharedDir: join(dirname(dir), '_shared'),
      });
      if (job.still >= r.op)
        throw new Error(`still ${job.still} fora da animação (0 a ${r.op - 1})`);
      lottieInfo[dirname(job.out).split('/').pop()] = {
        width: r.width,
        height: r.height,
        displayWidth: job.displayWidth,
        fr: r.fr,
        frames: r.op - r.ip,
        still: job.still,
        bytes: r.jsonBytes + r.imageBytes,
      };
      console.log(
        `  ${r.images} imagens, JSON ${kb(r.jsonBytes)}, ${r.effectsDropped} efeitos removidos`,
      );
      const before = await stat(src);
      console.log(`✓ ${job.out}  (${kb(before.size)} → ${kb(r.jsonBytes + r.imageBytes)})`);
      continue;
    }
    if (job.kind === 'copy') {
      // Copia como está (PDF, por exemplo): sem conversão nem limpeza de metadados.
      await copyFile(src, out);
    } else if (job.kind === 'svg') {
      const svg = await readFile(src, 'utf8');
      // Regra do Klubi: SVG com foto embutida nunca vai para o site.
      if (/<image\b[^>]*\bhref\s*=\s*["']\s*data:/i.test(svg)) {
        throw new Error('o SVG tem imagem embutida (data:); exporte a imagem e use o kind "image"');
      }
      await writeFile(out, job.currentColor ? toCurrentColor(svg) : svg);
    } else if (job.kind === 'ico') {
      const pngs = await Promise.all(
        job.sizes.map(async (size) => ({
          size,
          data: await sharp(fileURLToPath(src), { density: 384 })
            .resize(size, size)
            .png()
            .toBuffer(),
        })),
      );
      await writeFile(out, packIco(pngs));
    } else if (job.kind === 'video') {
      // MP4 H.264 sem áudio, yuv420p, +faststart (toca assim que baixa o começo).
      const ffmpeg = createRequire(import.meta.url)('ffmpeg-static');
      if (!ffmpeg || !existsSync(ffmpeg)) {
        throw new Error('ffmpeg-static sem binário; rode: npm rebuild ffmpeg-static');
      }
      const run = (args) => {
        const r = spawnSync(ffmpeg, ['-v', 'error', '-y', ...args], { encoding: 'utf8' });
        if (r.status !== 0) throw new Error(`ffmpeg falhou: ${r.stderr || r.error}`);
      };
      run([
        '-i',
        fileURLToPath(src),
        '-an',
        '-vf',
        `scale=${job.width}:-2:flags=lanczos`,
        '-c:v',
        'libx264',
        '-preset',
        'veryslow',
        '-crf',
        String(job.crf),
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-map_metadata',
        '-1',
        fileURLToPath(out),
      ]);
      // Poster: um quadro em PNG (sem perdas) e o sharp converte para WebP.
      const poster = new URL(job.poster, WWW);
      await mkdir(dirname(fileURLToPath(poster)), { recursive: true });
      const frame = fileURLToPath(new URL(`${job.poster}.tmp.png`, WWW));
      run(['-ss', String(job.posterAt), '-i', fileURLToPath(src), '-frames:v', '1', frame]);
      await sharp(frame)
        .resize({ width: job.width, withoutEnlargement: true })
        .webp({ quality: 88, effort: 6 })
        .toFile(fileURLToPath(poster));
      await rm(frame);
      console.log(`✓ ${job.poster}  (${kb((await stat(poster)).size)})`);
    } else if (job.kind === 'colors') {
      const ffmpeg = createRequire(import.meta.url)('ffmpeg-static');
      if (!ffmpeg || !existsSync(ffmpeg)) {
        throw new Error('ffmpeg-static sem binário; rode: npm rebuild ffmpeg-static');
      }
      // Uma cor por quadro, em cada borda (faixa de 1,2% da largura e 8% da altura, no meio
      // da altura: sem cantos arredondados nem barra de status), reduzida a 1 pixel.
      const strip = (x) => {
        const r = spawnSync(
          ffmpeg,
          [
            '-v',
            'error',
            '-i',
            fileURLToPath(src),
            '-vf',
            `crop=iw*0.012:ih*0.08:${x}:ih*0.46,scale=1:1:flags=area,format=rgb24`,
            '-f',
            'rawvideo',
            '-fps_mode',
            'passthrough',
            '-',
          ],
          { maxBuffer: 64 * 1024 * 1024 },
        );
        if (r.status !== 0) throw new Error(`ffmpeg falhou: ${r.stderr}`);
        return r.stdout;
      };
      const left = strip('0');
      const right = strip('iw-iw*0.012');
      const n = Math.floor(Math.min(left.length, right.length) / 3);
      if (n < 2) throw new Error('quadros de menos');
      const frameColor = (i) => [0, 1, 2].map((c) => (left[i * 3 + c] + right[i * 3 + c]) / 2);
      const hex = (rgb) =>
        '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
      const colors = [];
      for (let k = 0; k < job.samples; k += 1) {
        const pos = (k / (job.samples - 1)) * (n - 1); // progresso, não tempo
        const i = Math.floor(pos);
        const t = pos - i;
        const a = frameColor(i);
        const b = frameColor(Math.min(i + 1, n - 1));
        colors.push(hex(a.map((v, c) => v + (b[c] - v) * t)));
      }
      await writeFile(out, JSON.stringify({ frames: n, colors }) + '\n');
    } else if (job.kind === 'frame') {
      // Um quadro do vídeo (ou GIF) em PNG, sem perdas, e o sharp converte para WebP.
      const ffmpeg = createRequire(import.meta.url)('ffmpeg-static');
      if (!ffmpeg || !existsSync(ffmpeg)) {
        throw new Error('ffmpeg-static sem binário; rode: npm rebuild ffmpeg-static');
      }
      const frame = fileURLToPath(new URL(`${job.out}.tmp.png`, WWW));
      const r = spawnSync(
        ffmpeg,
        [
          '-v',
          'error',
          '-y',
          '-ss',
          String(job.at),
          '-i',
          fileURLToPath(src),
          '-frames:v',
          '1',
          frame,
        ],
        { encoding: 'utf8' },
      );
      if (r.status !== 0 || !existsSync(frame)) {
        throw new Error(`ffmpeg falhou: ${r.stderr || r.error || 'sem quadro nesse segundo'}`);
      }
      let image = sharp(frame);
      if (job.matte) {
        const { data, info } = await image
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        image = sharp(blackToAlpha(data, info.width, info.height), {
          raw: { width: info.width, height: info.height, channels: 4 },
        });
      }
      await image
        .resize({ width: job.width, withoutEnlargement: true })
        .webp({ quality: 88, alphaQuality: 90, effort: 6 })
        .toFile(fileURLToPath(out));
      await rm(frame);
    } else if (job.kind === 'og') {
      const W = 1200;
      const H = 630;
      // Cabe inteira (sem ampliar), com margem de 48px, centralizada sobre #111111.
      // bleed: sem margem (a arte já é 1200x630 e ocupa tudo); a transparência vira #111111.
      const margin = job.bleed ? 0 : 96;
      const cover = await sharp(fileURLToPath(src), { density: 384 })
        .rotate()
        .resize({
          width: W - margin,
          height: H - margin,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .toBuffer();
      let image = sharp({
        create: { width: W, height: H, channels: 3, background: '#111111' },
      }).composite([{ input: cover, gravity: 'centre' }]);
      image =
        job.format === 'png'
          ? image.png({ compressionLevel: 9 })
          : image.jpeg({ quality: 88, mozjpeg: true });
      await image.toFile(fileURLToPath(out));
    } else {
      // density só vale para originais em SVG: rasteriza com folga antes de reduzir.
      let image = sharp(fileURLToPath(src), { density: 384 })
        .rotate()
        .resize({ width: job.width, withoutEnlargement: true });

      if (job.format === 'png') image = image.png({ compressionLevel: 9 });
      else if (job.format === 'jpeg')
        image = image.jpeg({ quality: job.quality ?? 90, mozjpeg: true });
      else image = image.webp({ quality: job.quality ?? 90, effort: 6 });

      await image.toFile(fileURLToPath(out));
    }

    const [before, after] = await Promise.all([stat(src), stat(out)]);
    console.log(`✓ ${job.out}  (${kb(before.size)} → ${kb(after.size)})`);
  } catch (error) {
    console.error(`✗ ${job.src}: ${error instanceof Error ? error.message : String(error)}`);
    failures += 1;
  }
}

// Anota os dados das animações (só com tudo processado).
if (
  !dry &&
  Object.keys(lottieInfo).length > 0 &&
  jobs.filter((j) => j.kind === 'lottie').length === Object.keys(lottieInfo).length
) {
  const infoPath = new URL('src/assets/lottie-info.json', WWW);
  await mkdir(dirname(fileURLToPath(infoPath)), { recursive: true });
  await writeFile(infoPath, JSON.stringify(lottieInfo, null, 2) + '\n');
}

// 3. Aponta arquivos de public/ e src/assets/ sem item no manifesto.
// Arquivos que começam com ponto (como o .nojekyll) não vêm de assets/ nem de refs/ e ficam de fora.
const lottieDirs = jobs
  .filter((j) => j.kind === 'lottie')
  .flatMap((j) => {
    const dir = j.out.slice(0, -'data.json'.length);
    // a pasta compartilhada das imagens (7a) fica ao lado das animações
    return [dir.toLowerCase(), `${dirname(dir.slice(0, -1))}/_shared/`.toLowerCase()];
  });
const listed = new Set([
  'src/assets/lottie-info.json',
  ...jobs.flatMap((job) => [job.out, job.poster].filter(Boolean).map((p) => p.toLowerCase())),
]);
const unlisted = [];
for (const folder of ['public/', 'src/assets/']) {
  const dir = new URL(folder, WWW);
  if (!existsSync(dir)) continue;
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue;
    const path = relative(fileURLToPath(WWW), join(entry.parentPath, entry.name))
      .split(sep)
      .join('/');
    const lower = path.toLowerCase();
    if (!listed.has(lower) && !lottieDirs.some((d) => lower.startsWith(d))) unlisted.push(path);
  }
}
if (unlisted.length > 0) {
  console.log('\nSem item no manifesto (confira se não deviam vir de assets/ ou refs/):');
  for (const path of unlisted) console.log(`· ${path}`);
}

if (failures > 0) {
  console.error(`\n${failures} arquivo(s) com problema.`);
  process.exit(1);
}
