/*
 * Textos de "Como este portfólio foi feito" (D293), em PT e EN. A página
 * (src/layouts/MakingOf.astro) usa o layout de case (layouts/Case.astro), com o índice.
 * O foco é a cocriação com a IA (pedido do Nathan).
 *
 * `content` é o conteúdo de um case; `own` é o que só esta página tem, dentro das
 * seções 01, 03, 04 e 05 e depois da ficha técnica. Os fatos vêm do CLAUDE.md, do PLANO.md e das conversas do
 * projeto. As frases entre aspas são do Nathan, copiadas como ele escreveu
 * (traduzidas no EN).
 */
import type { ImageMetadata } from 'astro';
import type { Locale } from '../i18n/ui';
import scrollEn from '../assets/making-of/scroll-en.mp4?url';
import scrollPt from '../assets/making-of/scroll-pt.mp4?url';
import type { CaseContent, CaseImage, CaseTickerItem } from './cases/types';
import claroAgora from '../assets/making-of/claro-agora.webp';
import claroAntes from '../assets/making-of/claro-antes.webp';
import conversaMidia from '../assets/making-of/conversa-midia.webp';
import conversaScrollEn from '../assets/making-of/conversa-scroll-en.webp';
import conversaScrollPt from '../assets/making-of/conversa-scroll-pt.webp';
import conversaCodigo from '../assets/making-of/conversa-codigo.webp';
import conversaGrid from '../assets/making-of/conversa-grid.webp';
import conversaIngles from '../assets/making-of/conversa-ingles.webp';
import conversaStyleguide from '../assets/making-of/conversa-styleguide.webp';
import gridAgora from '../assets/making-of/grid-agora.webp';
import gridAntes from '../assets/making-of/grid-antes.webp';
import heroLente from '../assets/making-of/hero-lente.webp';
import heroLenteInvertida from '../assets/making-of/hero-lente-invertida.webp';
import heroLupa from '../assets/making-of/hero-lupa.webp';
import heroLupaInvertida from '../assets/making-of/hero-lupa-invertida.webp';
import heroTinta from '../assets/making-of/hero-tinta.webp';
import heroTintaInvertida from '../assets/making-of/hero-tinta-invertida.webp';
import identidade from '../assets/making-of/identidade.webp';
import muralA1 from '../assets/making-of/mural/a1.webp';
import muralA2 from '../assets/making-of/mural/a2.webp';
import muralA3 from '../assets/making-of/mural/a3.webp';
import muralA4 from '../assets/making-of/mural/a4.webp';
import muralA5 from '../assets/making-of/mural/a5.webp';
import muralA6 from '../assets/making-of/mural/a6.webp';
import muralA7 from '../assets/making-of/mural/a7.webp';
import muralA8 from '../assets/making-of/mural/a8.webp';
import muralB1 from '../assets/making-of/mural/b1.webp';
import muralB2 from '../assets/making-of/mural/b2.webp';
import muralB3 from '../assets/making-of/mural/b3.webp';
import muralB4 from '../assets/making-of/mural/b4.webp';
import muralB5 from '../assets/making-of/mural/b5.webp';
import muralB6 from '../assets/making-of/mural/b6.webp';
import muralB7 from '../assets/making-of/mural/b7.webp';
import muralB8 from '../assets/making-of/mural/b8.webp';

interface Item {
  name: string;
  text: string;
}

interface HeroVersion {
  src: ImageMetadata;
  inverted: ImageMetadata;
  alt: string;
}

