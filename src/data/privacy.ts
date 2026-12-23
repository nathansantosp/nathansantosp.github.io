/**
 * Textos da página de privacidade, por idioma. Os fatos vêm do código
 * (src/scripts/track.ts, LangToggle, theme.ts, lang-switch.ts, timeline.ts) e
 * das políticas do Umami e do GitHub. Mudou a medição ou o que o site guarda no
 * navegador? Atualize os dois idiomas e a data.
 */
import { localePath, withBase, type Locale } from '../i18n/ui';
import { contactEmail } from './home';

/** Texto comum ou um link no meio da frase. */
export type PrivacyPart = string | { text: string; href: string };

export interface PrivacyText {
  meta: { title: string; description: string };
  title: string;
  lead: string;
  sections: { title: string; text: PrivacyPart[][] }[];
  updated: string;
}

const umami = 'https://umami.is/privacy';
const github =
  'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement';
const english = withBase(localePath('en', '/'));
const email = { text: contactEmail, href: `mailto:${contactEmail}` };

export const privacy: Record<Locale, PrivacyText> = {
  pt: {
    meta: {
      title: 'Política de privacidade · Nathan Santos',
      description:
        'O que este portfólio mede nas visitas, o que fica guardado no seu navegador e como falar comigo sobre os seus dados. O site não usa cookies.',
    },
    title: 'Privacidade',
    lead: 'Este site não usa cookies nem mostra anúncios. Eu só meço as visitas, para saber de onde elas vêm e quais cases as pessoas abrem.',
    sections: [
      {
        title: 'O que é medido',
        text: [
          [
            'Uso o ',
            { text: 'Umami', href: umami },
            ', um serviço que conta visitas sem cookies. Ele registra a página aberta, de onde a visita veio, o navegador, o sistema, o tipo de aparelho, o tamanho da tela, o idioma e a localização aproximada.',
          ],
          [
            'Também conto os cliques em alguns links, como os dos cases, do currículo, do LinkedIn e do e-mail.',
          ],
          [
            'O Umami usa o endereço IP para reconhecer as páginas abertas por um mesmo visitante e estimar a localização, mas não guarda esse endereço junto com as visitas. Os registros ficam disponíveis por até 6 meses.',
          ],
        ],
      },
      {
        title: 'Registros de segurança',
        text: [
          [
            'O site fica hospedado no GitHub Pages, e o ',
            { text: 'GitHub', href: github },
            ' registra o endereço IP de quem visita, por segurança. O Umami também pode manter registros desse tipo. Eu não tenho acesso a eles.',
          ],
        ],
      },
      {
        title: 'O que fica no seu navegador',
        text: [
          [
            'O site guarda no seu navegador o idioma e o tema que você escolheu, para abrir do mesmo jeito na próxima visita. Enquanto a aba está aberta, ele também guarda o ponto da página em que você estava. Essas informações não são enviadas para mim.',
          ],
          [
            'Se o seu navegador está em inglês, a página inicial abre direto na ',
            { text: 'versão em inglês', href: english },
            '. Nesse caso, a origem da visita fica guardada por um instante, para a contagem sair certa.',
          ],
        ],
      },
      {
        title: 'Seus dados e seus direitos',
        text: [
          ['Se você me escrever, uso o seu e-mail e a sua mensagem só para continuar a conversa.'],
          [
            'A Lei Geral de Proteção de Dados (LGPD) permite que você pergunte quais dados seus existem e peça correção ou exclusão. Para isso, escreva para ',
            email,
            '. As visitas não têm nome nem e-mail, então pode ser que eu não consiga saber quais são as suas.',
          ],
        ],
      },
    ],
    updated: 'Atualizada em 23 de dezembro de 2026',
  },
  en: {
    meta: {
      title: 'Privacy policy · Nathan Santos',
      description:
        'What this portfolio measures when you visit, what stays in your browser and how to contact me about your data. The site doesn’t use cookies.',
    },
    title: 'Privacy',
    lead: 'This site doesn’t use cookies or show ads. I only measure visits, to know where they come from and which cases people open.',
    sections: [
      {
        title: 'What is measured',
        text: [
          [
            'I use ',
            { text: 'Umami', href: umami },
            ', a service that counts visits without cookies. It records the page you open, where the visit came from, your browser, operating system, device type, screen size, language and approximate location.',
          ],
          [
            'I also count clicks on some links, such as the ones for the cases, the resume, LinkedIn and email.',
          ],
          [
            'Umami uses the IP address to recognize pages opened by the same visitor and to estimate the location, but it doesn’t store that address with the visits. The records are available for up to 6 months.',
          ],
        ],
      },
      {
        title: 'Security logs',
        text: [
          [
            'The site is hosted on GitHub Pages, and ',
            { text: 'GitHub', href: github },
            ' logs visitors’ IP addresses for security. Umami may also keep logs like these. I don’t have access to them.',
          ],
        ],
      },
      {
        title: 'What stays in your browser',
        text: [
          [
            'The site saves the language and theme you chose in your browser, so it opens the same way next time. While the tab is open, it also saves the point of the page where you were. This information isn’t sent to me.',
          ],
          [
            'If your browser is in English, the home page opens straight in the ',
            { text: 'English version', href: english },
            '. In that case, the source of the visit is saved for a moment, so the count is right.',
          ],
        ],
      },
      {
        title: 'Your data and your rights',
        text: [
          [
            'If you write to me, I use your email address and your message only to continue the conversation.',
          ],
          [
            'The Brazilian data protection law (LGPD) lets you ask what data about you exists and request its correction or deletion. To do that, write to ',
            email,
            '. Visits have no name or email attached, so I may not be able to tell which ones are yours.',
          ],
        ],
      },
    ],
    updated: 'Updated on December 23, 2026',
  },
};
