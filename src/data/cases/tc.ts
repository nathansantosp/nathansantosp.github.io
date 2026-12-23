/**
 * Case 4 · Navegação TC (etapa 5b).
 *
 * Textos: docs/"Portfólio · Conteúdo e decisões.md", seção "Case 4 · Navegação TC",
 * sem mudança de palavra. Escolhas de apresentação, marcadas como sugestão
 * (fáceis de desfazer aqui):
 *   - o "Contexto e desafio" em dois parágrafos, com "O desafio era…" no segundo;
 *   - a última frase do "Do ideal ao possível" ("A visão orienta; a entrega
 *     acontece em etapas.") sai do parágrafo e fecha o case como texto
 *     destacado, como no Suitcase. Para desfazer, devolva a frase ao fim do
 *     parágrafo e apague o bloco 'highlight'.
 *
 * Ficha: Quando em duas linhas (D199, mar/2022 — set/2022); o time, uma área
 * por linha (D164). O doc ainda marca "[meses a confirmar]" no período; o
 * PLANO (D199) já fechou os meses, então a ficha usa o PLANO.
 *
 * Imagens (src/assets/cases/tc-navegacao/): as do doc, na ordem do doc. Ficam
 * fora, por não serem citadas: 01-tc-prototype-cover e as quatro
 * 12 a 15-tc-prototype-final_step*. A 16 do doc (o GIF) virou o vídeo
 * `prototipo.mp4` (D198), no lugar dela. D176: par 2 + 2 só nas duas telas do
 * estágio 1 e 2 (mesma proporção, quase quadradas, na ordem do texto); todas
 * as outras inteiras, nas 4 colunas. Nada é cortado. No tablet e no celular,
 * uma por linha (D170, D196).
 *
 * Índice (D186, D187, D201): nome curto em cada seção (indexLabel), diferente
 * do título; Impacto, Contexto e desafio e Ficha técnica são o item "00
 * Introdução". Os nomes em inglês, para o content.en da etapa 6 (D194):
 * Diagnosis · Data · Usability · Co-creation · Validation · Stages.
 */
import type { CaseEntry } from './types';
import types from '../../assets/cases/tc-navegacao/02-tc-analysingContext-typesONavigation.webp';
import behavior from '../../assets/cases/tc-navegacao/03-tc-understandingProblems-userBehavior.webp';
import usability from '../../assets/cases/tc-navegacao/04-understandingProblems-usability.webp';
import menuContent from '../../assets/cases/tc-navegacao/05-tc-firstFlow-menuContent.webp';
import protoCover from '../../assets/cases/tc-navegacao/06-tc-firstFlow-protoCover.webp';
import highlights from '../../assets/cases/tc-navegacao/07-tc-validate-highlightsCover.webp';
import stage1 from '../../assets/cases/tc-navegacao/08-tc-prototype-stage1.webp';
import stage2 from '../../assets/cases/tc-navegacao/09-tc-prototype-stage2.webp';
import stage3 from '../../assets/cases/tc-navegacao/10-tc-prototype-stage3.webp';
import finalIntro from '../../assets/cases/tc-navegacao/11-tc-prototype-final_intro.webp';
import prototypePoster from '../../assets/cases/tc-navegacao/prototipo-poster.webp';

