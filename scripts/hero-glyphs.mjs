/**
 * Glifos da lupa do hero (D153).
 *
 * A lupa do hero (src/scripts/hero-loupe.ts) desenha o texto em vetor, com a
 * mesma deformação do olho de peixe das linhas do grid (D148). Para isso ela
 * precisa da forma de cada letra: este script lê os arquivos da Titillium Web
 * do pacote @fontsource (os mesmos que o site usa) e grava o contorno de cada
 * caractere do hero em src/data/hero-glyphs.json.
 *
 *   npm run glyphs            grava o JSON
 *   npm run glyphs -- --check só confere (o build roda assim e para se faltar
 *                             algum caractere ou se o JSON estiver velho)
 *
 * Os caracteres saem dos textos do hero (o objeto `hero` de cada arquivo em
 * src/data/, com os dois idiomas: hero.pt e hero.en em home.ts) e da 404 (o
 * objeto `notFound`, em not-found.ts: a 404 usa o mesmo efeito, D245) nos pesos
 * do nome e da chamada, de um conjunto fixo para as etiquetas do spec (o que o
 * hero-spec.ts escreve: nome do estilo, números, "·", "/", "−", "#", "%") e dos
 * números de display em contorno (o "404", no peso black). Só
 * ferramenta de desenvolvimento: nada daqui vai para o navegador além do JSON,
 * carregado só quando a lupa é criada. Sem dependências: o WOFF (1.0) é lido
 * com o zlib do Node.
 *
 * Formato: para cada peso, cada caractere vira um caminho em unidades da fonte
 * (y para cima), com M, L, Q e Z, como no SVG.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

const WWW = new URL('../', import.meta.url);
const OUT = new URL('src/data/hero-glyphs.json', WWW);
const FONT = (weight) =>
  new URL(
    `node_modules/@fontsource/titillium-web/files/titillium-web-latin-${weight}-normal.woff`,
    WWW,
  );
const check = process.argv.includes('--check');

/** Pesos do texto do hero (o nome e o destaque em 700, o resto em 400) e da etiqueta (600). */
const TEXT_WEIGHTS = [400, 700];
const LABEL_WEIGHT = 600;
/** Etiqueta do spec: nomes dos estilos, tamanhos, peso, tracking, cor em hex e "end". */
const LABEL_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEF·/−-.#% ';
/** Números de display em contorno (o "404" da 404, D245), no peso black. */
const DISPLAY_WEIGHT = 900;
const DISPLAY_CHARS = '0123456789+';
/** Os objetos de texto que a lupa desenha, em src/data/. */
const TEXT_EXPORTS = ['hero', 'notFound'];

/** Lê as tabelas de um WOFF 1.0. */
function readWoff(buffer) {
  if (buffer.toString('latin1', 0, 4) !== 'wOFF') throw new Error('Não é um WOFF 1.0.');
  const tables = {};
  const count = buffer.readUInt16BE(12);
  for (let i = 0; i < count; i += 1) {
    const at = 44 + i * 20;
    const tag = buffer.toString('latin1', at, at + 4);
    const offset = buffer.readUInt32BE(at + 4);
    const compressed = buffer.readUInt32BE(at + 8);
    const length = buffer.readUInt32BE(at + 12);
    const raw = buffer.subarray(offset, offset + compressed);
    tables[tag] = compressed < length ? inflateSync(raw) : raw;
  }
  return tables;
}