interface MakingOf {
  /** O que viria do item da timeline, num case. */
  years: string;
  company: string;
  role: string;
  content: CaseContent;
  own: {
    /** A pilha 3D da home, no lugar da imagem de destaque (HomeStack.astro). */
    stack: { alt: string; label: string; value: string; hint: string };
    /** "Da mensagem à tela", depois da ficha técnica (MessageToScreen.astro). As mensagens
     *  e os agentes de cada etapa são os do histórico do projeto. */
    conversation: {
      label: string;
      orchestrator: string;
      stepLabel: string;
      steps: {
        agent: string;
        message: string;
        action: string;
        src: ImageMetadata;
        alt: string;
        video?: string;
      }[];
    };
    folder: { label: string; items: Item[] }[];
    /** As etapas do plano; o label é só para o leitor de tela. */
    plan: { label: string; stages: string[] };
    /** A tabela dos agentes; o label é só para o leitor de tela. */
    agents: {
      label: string;
      head: [string, string, string];
      rows: { name: string; scope: string; effort: string }[];
    };
    /** As três versões da hero (VersionSlider.astro). */
    hero: {
      versions: [HeroVersion, HeroVersion, HeroVersion];
      bars: [string, string];
      valueText: string;
      caption: string;
    };
    changes: CaseImage[];
    styleguide: {
      name: string;
      /** Nome da faixa com tipografia, escala, espaço e grid. */
      strip: string;
      colors: string;
      type: string;
      weights: string[];
      scale: string;
      sample: string;
      space: string;
      grid: string;
      grids: { columns: number; text: string }[];
      components: string;
      componentsAlt: string;
      button: string;
      link: string;
      tags: [string, string];
      number: Item;
    };
    kit: {
      name: string;
      media: CaseImage[];
      mural: { label: string; rows: CaseTickerItem[][] };
    };
  };
}

const image = (src: ImageMetadata, alt: string, cols: 2 | 4 = 4): CaseImage => ({
  type: 'image',
  src,
  alt,
  cols,
  tablet: cols,
  bare: true,
});

/** As peças do mural, na ordem dos dois trilhos, com o texto alternativo de cada idioma. */
const muralPieces: { src: ImageMetadata; pt: string; en: string }[] = [
  { src: muralA1, pt: 'Mancha em halftone sobre o grid', en: 'Halftone blot on the grid' },
  { src: muralA2, pt: 'Mancha azul em forma de laço', en: 'Blue loop-shaped blot' },
  { src: muralA3, pt: '10+ em contorno sobre azul', en: '10+ outlined on blue' },
  { src: muralA4, pt: 'Ícone de estalo', en: 'Spark icon' },
  { src: muralA5, pt: 'Mancha azul sobre preto', en: 'Blue blot on black' },
  { src: muralA6, pt: 'Nome com mancha de tinta, no claro', en: 'Name with an ink blot, light' },
  { src: muralA7, pt: 'Ícone de alvo sobre azul', en: 'Target icon on blue' },
  { src: muralA8, pt: 'Logo sobre as linhas do grid', en: 'Logo on the grid lines' },
  { src: muralB1, pt: 'Ícone de caminho sobre o grid', en: 'Path icon on the grid' },
  { src: muralB2, pt: 'Mancha azul em forma de onda', en: 'Blue wave-shaped blot' },
  { src: muralB3, pt: 'Nome com mancha de tinta, no escuro', en: 'Name with an ink blot, dark' },
  { src: muralB4, pt: 'Mancha clara em halftone sobre azul', en: 'Light halftone blot on blue' },
  { src: muralB5, pt: 'Mancha de tinta escorrida', en: 'Dripping ink blot' },
  { src: muralB6, pt: 'Etiqueta de cor #0000FF', en: '#0000FF color tag' },
  { src: muralB7, pt: '10+ sobre as linhas do grid', en: '10+ on the grid lines' },
  { src: muralB8, pt: 'Laço azul em halftone', en: 'Blue halftone loop' },
];
const mural = (locale: Locale): CaseTickerItem[][] =>
  [muralPieces.slice(0, 8), muralPieces.slice(8)].map((row) =>
    row.map((piece): CaseTickerItem => ({ type: 'image', src: piece.src, alt: piece[locale] })),
  );

