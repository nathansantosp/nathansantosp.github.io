/**
 * Limpa um .lottie (zip) para o site: extrai o JSON, converte as imagens para WebP
 * (qualidade 90, sem ampliar, no tamanho máximo de exibição), tira o que o
 * lottie_light não usa (efeitos), minifica o JSON e confere se continua válido.
 *
 * Usado pelo kind 'lottie' do media.mjs. Saída:
 *   <pasta>/data.json   animação, com `u` vazio e `p` = nome do arquivo (WebP) ao lado
 *   <pasta>/<hash>.webp imagens (iguais viram um arquivo só)
 *
 * Com `sharedDir` (7a), as imagens vão para uma pasta compartilhada entre as animações
 * (o nome é o hash do conteúdo, então a mesma imagem em duas animações vira um arquivo só) e
 * o `p` do data.json fica relativo a ela (`../_shared/<hash>.webp`). O lottie-web lê as
 * imagens em `assetsPath` + `p`, então o `assetsPath` (a pasta do data.json) continua valendo.
 * O nome da pasta compartilhada não pode ter "images/" (o lottie-web corta o caminho aí).
 *
 * No lottie-web, passe `path` apontando para o data.json (ou `assetsPath` com a
 * pasta, se usar animationData): as imagens são lidas dessa pasta.
 *
 * Sem dependências novas: o zip é aberto com `tar` (bsdtar, que vem no Windows e no
 * macOS) ou, se faltar, com `unzip`; o resto é sharp.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import sharp from 'sharp';

/** Chaves que só servem a ferramentas de edição ou a expressões (que o lottie_light não tem). */
const DROP_KEYS = new Set(['nm', 'mn', 'ln', 'cl', 'ix', 'ef', 'meta']);

const round = (n) => (Number.isInteger(n) ? n : Math.round(n * 1000) / 1000);

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (DROP_KEYS.has(key)) continue;
      out[key] = clean(v);
    }
    return out;
  }
  return typeof value === 'number' ? round(value) : value;
}

function unzip(file, dir) {
  for (const [cmd, args] of [
    ['tar', ['-xf', file, '-C', dir]],
    ['unzip', ['-q', '-o', file, '-d', dir]],
  ]) {
    const r = spawnSync(cmd, args, { encoding: 'utf8' });
    if (r.status === 0) return;
  }
  throw new Error('não consegui abrir o .lottie (precisa de tar ou unzip)');
}

/** Maior escala (em fração) com que cada asset de imagem aparece em uma camada. */
function maxLayerScale(json) {
  const scales = new Map();
  const visit = (layers) => {
    for (const L of layers ?? []) {
      if (L.ty !== 2 || !L.refId) continue;
      const k = L.ks?.s?.k;
      let m = 1;
      if (Array.isArray(k)) {
        const frames = typeof k[0] === 'object' ? k.flatMap((kf) => kf.s ?? []) : k;
        m = Math.max(1, ...frames.filter(Number.isFinite).map((n) => n / 100));
      }
      scales.set(L.refId, Math.max(scales.get(L.refId) ?? 1, m));
    }
  };
  visit(json.layers);
  for (const a of json.assets) visit(a.layers);
  return scales;
}

/**
 * @param {string} srcFile .lottie
 * @param {string} outDir pasta de saída (absoluta)
 * @param {{ displayWidth: number, sharedDir?: string }} opts largura em CSS px em que a animação
 *   aparece, no máximo; sharedDir: pasta (absoluta) das imagens compartilhadas, irmã de outDir
 * @returns {Promise<{ width: number, height: number, fr: number, ip: number, op: number, jsonBytes: number, imageBytes: number, images: number, effectsDropped: number }>}
 */
