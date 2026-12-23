/**
 * Case 3 · Suitcase, design system do Hurb (etapa 5a).
 *
 * Textos: docs/"Portfólio · Conteúdo e decisões.md", seção "Case 3 · Suitcase",
 * sem mudança de palavra. Duas escolhas de apresentação, marcadas como
 * sugestão (fáceis de desfazer aqui):
 *   - o "Contexto e desafio" em dois parágrafos, com "O desafio era…" no segundo;
 *   - a última frase da "Escuta contínua" ("Consistência não se impõe: …") sai
 *     do parágrafo e fecha o case como texto destacado. Para desfazer, devolva a
 *     frase ao fim do parágrafo e apague o bloco 'highlight'.
 *
 * Imagens: as 18 do script de mídia (src/assets/cases/suitcase/). A
 * 15-suitcase-improvements-releases não é citada nos docs e fica fora.
 * O lugar de cada imagem (cols, start) conta nas 4 colunas do corpo do
 * desktop, as colunas 2 a 5 da página (D162; a 1 é do índice fixo). D176:
 * pares 2 + 2 só nos 4 critérios de saúde (arquivos da mesma largura, na mesma
 * escala e na ordem do texto) e em MoSCoW com roadmap, com a mesma altura na
 * fileira; todas as outras inteiras, nas 4 colunas (pesquisa, catálogo de
 * insights e os arquivos do Figma também). Nada é cortado. No tablet e no
 * celular, uma por linha (D170).
 *
 * Índice (D186, D187): cada seção tem um nome curto (indexLabel), diferente do
 * título; Impacto, Contexto e desafio e Ficha técnica são um item só no índice,
 * "00 Introdução" (case.index.intro, no ui.ts). Os nomes em inglês, para o
 * content.en da etapa 6: Problem · Immersion · Planning · Development ·
 * Implementation · Follow-up.
 */
import type { CaseEntry } from './types';
import team from '../../assets/cases/suitcase/01-suitcase-structure-team.webp';
import clustersDesign from '../../assets/cases/suitcase/02-suitcase-clusters-design.webp';
import clustersTech from '../../assets/cases/suitcase/03-suitcase-clusters-tecnologia.webp';
import clustersDocs from '../../assets/cases/suitcase/04-suitcase-clusters-documentation.webp';
import clustersPriority from '../../assets/cases/suitcase/05-suitcase-clusters-priorization.webp';
import monitoring from '../../assets/cases/suitcase/06-suitcase-monitoring-databases.webp';
import docCoda from '../../assets/cases/suitcase/07-suitcase-structure-doc-coda.webp';
import proccess from '../../assets/cases/suitcase/08-suitcase-structure-proccess.webp';
import files from '../../assets/cases/suitcase/09-suitcase-structure-files.webp';
import libraries from '../../assets/cases/suitcase/10-suitcase-structure-libraries.webp';
import playbooks from '../../assets/cases/suitcase/11-suitcase-deliverables-playbooks.webp';
import roadmap from '../../assets/cases/suitcase/12-suitcase-deliverables-roadmap.webp';
import tokens from '../../assets/cases/suitcase/13-suitcase-deliverables-tokens.webp';
import doc from '../../assets/cases/suitcase/14-suitcase-deliverables-doc.webp';
import moscow from '../../assets/cases/suitcase/16-suitcase-improvements-moscow.webp';
import research from '../../assets/cases/suitcase/17-suitcase-improvements-research.webp';
import insights from '../../assets/cases/suitcase/18-suitcase-improvements-library.webp';

