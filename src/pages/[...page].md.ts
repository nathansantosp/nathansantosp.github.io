/**
 * Cada página do site em Markdown, no index.md do mesmo endereço (ex.:
 * /en/case/klubi-native-app/index.md). O conteúdo sai de src/data/markdown.ts.
 */
import type { APIRoute } from 'astro';
import { markdownPages } from '../data/markdown';

const site = new URL(import.meta.env.SITE);

export function getStaticPaths() {
  return markdownPages(site).map(({ path, body }) => ({
    params: { page: `${path.slice(1)}index` },
    props: { body },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(`${props.body}\n`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