export const tc: CaseEntry = {
  slug: 'tc-navigation-pattern',
  content: {
    pt: {
      title: 'Uma navegação que escala com a plataforma',
      titleLines: ['Uma navegação que escala', 'com a plataforma'],
      line: 'Liderei a pesquisa e o novo padrão de navegação web e mobile do TC.',
      feature: {
        type: 'image',
        src: finalIntro,
        alt: 'O novo padrão de navegação do TC, em telas web e mobile: o menu superior com Início, Comunidade, Informação, Dados, Investimentos e Educação, as páginas de Canais e Criptomoedas, e o menu em celular com os grupos Comunidade, Informação, Dados e Investimentos.',
      },
      numbers: [
        { value: '600 mil+', label: 'usuários cadastrados na plataforma' },
        { value: 'Novo padrão', label: 'documentado no design system' },
        { value: '15+ squads', label: 'na mesma estrutura' },
        { value: '8 produtos', label: 'numa só navegação' },
      ],
      intro: [
        'O TC reunia 8 produtos de educação, comunidade e investimentos para quem está começando a investir.',
        'Pela frente de design system e ops, o trabalho envolveu o chapter de design e as squads parceiras, da pesquisa ao padrão final.',
        'O desafio era criar uma navegação para os produtos de hoje e os próximos, em meio a uma nova marca e um novo segmento.',
      ],
      facts: {
        company: 'TC',
        sector: 'Fintech de investimentos',
        // D164: cada área do time numa linha; o fim do período na linha de baixo (D199).
        team: ['1 designer', '15 colaboradores'],
        period: ['mar/2022', '— set/2022'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'A plataforma cresceu, a navegação não',
          indexLabel: 'Diagnóstico',
          text: [
            'Com 8 produtos e abordagens diferentes, a navegação virou gargalo. Pesquisas e métricas mostravam pessoas perdidas, e o time não tinha um padrão para escalar.',
            'A plataforma já tinha mais de 600 mil usuários cadastrados. O reposicionamento de marca e a entrada em um novo segmento aumentavam a urgência.',
          ],
          media: [
            {
              type: 'image',
              src: types,
              alt: 'Os três tipos de navegação da plataforma: estrutural ("global", com global-menu, global-header e navbar, o foco inicial), associativa ("local", com tab-bar, pagination e controlled-menu) e funcional ("cross", com profile, drawer-menu, settings e support).',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Os dados derrubaram hipóteses',
          indexLabel: 'Dados',
          text: [
            'Cruzamos o acesso aos produtos por plano e perfil. Quem usava a versão gratuita ia muito mais aos produtos de comunidade, e cada plano tinha seus próprios favoritos.',
            'Isso mudou a ordem e até a presença de itens no menu.',
          ],
          media: [
            {
              type: 'image',
              src: behavior,
              alt: 'Gráficos de acesso às funcionalidades, desfocados: duas linhas do tempo, uma para quem usa a versão gratuita e outra para assinantes, um gráfico de barras empilhadas com ideas, mover, home e canais, e uma tabela dos primeiros destinos de cada plano.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Boas práticas que faltavam',
          indexLabel: 'Usabilidade',
          text: [
            'Analisamos o tamanho e o comportamento dos elementos de navegação em cada dispositivo.',
            'O menu em lista única limitava o consumo dos itens, e alguns submenus não acompanharam a evolução dos produtos.',
          ],
          media: [
            {
              type: 'image',
              src: usability,
              alt: 'Análise de usabilidade do menu, desfocada: o menu do celular, com a medida do tamanho do item e da área de toque, e o menu web, que ocupa 80% da altura, com o conteúdo dos produtos em 84% e 66% da largura.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Uma nova estrutura, cocriada',
          indexLabel: 'Cocriação',
          text: [
            'Em dinâmicas com o chapter, exploramos a visão de longo prazo para cada produto.',
            'Dali saíram a nova estrutura de grupos do menu principal e as primeiras soluções, com um menu pensado para web e mobile, uma vitrine de produtos e menus secundários.',
          ],
          media: [
            {
              type: 'image',
              src: menuContent,
              alt: 'A nova estrutura de grupos do menu principal, em cinco colunas: Comunidade, Informação, Dados, Investimentos e Educação, cada uma com seus itens em blocos escuros desfocados.',
            },
            {
              type: 'image',
              src: protoCover,
              alt: 'Primeiras soluções em telas escuras de web e celular: o menu do celular com acesso rápido e os grupos comunidade, informação, dados e mais, a vitrine "Nossos produtos", o menu web com a lista de investimentos, o seletor de tipos de investimento e o menu do perfil.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Validar antes de construir',
          indexLabel: 'Validação',
          text: [
            'Os testes rápidos com usuários mostraram conflitos entre funcionalidades e nomes de planos, além do uso da busca até para tarefas mínimas.',
            'Os novos grupos do menu melhoraram a localização, tanto na posição quanto nos termos.',
          ],
          media: [
            {
              type: 'image',
              src: highlights,
              alt: 'Mapas de calor dos testes rápidos sobre as telas do protótipo, em uma grade de doze quadros desfocados, com os pontos de toque mais fortes no topo e na barra de navegação do celular.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Do ideal ao possível',
          indexLabel: 'Etapas',
          text: [
            'Dividimos a visão de longo prazo em etapas, começando pelo novo header mobile, passando pela vitrine para o novo produto e pelo menu web, até chegar ao redesenho final.',
            'Documentamos o padrão no design system, e as squads parceiras o implementaram, então mais de 15 squads passaram a usar a mesma estrutura.',
          ],
          media: [
            {
              type: 'image',
              src: stage1,
              alt: 'Etapa 1, o novo header mobile: a tela inicial com "Premium" e uma seta, que abre uma gaveta com os tipos de investimento (Master, Small Caps, Cripto, Premium, FIIs e 2be Trader) e o botão "Ver mais planos".',
              cols: 2,
            },
            {
              type: 'image',
              src: stage2,
              alt: 'Etapa 2, a vitrine do novo produto: a tela "Nossos produtos", com Criptomoedas e Renda fixa (marcada como novo), ligada ao menu completo com os grupos Informação, Dados, Investimentos, Educação e Mais.',
              cols: 2,
            },
            {
              type: 'image',
              src: stage3,
              alt: 'Etapa 3, o menu web: o menu lateral aberto, com Início, Canais, Ideas e o grupo Informação, e o mesmo menu recolhido só em ícones, ao lado da busca.',
            },
            {
              type: 'video',
              src: '/media/tc-navegacao/prototipo.mp4',
              poster: prototypePoster,
              uploaded: '2026-12-18',
              seconds: 12,
              label:
                'Gravação da página de documentação do padrão de navegação no design system, rolando do "Contexto" e dos esquemas das telas web e mobile até o global header, o local header, o "Quando não usar" e a tabela de "Estrutura", com os componentes de navegação.',
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'A visão dá a direção, e a entrega acontece em etapas.',
        },
      ],
      meta: {
        title: 'Padrão de navegação do TC · Nathan Santos',
        description:
          'Liderei a pesquisa e o novo padrão de navegação web e mobile do TC, que reuniu 8 produtos e foi adotado por mais de 15 squads.',
        image: '/og/case-tc-navegacao.jpg',
        imageAlt:
          'Prévia do case da Navegação TC: o novo menu no celular, com os grupos Investimentos, Educação e Veja mais, em fundo escuro, ao lado do logo de Nathan Santos.',
      },
    },
    en: {
      title: 'A navigation that scales with the platform',
      titleLines: ['A navigation that scales', 'with the platform'],
      line: 'I led the research and the new web and mobile navigation pattern at TC.',
      feature: {
        type: 'image',
        src: finalIntro,
        alt: 'TC’s new navigation pattern on web and mobile screens: the top menu with Início, Comunidade, Informação, Dados, Investimentos and Educação (Home, Community, Information, Data, Investments and Education), the Canais and Criptomoedas pages, and the mobile menu with the Community, Information, Data and Investments groups.',
      },
      numbers: [
        { value: '600K+', label: 'registered users on the platform' },
        { value: 'New pattern', label: 'documented in the design system' },
        { value: '15+ squads', label: 'on the same structure' },
        { value: '8 products', label: 'in a single navigation' },
      ],
      intro: [
        'TC brought together 8 education, community and investment products for people just starting to invest.',
        'On the design system and ops front, the work involved the design chapter and partner squads, from research to the final pattern.',
        'The challenge was to create one navigation for today’s products and the next ones, in the middle of a new brand and a new segment.',
      ],
      facts: {
        company: 'TC',
        sector: 'Investment fintech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo (D199).
        team: ['1 designer', '15 collaborators'],
        period: ['Mar/2022', '— Sep/2022'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'The platform grew, the navigation didn’t',
          indexLabel: 'Diagnosis',
          text: [
            'With 8 products and different approaches, navigation became a bottleneck. Research and metrics showed people getting lost, and the team had no pattern to scale.',
            'The platform already had more than 600K registered users. The brand repositioning and the move into a new segment added urgency.',
          ],
          media: [
            {
              type: 'image',
              src: types,
              alt: 'The platform’s three types of navigation: structural ("global", with global-menu, global-header and navbar, the initial focus), associative ("local", with tab-bar, pagination and controlled-menu) and functional ("cross", with profile, drawer-menu, settings and support).',
            },
          ],
        },
        {
          kind: 'section',
          title: 'The data overturned hypotheses',
          indexLabel: 'Data',
          text: [
            'We cross-referenced product access by plan and profile. People on the free version went to community products far more often, and each plan had its own favorites.',
            'That changed the order, and even the presence, of items in the menu.',
          ],
          media: [
            {
              type: 'image',
              src: behavior,
              alt: 'Blurred charts of feature access: two timelines, one for free users and one for subscribers, a stacked bar chart with ideas, mover, home and channels, and a table of each plan’s top destinations.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Best practices we were missing',
          indexLabel: 'Usability',
          text: [
            'We analyzed the size and behavior of navigation elements on each device.',
            'The single-list menu limited how people used the items, and some submenus hadn’t kept pace with the products.',
          ],
          media: [
            {
              type: 'image',
              src: usability,
              alt: 'Blurred menu usability analysis: the mobile menu, with the item size and touch area measured, and the web menu, which takes up 80% of the height, with the product content at 84% and 66% of the width.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'A new structure, co-created',
          indexLabel: 'Co-creation',
          text: [
            'In sessions with the chapter, we explored the long-term vision for each product.',
            'That produced the new group structure for the main menu and the first solutions, with a menu designed for web and mobile, a product showcase and secondary menus.',
          ],
          media: [
            {
              type: 'image',
              src: menuContent,
              alt: 'The new group structure of the main menu, in five columns: Comunidade, Informação, Dados, Investimentos and Educação (Community, Information, Data, Investments and Education), each with its items in blurred dark blocks.',
            },
            {
              type: 'image',
              src: protoCover,
              alt: 'First solutions on dark web and mobile screens: the mobile menu with quick access and the community, information, data and more groups, the "Nossos produtos" (Our products) showcase, the web menu with the list of investments, the investment type selector and the profile menu.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Validate before building',
          indexLabel: 'Validation',
          text: [
            'Quick tests with users showed clashes between features and plan names, as well as people using search even for the simplest tasks.',
            'The new menu groups made things easier to find, in both placement and wording.',
          ],
          media: [
            {
              type: 'image',
              src: highlights,
              alt: 'Heat maps from the quick tests over the prototype screens, in a grid of twelve blurred frames, with the strongest tap points at the top and on the mobile navigation bar.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'From ideal to possible',
          indexLabel: 'Stages',
          text: [
            'We split the long-term vision into stages, starting with a new mobile header, then a showcase for the new product and the web menu, until we got to the final redesign.',
            'We documented the pattern in the design system and the partner squads implemented it, so more than 15 squads ended up on the same structure.',
          ],
          media: [
            {
              type: 'image',
              src: stage1,
              alt: 'Stage 1, the new mobile header: the home screen with "Premium" and an arrow, which opens a drawer with the investment types (Master, Small Caps, Cripto, Premium, FIIs and 2be Trader) and the "Ver mais planos" (See more plans) button.',
              cols: 2,
            },
            {
              type: 'image',
              src: stage2,
              alt: 'Stage 2, the new product showcase: the "Nossos produtos" (Our products) screen, with Criptomoedas and Renda fixa (crypto and fixed income, marked as new), linked to the full menu with the Information, Data, Investments, Education and More groups.',
              cols: 2,
            },
            {
              type: 'image',
              src: stage3,
              alt: 'Stage 3, the web menu: the side menu open, with Início, Canais, Ideas and the Informação group, and the same menu collapsed to icons only, next to the search.',
            },
            {
              type: 'video',
              src: '/media/tc-navegacao/prototipo.mp4',
              poster: prototypePoster,
              uploaded: '2026-12-18',
              seconds: 12,
              label:
                'Recording of the navigation pattern documentation page in the design system, scrolling from "Contexto" (Context) and the web and mobile screen diagrams to the global header, the local header, "Quando não usar" (When not to use) and the "Estrutura" (Structure) table, with the navigation components.',
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'The vision sets the direction, and delivery happens in stages.',
        },
      ],
      meta: {
        title: 'TC Navigation Pattern · Nathan Santos',
        description:
          'I led the research and the new web and mobile navigation pattern at TC, which brought together 8 products and was adopted by more than 15 squads.',
        image: '/og/case-tc-navegacao.jpg',
        imageAlt:
          'Preview of the TC Navigation case: the new menu on mobile, with the Investimentos (Investments), Educação (Education) and Veja mais (See more) groups, on a dark background, next to the Nathan Santos logo.',
      },
    },
  },
};