export const suitcase: CaseEntry = {
  slug: 'suitcase-design-system',
  content: {
    pt: {
      title: 'Uma linguagem única para os produtos Hurb',
      titleLines: ['Uma linguagem única', 'para os produtos Hurb'],
      line: 'Estruturamos o design system do Hurb, do inventário à primeira versão.',
      feature: {
        type: 'image',
        src: doc,
        alt: 'Páginas da documentação do Suitcase: a home, com "Consistência. Qualidade. Rapidez.", primeiros passos, cores, tipografia, marca, conteúdo, o status dos componentes e a página do componente Pill.',
      },
      numbers: [
        { value: 'Web, iOS e Android', label: 'numa só linguagem' },
        { value: ['Útil desde', 'o dia 1'], label: 'para todos os times' },
        { value: 'Saúde medida', label: 'em cada componente' },
        { value: 'Roadmap', label: 'guiado por quem usa' },
      ],
      intro: [
        'O Hurb tinha produtos em web, iOS e Android crescendo sem uma linguagem comum. No primeiro time dedicado ao design system, estruturamos o Suitcase do inventário à primeira versão.',
        'Minha frente foi a facilitação entre design, produto e engenharia de todas as squads.',
        'O desafio era dar consistência e escala sem travar quem já estava entregando.',
      ],
      facts: {
        company: 'Hurb',
        sector: 'Traveltech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo.
        team: ['2 designers', '3 devs', '2 stakeholders'],
        period: ['out/2022', '— mai/2023'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'Cada produto falava uma língua',
          indexLabel: 'Problema',
          text: [
            'As demandas cresciam, e as inconsistências também, entre o design e cada tecnologia. Havia bibliotecas no Figma, mas elas não refletiam o que estava em produção, e o handoff travava.',
            'Começamos pela documentação técnica do front web, enquanto o time definia os processos e como seria o dia a dia.',
          ],
          media: [
            {
              type: 'image',
              src: team,
              alt: 'Organograma do time do Suitcase: a liderança de Design Ops com quatro designers, entre eles Nathan Santos, e os tech leads de web e de mobile com os desenvolvedores de cada plataforma. Os outros nomes aparecem desfocados.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Medir antes de construir',
          indexLabel: 'Imersão',
          text: [
            'Antes de criar qualquer componente, reunimos design, produto e engenharia para mapear o que existia.',
            'Definimos critérios de saúde para cada componente, em design, tecnologia, documentação e priorização.',
          ],
          media: [
            {
              type: 'image',
              src: clustersDesign,
              alt: 'Critérios de saúde de design, em dois grupos: funcional (overrides, properties, naming e layer order) e perceptual (design tokens 2.0, resizing e states).',
              cols: 2,
            },
            {
              type: 'image',
              src: clustersTech,
              alt: 'Critérios de saúde de tecnologia: alinhamento (design tokens 2.0 e design fidelity) e qualidade (reviewed e tested).',
              cols: 2,
            },
            {
              type: 'image',
              src: clustersDocs,
              alt: 'Critérios de saúde de documentação: guias (structure, practices e accessibility) e representação (handoff, visualization e code).',
              cols: 2,
            },
            {
              type: 'image',
              src: clustersPriority,
              alt: 'Critérios de priorização: o status em cada plataforma (Figma, web, Android e iOS) e os critérios de esforço, frequência, classe e criticidade.',
              cols: 2,
            },
          ],
        },
        {
          kind: 'section',
          title: 'Saúde à vista',
          indexLabel: 'Planejamento',
          text: [
            'Com os critérios, avaliamos todos os componentes da biblioteca web e cruzamos com o que existia nas outras bibliotecas.',
            'O resultado virou a base de acompanhamento do design system, com indicadores, gatilhos de tarefas e o filtro do backlog.',
          ],
          media: [
            {
              type: 'image',
              src: monitoring,
              alt: 'Bases de acompanhamento do design system: a lista de tokens, um painel de saúde com gráficos de componentes saudáveis e mapeados, e a tabela de componentes com o status de cada critério.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Um time com rotina própria',
          indexLabel: 'Desenvolvimento',
          text: [
            'Com o escopo claro, o desafio passou a ser o time. Então criamos uma documentação interna, alinhamos o kanban às tarefas de engenharia, organizamos os arquivos por momento da tarefa e fizemos cerimônias semanais de evolução.',
            'Com essa estrutura interna pronta, preparamos as bibliotecas para quem ia usar.',
          ],
          media: [
            {
              type: 'image',
              src: docCoda,
              alt: 'Documentação interna do time: o mapa de tokens em círculos, do núcleo de componentes aos tokens de modo e de tipografia, e a página de boas-vindas ao Suitcase, com o índice de ferramentas, métricas, roadmap e pesquisa.',
            },
            {
              type: 'image',
              src: proccess,
              alt: 'Quadro do processo do time em colunas, do pedido à entrega (generate, ideate, explore, ship, build, release e done), com as expectativas, os entregáveis, o tempo, as pessoas e as ferramentas de cada etapa.',
            },
            {
              type: 'image',
              src: files,
              alt: 'Arquivos do time no Figma, organizados por momento da tarefa: em andamento, handoff, recursos, contribuição e playbooks.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'A primeira versão',
          indexLabel: 'Implementação',
          text: [
            'Faltava um marco para os times começarem a transição. Lançamos a primeira versão do Suitcase, com design tokens, bibliotecas e documentação aberta.',
            'Materiais de apoio ajudaram cada squad a levar o design system para o dia a dia.',
            'A biblioteca core cobre web, iOS e Android, nos temas claro e escuro, com uma só linguagem que foi útil para todos os times desde o primeiro dia.',
          ],
          link: {
            label: 'Ver a documentação oficial',
            href: 'https://hurbdesign.supernova-docs.io/suitcase/',
          },
          media: [
            {
              type: 'image',
              src: libraries,
              alt: 'Bibliotecas do Suitcase no Figma: core (web, iOS e Android, nos temas claro e escuro), foundations (cores e tipografia), support (global, estados, ícones e ilustrações) e playbooks.',
            },
            {
              type: 'image',
              src: tokens,
              alt: 'Tabela de design tokens: cores globais e de feedback, com exemplos de texto, ícone e superfície, e as escalas de borda, tamanho, espaçamento, raio, sombra e tipografia.',
            },
            {
              type: 'image',
              src: playbooks,
              alt: 'Capas e páginas dos playbooks de apoio, como trabalhar com o design system no Figma, criar tokens e o fluxo de tarefas, e guias de componentes, como o Pill.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Escuta contínua',
          indexLabel: 'Acompanhamento',
          text: [
            'Com a primeira versão no ar, as pesquisas com designers, PMs e devs serviram de termômetro e alimentaram um catálogo de insights. Numa delas, com 20 respostas, 95% já tinham acessado a documentação e 75% deram nota 4 ou 5 para a facilidade de encontrar o que procuravam.',
            'Foi desse catálogo que saiu o roadmap das próximas releases, que priorizamos em conjunto.',
          ],
          media: [
            {
              type: 'image',
              src: research,
              alt: 'Resultados da pesquisa com quem usa o design system, em gráficos de pizza e de barras, sobre a frequência de consulta e a facilidade de encontrar o que se procura na documentação.',
            },
            {
              type: 'image',
              src: insights,
              alt: 'Catálogo de insights da pesquisa em tabela, com o status, a área, o quê, o porquê, os fatos e as oportunidades de cada insight.',
            },
            {
              type: 'image',
              src: moscow,
              alt: "Priorização MoSCoW das próximas melhorias: must have (novos tokens, critérios mínimos de acessibilidade, documentação básica e responsividade), should have, could have e won't have.",
              cols: 2,
            },
            {
              type: 'image',
              src: roadmap,
              alt: 'Roadmap das releases 0.1 e 0.2 em linha do tempo, com uma barra para cada frente: princípios, foundations, ilustrações, iconografia, variáveis de estilo e documentação.',
              cols: 2,
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'Consistência se constrói negociando com cada time.',
        },
      ],
      meta: {
        title: 'Suitcase Design System, do Hurb · Nathan Santos',
        description:
          'Estruturamos o design system do Hurb do inventário à primeira versão, com uma só linguagem para os produtos em web, iOS e Android.',
        image: '/og/case-suitcase.jpg',
        imageAlt:
          'Prévia do case do Suitcase Design System, do Hurb: a home da documentação, com "Consistência. Qualidade. Rapidez.", ao lado do logo de Nathan Santos.',
      },
    },
    en: {
      title: 'A single language for Hurb’s products',
      titleLines: ['A single language', 'for Hurb’s products'],
      line: 'We structured Hurb’s design system, from the inventory to the first version.',
      feature: {
        type: 'image',
        src: doc,
        alt: 'Pages of the Suitcase documentation: the home page, with "Consistency. Quality. Speed.", getting started, colors, typography, brand, content, component status and the Pill component page.',
      },
      numbers: [
        { value: 'Web, iOS and Android', label: 'in a single language' },
        { value: ['Useful from', 'day one'], label: 'for every team' },
        { value: 'Health measured', label: 'in every component' },
        { value: 'Roadmap', label: 'driven by the people who use it' },
      ],
      intro: [
        'Hurb had products on web, iOS and Android growing without a common language. As the first team dedicated to the design system, we structured Suitcase from the inventory to the first version.',
        'I focused on facilitation between design, product and engineering across every squad.',
        'The challenge was to bring consistency and scale without slowing down the teams already shipping.',
      ],
      facts: {
        company: 'Hurb',
        sector: 'Traveltech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo.
        team: ['2 designers', '3 devs', '2 stakeholders'],
        period: ['Oct/2022', '— May/2023'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'Each product spoke its own language',
          indexLabel: 'Problem',
          text: [
            'Demands kept growing, and so did the inconsistencies between design and each technology. There were Figma libraries, but they didn’t match what was in production, and handoff stalled.',
            'We started from the web front-end technical documentation, while the team defined its processes and what day-to-day work would look like.',
          ],
          media: [
            {
              type: 'image',
              src: team,
              alt: 'Suitcase team org chart: the Design Ops lead with four designers, Nathan Santos among them, and the web and mobile tech leads with the developers of each platform. The other names are blurred.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Measure before building',
          indexLabel: 'Immersion',
          text: [
            'Before creating any component, we brought design, product and engineering together to map what already existed.',
            'We defined health criteria for each component across design, technology, documentation and prioritization.',
          ],
          media: [
            {
              type: 'image',
              src: clustersDesign,
              alt: 'Design health criteria in two groups: functional (overrides, properties, naming and layer order) and perceptual (design tokens 2.0, resizing and states).',
              cols: 2,
            },
            {
              type: 'image',
              src: clustersTech,
              alt: 'Technology health criteria: alignment (design tokens 2.0 and design fidelity) and quality (reviewed and tested).',
              cols: 2,
            },
            {
              type: 'image',
              src: clustersDocs,
              alt: 'Documentation health criteria: guides (structure, practices and accessibility) and representation (handoff, visualization and code).',
              cols: 2,
            },
            {
              type: 'image',
              src: clustersPriority,
              alt: 'Prioritization criteria: the status on each platform (Figma, web, Android and iOS) and the effort, frequency, class and criticality criteria.',
              cols: 2,
            },
          ],
        },
        {
          kind: 'section',
          title: 'Health in plain sight',
          indexLabel: 'Planning',
          text: [
            'With the criteria in place, we assessed every component in the web library and cross-checked it with what existed in the other libraries.',
            'The result became the design system’s tracking base, with indicators, task triggers and the backlog filter.',
          ],
          media: [
            {
              type: 'image',
              src: monitoring,
              alt: 'Design system tracking bases: the token list, a health dashboard with charts of healthy and mapped components, and the component table with the status of each criterion.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'A team with its own routine',
          indexLabel: 'Development',
          text: [
            'With the scope clear, the challenge became the team. So we created internal documentation, aligned the kanban with engineering tasks, organized files by task stage and held weekly evolution ceremonies.',
            'With that internal structure in place, we prepared the libraries for the people who would use them.',
          ],
          media: [
            {
              type: 'image',
              src: docCoda,
              alt: 'The team’s internal documentation: the token map in circles, from the component core to mode and typography tokens, and the Suitcase welcome page, with the index of tools, metrics, roadmap and research.',
            },
            {
              type: 'image',
              src: proccess,
              alt: 'The team’s process board in columns, from request to delivery (generate, ideate, explore, ship, build, release and done), with the expectations, deliverables, time, people and tools for each stage.',
            },
            {
              type: 'image',
              src: files,
              alt: 'The team’s Figma files, organized by task stage: in progress, handoff, resources, contribution and playbooks.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'The first version',
          indexLabel: 'Implementation',
          text: [
            'The teams needed a milestone to start the transition. We launched the first version of Suitcase, with design tokens, libraries and open documentation.',
            'Support materials helped each squad bring the design system into their day-to-day work.',
            'The core library covers web, iOS and Android, in light and dark themes, with a single language that was useful to every team from day one.',
          ],
          link: {
            label: 'See the official documentation',
            href: 'https://hurbdesign.supernova-docs.io/suitcase/',
          },
          media: [
            {
              type: 'image',
              src: libraries,
              alt: 'Suitcase libraries in Figma: core (web, iOS and Android, in light and dark themes), foundations (colors and typography), support (global, states, icons and illustrations) and playbooks.',
            },
            {
              type: 'image',
              src: tokens,
              alt: 'Design token table: global and feedback colors, with text, icon and surface examples, and the border, size, spacing, radius, shadow and typography scales.',
            },
            {
              type: 'image',
              src: playbooks,
              alt: 'Covers and pages of the support playbooks, such as working with the design system in Figma, creating tokens and the task flow, and component guides, such as Pill.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Continuous listening',
          indexLabel: 'Follow-up',
          text: [
            'With the first version live, surveys with designers, PMs and devs worked as our gauge and fed an insights catalog. In one of them, with 20 responses, 95% had already visited the documentation and 75% gave a 4 or 5 to how easy it was to find what they were looking for.',
            'The roadmap for the next releases came out of that catalog, and we prioritized it together.',
          ],
          media: [
            {
              type: 'image',
              src: research,
              alt: 'Results of the survey with design system users, in pie and bar charts, on how often they check the documentation and how easy it is to find what they are looking for.',
            },
            {
              type: 'image',
              src: insights,
              alt: 'Catalog of survey insights in a table, with the status, area, what, why, facts and opportunities of each insight.',
            },
            {
              type: 'image',
              src: moscow,
              alt: "MoSCoW prioritization of the next improvements: must have (new tokens, minimum accessibility criteria, basic documentation and responsiveness), should have, could have and won't have.",
              cols: 2,
            },
            {
              type: 'image',
              src: roadmap,
              alt: 'Roadmap for releases 0.1 and 0.2 on a timeline, with a bar for each workstream: principles, foundations, illustrations, iconography, style variables and documentation.',
              cols: 2,
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'Consistency is built by negotiating with each team.',
        },
      ],
      meta: {
        title: 'Suitcase Design System, by Hurb · Nathan Santos',
        description:
          'We structured Hurb’s design system from the inventory to the first version, with one language for its products on web, iOS and Android.',
        image: '/og/case-suitcase.jpg',
        imageAlt:
          'Preview of the Suitcase Design System case, by Hurb: the documentation home page, with "Consistência. Qualidade. Rapidez." (Consistency. Quality. Speed.), next to the Nathan Santos logo.',
      },
    },
  },
};