/** Mapa caractere → glifo (cmap formato 4). */
function readCmap(cmap) {
  const count = cmap.readUInt16BE(2);
  for (let i = 0; i < count; i += 1) {
    const platform = cmap.readUInt16BE(4 + i * 8);
    const encoding = cmap.readUInt16BE(6 + i * 8);
    const offset = cmap.readUInt32BE(8 + i * 8);
    if (platform !== 3 || encoding !== 1 || cmap.readUInt16BE(offset) !== 4) continue;
    const segments = cmap.readUInt16BE(offset + 6) / 2;
    const ends = offset + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const ranges = deltas + segments * 2;
    return (code) => {
      for (let s = 0; s < segments; s += 1) {
        if (code > cmap.readUInt16BE(ends + s * 2)) continue;
        const start = cmap.readUInt16BE(starts + s * 2);
        if (code < start) return 0;
        const delta = cmap.readInt16BE(deltas + s * 2);
        const range = cmap.readUInt16BE(ranges + s * 2);
        if (range === 0) return (code + delta) & 0xffff;
        const glyph = cmap.readUInt16BE(ranges + s * 2 + range + (code - start) * 2);
        return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
      }
      return 0;
    };
  }
  throw new Error('cmap (3, 1, formato 4) não encontrado.');
}

/** Contornos de um glifo, em pontos { x, y, on }, com os componentes resolvidos. */
function readGlyph(tables, index) {
  const long = tables.head.readInt16BE(50) === 1;
  const at = (i) => (long ? tables.loca.readUInt32BE(i * 4) : tables.loca.readUInt16BE(i * 2) * 2);
  const start = at(index);
  if (at(index + 1) === start) return [];
  const glyf = tables.glyf;
  const contours = glyf.readInt16BE(start);
  let p = start + 10;
  if (contours >= 0) {
    const ends = [];
    for (let i = 0; i < contours; i += 1, p += 2) ends.push(glyf.readUInt16BE(p));
    const total = (ends.at(-1) ?? -1) + 1;
    p += 2 + glyf.readUInt16BE(p);
    const flags = [];
    while (flags.length < total) {
      const flag = glyf[p++];
      flags.push(flag);
      if (flag & 8) for (let r = glyf[p++]; r > 0; r -= 1) flags.push(flag);
    }
    const coords = (short, same) => {
      let value = 0;
      return flags.map((flag) => {
        if (flag & short) value += flag & same ? glyf[p++] : -glyf[p++];
        else if (!(flag & same)) {
          value += glyf.readInt16BE(p);
          p += 2;
        }
        return value;
      });
    };
    const xs = coords(2, 16);
    const ys = coords(4, 32);
    const result = [];
    let first = 0;
    for (const end of ends) {
      const contour = [];
      for (let i = first; i <= end; i += 1)
        contour.push({ x: xs[i], y: ys[i], on: (flags[i] & 1) === 1 });
      result.push(contour);
      first = end + 1;
    }
    return result;
  }
  // Composto (as letras acentuadas): cada componente com o deslocamento e a escala dele.
  const result = [];
  for (let more = true; more;) {
    const flags = glyf.readUInt16BE(p);
    const component = glyf.readUInt16BE(p + 2);
    p += 4;
    let dx;
    let dy;
    if (flags & 1) {
      dx = glyf.readInt16BE(p);
      dy = glyf.readInt16BE(p + 2);
      p += 4;
    } else {
      dx = glyf.readInt8(p);
      dy = glyf.readInt8(p + 1);
      p += 2;
    }
    if (!(flags & 2)) throw new Error('Componente posicionado por pontos: não suportado.');
    let [a, b, c, d] = [1, 0, 0, 1];
    const f2dot14 = () => {
      const value = glyf.readInt16BE(p) / 16384;
      p += 2;
      return value;
    };
    if (flags & 8) a = d = f2dot14();
    else if (flags & 64) {
      a = f2dot14();
      d = f2dot14();
    } else if (flags & 128) {
      a = f2dot14();
      b = f2dot14();
      c = f2dot14();
      d = f2dot14();
    }
    for (const contour of readGlyph(tables, component)) {
      result.push(
        contour.map(({ x, y, on }) => ({ x: a * x + c * y + dx, y: b * x + d * y + dy, on })),
      );
    }
    more = (flags & 32) !== 0;
  }
  return result;
}

