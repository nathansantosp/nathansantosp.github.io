/**
 * Política de segurança de conteúdo (CSP) em cada HTML do dist, depois do build.
 *
 * O GitHub Pages não deixa configurar cabeçalhos, então a política vai num <meta>
 * no começo do <head>, antes de qualquer script. Ela diz de onde a página pode
 * carregar cada coisa: só do próprio site, mais o Umami (as visitas). Um script
 * escrito na página só roda se o hash dele estiver na lista, que é calculada aqui
 * para cada arquivo. Assim, um script injetado não roda.
 *
 * Os estilos ficam com 'unsafe-inline': o site usa style="" em muitos elementos,
 * e um hash não cobre atributo. Um serviço novo (script, vídeo, fonte de outro
 * endereço) precisa entrar em `policy`, senão o navegador bloqueia.
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url);
const CHARSET = /<meta charset="utf-8"\s*\/?>/i;
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

const policy = (hashes) =>
  [
    "default-src 'self'",
    `script-src 'self' https://cloud.umami.is ${hashes.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://cloud.umami.is https://gateway.umami.is",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

let count = 0;
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
  const file = join(entry.parentPath, entry.name);
  const html = await readFile(file, 'utf8');
  if (!CHARSET.test(html)) {
    // As páginas de redirecionamento do Astro não têm script nem este <meta>.
    if (html.includes('<script'))
      throw new Error(`csp: ${file} tem script e não tem <meta charset>.`);
    continue;
  }
  const hashes = new Set();
  for (const [, attributes, code] of html.matchAll(SCRIPT)) {
    if (/\bsrc=/.test(attributes) || /application\/ld\+json/.test(attributes)) continue;
    hashes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  }
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy([...hashes])}">`;
  await writeFile(
    file,
    html.replace(CHARSET, (charset) => `${charset}${meta}`),
  );
  count += 1;
}
console.log(`csp: política escrita em ${count} página(s).`);