export async function processLottie(srcFile, outDir, opts) {
  const tmp = await mkdtemp(join(tmpdir(), 'lottie-'));
  try {
    const zip = join(tmp, 'in.lottie');
    await copyFile(srcFile, zip);
    const root = join(tmp, 'x');
    await mkdir(root);
    unzip(zip, root);

    const animDir = join(root, 'animations');
    const jsonName = (await readdir(animDir)).find((f) => f.endsWith('.json'));
    if (!jsonName) throw new Error('sem animação dentro do .lottie');
    const json = JSON.parse(await readFile(join(animDir, jsonName), 'utf8'));

    // 2x a largura de exibição, em relação ao tamanho da composição; nunca amplia.
    const factor = (2 * opts.displayWidth) / json.w;
    const layerScale = maxLayerScale(json);

    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    const imgDir = opts.sharedDir ?? outDir;
    await mkdir(imgDir, { recursive: true });
    const prefix = opts.sharedDir ? `../${basename(opts.sharedDir)}/` : '';

    let effectsDropped = 0;
    const countEf = (o) => {
      if (Array.isArray(o)) o.forEach(countEf);
      else if (o && typeof o === 'object') {
        if (Array.isArray(o.ef)) effectsDropped += o.ef.length;
        for (const v of Object.values(o)) countEf(v);
      }
    };
    countEf(json.layers);
    countEf(json.assets);

    // Imagens: só as que alguma camada usa.
    const used = new Set();
    const mark = (layers) => layers?.forEach((L) => L.refId && used.add(L.refId));
    mark(json.layers);
    json.assets.forEach((a) => mark(a.layers));

    const written = new Map(); // nome -> bytes
    const assets = [];
    for (const a of json.assets) {
      if (a.layers || a.p === undefined) {
        assets.push(a);
        continue;
      }
      if (!used.has(a.id)) continue;
      let input;
      if (String(a.p).startsWith('data:')) {
        input = Buffer.from(a.p.slice(a.p.indexOf(',') + 1), 'base64');
      } else {
        const rel = `${a.u ?? ''}${a.p}`.replace(/^\/+/, '');
        input = await readFile(join(root, rel));
      }
      const meta = await sharp(input).metadata();
      const cap = Math.ceil(a.w * (layerScale.get(a.id) ?? 1) * factor);
      let img = sharp(input);
      if (meta.width > cap) img = img.resize({ width: cap });
      const webp = await img.webp({ quality: 90, alphaQuality: 100, effort: 6 }).toBuffer();
      const keepOriginal = meta.width <= cap && input.length < webp.length;
      const data = keepOriginal ? input : webp;
      const ext = keepOriginal ? (meta.format === 'jpeg' ? 'jpg' : meta.format) : 'webp';
      const name = `${createHash('sha1').update(data).digest('hex').slice(0, 10)}.${ext}`;
      if (!written.has(name)) {
        await writeFile(join(imgDir, name), data);
        written.set(name, data.length);
      }
      assets.push({ ...a, u: '', p: prefix + name, e: 0 });
    }
    json.assets = assets;

    const out = clean(json);
    const text = JSON.stringify(out);
    await writeFile(join(outDir, 'data.json'), text);

    // Confere: abre de volta, campos obrigatórios, refId e imagens existentes.
    const back = JSON.parse(text);
    for (const key of ['v', 'fr', 'ip', 'op', 'w', 'h', 'layers', 'assets']) {
      if (back[key] === undefined) throw new Error(`JSON final sem "${key}"`);
    }
    const ids = new Set(back.assets.map((a) => a.id));
    const check = (layers) => {
      for (const L of layers ?? [])
        if (L.refId && !ids.has(L.refId)) throw new Error(`refId perdido: ${L.refId}`);
    };
    check(back.layers);
    back.assets.forEach((a) => {
      check(a.layers);
      if (a.p !== undefined && !a.layers && !existsSync(join(outDir, a.p))) {
        throw new Error(`imagem ausente: ${a.p}`);
      }
    });
    if (back.layers.length !== json.layers.length) throw new Error('camadas mudaram');

    return {
      width: back.w,
      height: back.h,
      fr: back.fr,
      ip: back.ip,
      op: back.op,
      jsonBytes: Buffer.byteLength(text),
      imageBytes: [...written.values()].reduce((s, n) => s + n, 0),
      images: written.size,
      effectsDropped,
    };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}