/** Contornos TrueType (quadráticos, com pontos implícitos) em caminho M/L/Q/Z. */
function toPath(contours) {
  const n = (value) => String(Math.round(value));
  const parts = [];
  for (const contour of contours) {
    if (contour.length === 0) continue;
    // Começa num ponto da curva (ou no meio de dois de controle).
    const firstOn = contour.findIndex((point) => point.on);
    const points =
      firstOn >= 0
        ? [...contour.slice(firstOn), ...contour.slice(0, firstOn)]
        : [
            {
              x: (contour[0].x + contour.at(-1).x) / 2,
              y: (contour[0].y + contour.at(-1).y) / 2,
              on: true,
            },
            ...contour,
          ];
    parts.push(`M${n(points[0].x)} ${n(points[0].y)}`);
    let control = null;
    for (const point of [...points.slice(1), points[0]]) {
      if (point.on) {
        parts.push(
          control
            ? `Q${n(control.x)} ${n(control.y)} ${n(point.x)} ${n(point.y)}`
            : `L${n(point.x)} ${n(point.y)}`,
        );
        control = null;
      } else if (control) {
        const mx = (control.x + point.x) / 2;
        const my = (control.y + point.y) / 2;
        parts.push(`Q${n(control.x)} ${n(control.y)} ${n(mx)} ${n(my)}`);
        control = point;
      } else {
        control = point;
      }
    }
    parts.push('Z');
  }
  return parts.join('');
}

/**
 * Os caracteres dos textos da lupa: as strings (entre aspas simples ou duplas)
 * dos objetos de TEXT_EXPORTS de cada arquivo em src/data/, com os blocos de
 * todos os idiomas.
 */
async function heroChars() {
  const folder = new URL('src/data/', WWW);
  const chars = new Set();
  for (const name of await readdir(folder)) {
    if (!name.endsWith('.ts')) continue;
    const source = await readFile(new URL(name, folder), 'utf8');
    for (const exported of TEXT_EXPORTS) {
      const block = source.match(
        new RegExp(`export const ${exported}\\b[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`),
      );
      if (!block) continue;
      for (const [, single, double] of block[1]
        .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')
        .matchAll(/'([^']*)'|"([^"]*)"/g)) {
        for (const char of single ?? double ?? '') chars.add(char);
      }
    }
  }
  if (chars.size === 0) throw new Error('Nenhum texto do hero encontrado em src/data/.');
  return [...chars].sort().join('');
}

const sets = { [LABEL_WEIGHT]: LABEL_CHARS, [DISPLAY_WEIGHT]: DISPLAY_CHARS };
const text = await heroChars();
for (const weight of TEXT_WEIGHTS) sets[weight] = text;

const glyphs = {};
for (const [weight, chars] of Object.entries(sets)) {
  const tables = readWoff(await readFile(FONT(weight)));
  const glyphOf = readCmap(tables.cmap);
  glyphs[weight] = {};
  for (const char of [...new Set(chars)].sort()) {
    const index = glyphOf(char.codePointAt(0) ?? 0);
    if (index === 0) throw new Error(`"${char}" sem glifo na Titillium Web ${weight}.`);
    glyphs[weight][char] = toPath(readGlyph(tables, index));
  }
}

const head = readWoff(await readFile(FONT(400)));
const data = {
  upm: head.head.readUInt16BE(18),
  ascent: head.hhea.readInt16BE(4),
  glyphs,
};
const json = `${JSON.stringify(data)}\n`;

if (check) {
  const current = await readFile(OUT, 'utf8').catch(() => '');
  if (current !== json) {
    console.error('src/data/hero-glyphs.json está desatualizado: rode npm run glyphs.');
    process.exit(1);
  }
  console.log('Glifos da lupa do hero em dia.');
} else {
  await writeFile(OUT, json);
  const count = Object.values(glyphs).reduce((sum, set) => sum + Object.keys(set).length, 0);
  console.log(
    `${count} glifos gravados em src/data/hero-glyphs.json (${Math.round(json.length / 1024)} KB).`,
  );
}
