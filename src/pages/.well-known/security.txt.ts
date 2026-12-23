/**
 * /.well-known/security.txt (RFC 9116): para onde escrever sobre uma falha de
 * segurança no site. O arquivo precisa de uma validade de menos de um ano; ela é
 * contada do dia do build, então cada publicação a renova.
 */
import type { APIRoute } from 'astro';
import { contactEmail } from '../../data/home';

const DAYS = 360;

export const GET: APIRoute = ({ site }) => {
  const expires = new Date(Date.now() + DAYS * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);
  const lines = [
    `Contact: mailto:${contactEmail}`,
    `Expires: ${expires.toISOString().replace('.000', '')}`,
    'Preferred-Languages: pt, en',
    `Canonical: ${new URL('/.well-known/security.txt', site).href}`,
  ];
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