export const makingOf: Record<Locale, MakingOf> = {
  pt: {
    years: '26',
    company: 'Projeto pessoal',
    role: 'Product Designer',
    content: {
      title: 'Como este portfólio foi feito',
      titleLines: ['Como este', 'portfólio foi feito'],
      line: 'Montei a pasta, escrevi as regras e tomei as decisões, enquanto agentes de IA cocriavam comigo.',
      numbers: [
        { value: '290+', label: 'decisões registradas até aqui' },
        { value: '5', label: 'agentes de IA, coordenados por um orquestrador' },
        { value: '190+', label: 'artefatos, de componentes a peças da identidade' },
        { value: '26', label: 'perguntas antes do código' },
      ],
      intro: [
        'Eu queria me reposicionar no LinkedIn e na forma como apresento quem eu sou e o meu trabalho. Então reuni com a IA referências da área e de empresas de destaque, e dessas conversas saíram a mensagem principal, o tom de voz, os textos e a estrutura do portfólio.',
        'O anterior foi feito com um template, e faltavam identidade, navegação e espaço para mostrar o que eu faço de melhor. Por isso decidi construir outro, com a minha marca e com agentes de IA.',
        'O desafio era cocriar com a IA em todas as etapas e continuar decidindo cada detalhe.',
      ],
      facts: {
        company: 'Projeto pessoal',
        sector: 'Portfólio',
        team: ['1 designer', '1 agente orquestrador', '5 agentes de IA'],
        period: ['dez/2026'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'A pasta veio primeiro',
          indexLabel: 'Pasta',
          text: [
            'Juntei numa pasta o que eu já tinha, para a IA usar a minha marca e os meus textos como referência. O que saiu daquelas conversas entrou junto, com os textos e a história de cada case já aprovados.',
          ],
        },
        {
          kind: 'section',
          title: 'Um documento com as regras',
          indexLabel: 'Documento',
          text: [
            'No documento, contei quem eu sou, o que faltava no meu portfólio anterior e como cada seção deveria funcionar. Também incluí dez portfólios de referência e um feedback sobre o que se espera de um designer hoje.',
            'Ele já trazia a base do visual e uma regra que valeu até o fim, porque nada seguia sem a minha aprovação.',
          ],
          list: [
            { strong: '18px', text: 'no texto base, com a escala toda em rem' },
            { strong: '4px', text: 'como passo dos espaçamentos' },
            { strong: '5 a 3', text: 'colunas, do desktop ao celular' },
            { strong: '#0000FF', text: 'como único destaque, sobre preto e branco' },
          ],
        },
        {
          kind: 'highlight',
          text: 'Todas as etapas, validações, decisões e caminhos a serem tomados devem ser aprovados antes de seguir.',
        },
        {
          kind: 'section',
          title: 'Cocriação do começo ao fim',
          indexLabel: 'Cocriação',
          text: [
            'A IA com quem eu conversava era um agente orquestrador. Ele leu a pasta, montou um plano antes de escrever qualquer código e trouxe as dúvidas numeradas, quase sempre com uma sugestão.',
            'Em cada etapa, ele dividia o trabalho entre os outros agentes, juntava o que cada um entregava e voltava com caminhos para eu testar no navegador. Eu trazia ideias e referências, e a etapa só terminava com a minha aprovação.',
            'Muitas respostas foram só “Aprovado.”, e outras mudaram o rumo do projeto, porque algumas ideias só se resolvem quando dá para usar.',
          ],
        },
        {
          kind: 'section',
          title: 'O que mudou no caminho',
          indexLabel: 'Mudanças',
          text: [
            'Eu passava os direcionamentos, tomava as decisões e respondia pelo julgamento de todo o processo. A IA cocriava comigo, expandia as soluções e trazia mais temas para a conversa.',
            'A hero passou por três versões. Começou com uma lente de vidro, depois teve uma lupa e hoje tem uma mancha de tinta que revela o contorno do nome, o grid e as especificações. O fundo perdeu quase todas as linhas e ficou com pontos nos cruzamentos do grid, e o tema claro foi refeito para funcionar como um espelho do escuro.',
          ],
        },
        {
          kind: 'section',
          title: 'O que ficou pronto',
          indexLabel: 'Resultado',
          text: [
            'O portfólio está no ar, em português e inglês, com os temas claro e escuro e quatro cases completos.',
            'Também ficaram o styleguide, que mantém o site consistente a cada mudança, e um kit para eu levar a mesma identidade para outros lugares.',
            'Depois de publicar, passei o site por uma auditoria de performance, acessibilidade e SEO. A nota foi de 80 para 89 em 100 com os ajustes que fizemos.',
          ],
        },
        {
          kind: 'highlight',
          text: 'Testei e avaliei tudo com personas sintéticas de perspectivas diferentes, porque cada olhar mostra o que ainda dá para melhorar.',
        },
      ],
      meta: {
        title: 'Como este portfólio foi feito · Nathan Santos',
        description:
          'O processo por trás deste portfólio: a pasta, o documento com as regras, a cocriação com agentes de IA e o que ficou pronto.',
        image: '/og/case-processo.jpg',
        imageAlt:
          'Prévia de "Como este portfólio foi feito": seis telas da home em uma pilha 3D, no tema escuro e no claro, ao lado do logo de Nathan Santos.',
      },
    },
    own: {
      stack: {
        alt: 'Oito telas da home em uma pilha 3D: hero, chamada, timeline e sobre, cada uma no tema escuro e no claro.',
        label: 'Girar a pilha de telas',
        value: 'giro {y}°, inclinação {x}°',
        hint: 'Arraste para girar',
      },
      conversation: {
        label: 'Da mensagem à tela, em seis etapas',
        orchestrator: 'Orquestrador',
        stepLabel: 'Etapa {n}: {agent}',
        steps: [
          {
            agent: 'Orquestrador',
            message: '“Leia o arquivo na pasta e comece a organizar o projeto.”',
            action: 'Leu a pasta, montou o plano e trouxe 26 perguntas.',
            src: conversaCodigo,
            alt: 'Editor de código com a árvore de pastas do projeto e o documento inicial aberto.',
          },
          {
            agent: 'Styleguide',
            message: '“Aprovo a etapa 1.”',
            action:
              'Chamou o agente de styleguide para montar as cores, a tipografia e os espaços.',
            src: conversaStyleguide,
            alt: 'Página do styleguide, com as cores e as opacidades.',
          },
          {
            agent: 'Interação',
            message: '“Gostei do grid, mas acho que podemos mesclar.”',
            action: 'Chamou o agente de interação para juntar linhas e pontos no mesmo grid.',
            src: conversaGrid,
            alt: 'Hero com o nome em destaque e o grid visível em volta dele, em linhas e pontos.',
          },
          {
            agent: 'Mídia',
            message: '“Antes de publicar, atualize as imagens que exportei!”',
            action:
              'Chamou o agente de mídia para preparar as imagens, os vídeos e as animações dos cases.',
            src: conversaMidia,
            alt: 'Mural com miniaturas das imagens e dos vídeos dos cases.',
          },
          {
            agent: 'Texto',
            message: '“Vamos criar uma skill para geração de texto.”',
            action:
              'Criou uma skill com o meu tom de voz, que o agente de texto usa em português e inglês.',
            src: conversaIngles,
            alt: 'Chamada da home em inglês.',
          },
          {
            agent: 'Revisão',
            message: '“Pode enviar.”',
            action: 'Publicou o site e chamou o agente de revisão para conferir tudo no ar.',
            src: conversaScrollPt,
            alt: 'Vídeo da página inicial, da hero até a seção Sobre.',
            video: scrollPt,
          },
        ],
      },
      folder: [
        {
          label: 'Antes da primeira conversa',
          items: [
            {
              name: 'CLAUDE.md',
              text: 'O documento com o contexto, as regras e a estrutura de cada seção.',
            },
            { name: 'docs/', text: 'Os textos aprovados, o tom de voz e os números de cada case.' },
            {
              name: 'refs/',
              text: 'A minha marca, a apresentação, os wireframes da timeline e as telas que me inspiraram.',
            },
            {
              name: 'assets/',
              text: 'O material dos cases, as fotos, o logo e os estilos exportados do Figma.',
            },
          ],
        },
        {
          label: 'Criado durante o projeto',
          items: [
            {
              name: 'PLANO.md',
              text: 'As decisões, cada uma com um código, e as etapas do projeto.',
            },
            {
              name: 'agents/',
              text: 'Os cinco agentes que o orquestrador chama, com o papel e os limites de cada um.',
            },
            { name: 'www/', text: 'O site, com o styleguide e os componentes.' },
            { name: 'previas/', text: 'As opções de cada ideia, para eu comparar e decidir.' },
          ],
        },
      ],
      plan: {
        label: 'Etapas do plano',
        stages: [
          'Plano e decisões',
          'Setup',
          'Styleguide e componentes',
          'Página inicial',
          'Cases',
          'Inglês, revisão e publicação',
          'Imagens, textos e melhorias',
        ],
      },
      agents: {
        label: 'Agentes de IA do projeto',
        head: ['Agente', 'Escopo', 'Esforço'],
        rows: [
          {
            name: 'Orquestrador',
            scope: 'Plano, divisão das tarefas e conversa comigo',
            effort: 'Alto',
          },
          {
            name: 'Styleguide',
            scope: 'Cores, tipografia, espaços e componentes',
            effort: 'Médio',
          },
          { name: 'Interação', scope: 'Scroll, animações e efeitos', effort: 'Alto' },
          { name: 'Mídia', scope: 'Imagens, vídeos e animações dos cases', effort: 'Médio' },
          { name: 'Texto', scope: 'Português e inglês, no meu tom de voz', effort: 'Médio' },
          {
            name: 'Revisão',
            scope: 'Acessibilidade, performance e cinco larguras de tela',
            effort: 'Médio',
          },
        ],
      },
      hero: {
        versions: [
          {
            src: heroLente,
            inverted: heroLenteInvertida,
            alt: 'Primeira versão da hero, com uma lente de vidro sobre o final da palavra nathan.',
          },
          {
            src: heroLupa,
            inverted: heroLupaInvertida,
            alt: 'Segunda versão da hero, com o nome distorcido por uma lupa sobre um fundo de pontos.',
          },
          {
            src: heroTinta,
            inverted: heroTintaInvertida,
            alt: 'Versão atual da hero, com uma mancha de tinta azul que revela o contorno das letras.',
          },
        ],
        bars: [
          'Barra entre a primeira e a segunda versão da hero',
          'Barra entre a segunda e a terceira versão da hero',
        ],
        valueText: '{value}% da largura',
        caption: 'tema claro',
      },
      changes: [
        image(gridAntes, 'Seção Sobre com as linhas do grid inteiras no fundo.', 2),
        image(gridAgora, 'Seção Sobre com os pontos do grid e poucas linhas inteiras no fundo.', 2),
        image(
          claroAntes,
          'Primeira versão do tema claro, com fundo lilás claro e a chamada em preto.',
          2,
        ),
        image(claroAgora, 'Tema claro atual, com fundo branco e a chamada em lilás claro.', 2),
      ],
      styleguide: {
        name: 'Styleguide',
        strip: 'Tipografia, escala, espaço e grid',
        colors: 'Cores',
        type: 'Tipografia',
        weights: ['Regular', 'SemiBold', 'Bold', 'Black'],
        scale: 'Escala',
        sample: 'Percorrendo o caminho...',
        space: 'Espaço',
        grid: 'Grid',
        grids: [
          { columns: 5, text: 'Desktop' },
          { columns: 4, text: 'Tablet' },
          { columns: 3, text: 'Celular' },
        ],
        components: 'Componentes',
        componentsAlt:
          'Alguns componentes do styleguide: logo, botão, link, etiquetas, ícones, especificação e big number.',
        button: 'Ver case',
        link: 'LinkedIn',
        tags: ['Fintech', 'Design system'],
        number: { name: '3x+', text: 'conversão' },
      },
      kit: {
        name: 'Kit de identidade',
        media: [
          image(
            identidade,
            'Peças do kit de identidade, com fundos de grid e halftone e manchas de tinta azul.',
          ),
        ],
        mural: {
          label: 'Mural com as peças do kit de identidade, em dois trilhos',
          rows: mural('pt'),
        },
      },
    },
  },
  en: {
    years: '26',
    company: 'Personal project',
    role: 'Product Designer',
    content: {
      title: 'How this portfolio was made',
      titleLines: ['How this', 'portfolio was made'],
      line: 'I put the folder together, wrote the rules and made the decisions, while AI agents co-created with me.',
      numbers: [
        { value: '290+', label: 'decisions recorded so far' },
        { value: '5', label: 'AI agents, coordinated by an orchestrator' },
        { value: '190+', label: 'artifacts, from components to identity pieces' },
        { value: '26', label: 'questions before any code' },
      ],
      intro: [
        'I wanted to reposition myself on LinkedIn and in the way I present who I am and my work. So I gathered references from the field and from leading companies together with AI, and those conversations gave me the main message, the tone of voice, the copy and the structure of the portfolio.',
        'The previous one was made with a template, and it lacked identity, navigation and room to show what I do best. That is why I decided to build another one, with my own brand and with AI agents.',
        'The challenge was to co-create with AI at every stage and still decide every detail.',
      ],
      facts: {
        company: 'Personal project',
        sector: 'Portfolio',
        team: ['1 designer', '1 orchestrator agent', '5 AI agents'],
        period: ['Dec/2026'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'The folder came first',
          indexLabel: 'Folder',
          text: [
            'I gathered what I already had in one folder, so the AI could use my brand and my writing as a reference. What came out of those conversations went in too, with the copy and the story of each case already approved.',
          ],
        },
        {
          kind: 'section',
          title: 'A document with the rules',
          indexLabel: 'Document',
          text: [
            'In the document, I explained who I am, what was missing in my previous portfolio and how each section should work. I also included ten reference portfolios and a piece of feedback on what is expected from a designer today.',
            'It already had the visual foundation and one rule that held until the end, because nothing moved forward without my approval.',
          ],
          list: [
            { strong: '18px', text: 'for base text, with the whole scale in rem' },
            { strong: '4px', text: 'as the spacing step' },
            { strong: '5 to 3', text: 'columns, from desktop to mobile' },
            { strong: '#0000FF', text: 'as the only accent, over black and white' },
          ],
        },
        {
          kind: 'highlight',
          text: 'Every stage, validation, decision and path to be taken must be approved before moving on.',
        },
        {
          kind: 'section',
          title: 'Co-creation from start to finish',
          indexLabel: 'Co-creation',
          text: [
            'The AI I talked to was an orchestrator agent. It read the folder, put a plan together before writing any code and brought me numbered questions, almost always with a suggestion.',
            'At each stage, it divided the work among the other agents, gathered what each one delivered and came back with paths for me to test in the browser. I brought ideas and references, and a stage only ended with my approval.',
            'Many answers were just “Approved.”, and others changed the direction of the project, because some ideas only come together once you can use them.',
          ],
        },
        {
          kind: 'section',
          title: 'What changed along the way',
          indexLabel: 'Changes',
          text: [
            'I gave the direction, made the decisions and was responsible for the judgment throughout the process. The AI co-created with me, expanded the solutions and brought more topics into the conversation.',
            'The hero went through three versions. It started with a glass lens, then had a magnifier, and now has an ink blot that reveals the outline of the name, the grid and the specs. The background lost almost all of its lines and kept dots where the grid crosses, and the light theme was redone to work as a mirror of the dark one.',
          ],
        },
        {
          kind: 'section',
          title: 'What we ended up with',
          indexLabel: 'Result',
          text: [
            'The portfolio is live, in Portuguese and English, with light and dark themes and four complete cases.',
            'There is also the styleguide, which keeps the site consistent with every change, and a kit so I can take the same identity to other places.',
            'After launch, I ran the site through an audit covering performance, accessibility and SEO. The score went from 80 to 89 out of 100 with the adjustments we made.',
          ],
        },
        {
          kind: 'highlight',
          text: 'I tested and reviewed everything with synthetic personas from different perspectives, because each one shows what can still get better.',
        },
      ],
      meta: {
        title: 'How this portfolio was made · Nathan Santos',
        description:
          'The process behind this portfolio: the folder, the document with the rules, the co-creation with AI agents and what we ended up with.',
        image: '/og/case-processo.jpg',
        imageAlt:
          'Preview of "How this portfolio was made": six home page screens in a 3D stack, in the dark and the light theme, next to the Nathan Santos logo.',
      },
    },
    own: {
      stack: {
        alt: 'Eight home page screens in a 3D stack: hero, statement, timeline and about, each in the dark and the light theme.',
        label: 'Rotate the stack of screens',
        value: 'rotation {y}°, tilt {x}°',
        hint: 'Drag to rotate',
      },
      conversation: {
        label: 'From message to screen, in six steps',
        orchestrator: 'Orchestrator',
        stepLabel: 'Step {n}: {agent}',
        steps: [
          {
            agent: 'Orchestrator',
            message: '“Read the file in the folder and start organizing the project.”',
            action: 'Read the folder, put the plan together and brought 26 questions.',
            src: conversaCodigo,
            alt: 'Code editor with the project folder tree and the initial document open.',
          },
          {
            agent: 'Styleguide',
            message: '“I approve stage 1.”',
            action: 'Called the styleguide agent to set up color, type and spacing.',
            src: conversaStyleguide,
            alt: 'Styleguide page, with the colors and opacities.',
          },
          {
            agent: 'Interaction',
            message: '“I liked the grid, but I think we can mix them.”',
            action:
              'Called the interaction agent to bring lines and dots together in the same grid.',
            src: conversaGrid,
            alt: 'Hero with the name in focus and the grid visible around it, in lines and dots.',
          },
          {
            agent: 'Media',
            message: '“Before publishing, update the images I exported!”',
            action: 'Called the media agent to prepare the case images, videos and animations.',
            src: conversaMidia,
            alt: 'Wall of thumbnails of the case images and videos.',
          },
          {
            agent: 'Copy',
            message: '“Let’s create a skill for writing text.”',
            action:
              'Created a skill with my tone of voice, which the copy agent uses in Portuguese and English.',
            src: conversaIngles,
            alt: 'Home statement in English.',
          },
          {
            agent: 'Review',
            message: '“You can push it.”',
            action: 'Published the site and called the review agent to check everything live.',
            src: conversaScrollEn,
            alt: 'Video of the homepage, from the hero to the About section.',
            video: scrollEn,
          },
        ],
      },
      folder: [
        {
          label: 'Before the first conversation',
          items: [
            {
              name: 'CLAUDE.md',
              text: 'The document with the context, the rules and the structure of each section.',
            },
            {
              name: 'docs/',
              text: 'The approved copy, the tone of voice and the numbers of each case.',
            },
            {
              name: 'refs/',
              text: 'My brand, my presentation, the timeline wireframes and the screens that inspired me.',
            },
            {
              name: 'assets/',
              text: 'The case material, the photos, the logo and the styles exported from Figma.',
            },
          ],
        },
        {
          label: 'Created during the project',
          items: [
            {
              name: 'PLANO.md',
              text: 'The decisions, each one with a code, and the project stages.',
            },
            {
              name: 'agents/',
              text: 'The five agents the orchestrator calls, with the role and the limits of each one.',
            },
            { name: 'www/', text: 'The site, with the styleguide and the components.' },
            {
              name: 'previas/',
              text: 'The options for each idea, so I could compare and decide.',
            },
          ],
        },
      ],
      plan: {
        label: 'Stages of the plan',
        stages: [
          'Plan and decisions',
          'Setup',
          'Styleguide and components',
          'Home page',
          'Cases',
          'English, review and launch',
          'Images, copy and improvements',
        ],
      },
      agents: {
        label: 'AI agents in the project',
        head: ['Agent', 'Scope', 'Effort'],
        rows: [
          {
            name: 'Orchestrator',
            scope: 'The plan, the division of tasks and the conversation with me',
            effort: 'High',
          },
          { name: 'Styleguide', scope: 'Color, type, spacing and components', effort: 'Medium' },
          { name: 'Interaction', scope: 'Scroll, animations and effects', effort: 'High' },
          { name: 'Media', scope: 'Images, videos and animations for the cases', effort: 'Medium' },
          { name: 'Copy', scope: 'Portuguese and English, in my tone of voice', effort: 'Medium' },
          {
            name: 'Review',
            scope: 'Accessibility, performance and five screen widths',
            effort: 'Medium',
          },
        ],
      },
      hero: {
        versions: [
          {
            src: heroLente,
            inverted: heroLenteInvertida,
            alt: 'First version of the hero, with a glass lens over the end of the word nathan.',
          },
          {
            src: heroLupa,
            inverted: heroLupaInvertida,
            alt: 'Second version of the hero, with the name distorted by a magnifier over a dotted background.',
          },
          {
            src: heroTinta,
            inverted: heroTintaInvertida,
            alt: 'Current version of the hero, with a blue ink blot revealing the outline of the letters.',
          },
        ],
        bars: [
          'Bar between the first and second versions of the hero',
          'Bar between the second and third versions of the hero',
        ],
        valueText: '{value}% of the width',
        caption: 'light theme',
      },
      changes: [
        image(gridAntes, 'About section with full grid lines in the background.', 2),
        image(
          gridAgora,
          'About section with the grid dots and a few full lines in the background.',
          2,
        ),
        image(
          claroAntes,
          'First version of the light theme, with a pale lilac background and the statement in black.',
          2,
        ),
        image(
          claroAgora,
          'Current light theme, with a white background and the statement in pale lilac.',
          2,
        ),
      ],
      styleguide: {
        name: 'Styleguide',
        strip: 'Type, scale, spacing and grid',
        colors: 'Colors',
        type: 'Typography',
        weights: ['Regular', 'SemiBold', 'Bold', 'Black'],
        scale: 'Scale',
        sample: 'Walking the path...',
        space: 'Spacing',
        grid: 'Grid',
        grids: [
          { columns: 5, text: 'Desktop' },
          { columns: 4, text: 'Tablet' },
          { columns: 3, text: 'Mobile' },
        ],
        components: 'Components',
        componentsAlt:
          'Some components from the styleguide: logo, button, link, tags, icons, spec label and big number.',
        button: 'View case',
        link: 'LinkedIn',
        tags: ['Fintech', 'Design system'],
        number: { name: '3x+', text: 'conversion' },
      },
      kit: {
        name: 'Identity kit',
        media: [
          image(
            identidade,
            'Pieces from the identity kit, with grid and halftone backgrounds and blue ink blots.',
          ),
        ],
        mural: { label: 'Wall with the identity kit pieces, on two tracks', rows: mural('en') },
      },
    },
  },
};
