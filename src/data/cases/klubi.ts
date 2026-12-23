/**
 * Case 2 · App nativo Klubi (etapa 5c).
 *
 * Textos: docs/"Portfólio · Conteúdo e decisões.md", seção "Case 2 · App nativo
 * Klubi". Mudanças pedidas pelo Nathan na 5c: os big numbers só com a variação,
 * na ordem nota na Play Store, satisfação, conversão e vendas, com "1/3" / "de
 * participação nas vendas"; os títulos das seções sem ponto final; "nota" por
 * "avaliação" na frase de encerramento. Escolhas de apresentação, marcadas
 * como sugestão (fáceis de desfazer aqui):
 *   - título em 2 linhas (D205): "Um app que virou" / "1/3 das vendas";
 *   - o "Contexto e desafio" em dois parágrafos, com "O desafio era…" no último;
 *   - "O gatilho": os quatro números do doc viram a lista em destaque da seção
 *     (como big numbers menores, nas colunas 2 a 5), em caixas da cor inversa
 *     ao fundo (pedido do Nathan);
 *   - "A lacuna que virou a maior entrega" em 3 parágrafos, com "2,5% para 8%"
 *     e "1/3" em negrito (pedido do Nathan);
 *   - a última frase do "O app também na vitrine" ("A avaliação foi de 2,8 para
 *     4,3 e passou a refletir o que víamos dentro do app.") sai do parágrafo e
 *     fecha o case como texto destacado, como nos outros. Para desfazer,
 *     devolva a frase ao fim do parágrafo e apague o bloco 'highlight'.
 *
 * Ficha: Time em linhas, uma área por linha (D164); Quando em duas linhas
 * ("abr/2025", "— out/2026").
 *
 * Mídia (pedido do Nathan na 5c, com o portfólio atual como referência de
 * comportamento):
 *   - Destaque do topo: a capa animada (MP4, sem placa, com o próprio fundo); o
 *     poster só com o vídeo parado (o primeiro quadro é outra cena).
 *   - Logo abaixo da ficha técnica: o vídeo que avança com o scroll (bloco
 *     'scrub'): splash → walkthrough → tela em branco, com o fundo do painel
 *     seguindo o da animação (a trilha de cores do script de mídia).
 *   - Como era antes: as 7 telas do app antigo num ticker de uma linha.
 *   - Olhar para dentro: os dois fluxos do app anterior, largos, ampliáveis.
 *   - A lacuna que virou a maior entrega: a simulação de consórcio (Lottie),
 *     sem placa; no desktop, o texto preso nas colunas 4 e 5 e a animação na
 *     coluna 2, na altura da tela (layout 'aside').
 *   - Lançar, medir, melhorar (8 telas) e O app também na vitrine (7 telas):
 *     faixas presas (nas colunas 2 a 5 do desktop, ao lado do índice) que
 *     andam na horizontal com o scroll, na ordem do
 *     portfólio atual. A tela de pagamentos do Lançar usa o TelaPagamentos.lottie
 *     (mesma tela do payments.lottie do atual, com poster).
 *
 * Índice (D186, D187, D201): nome curto em cada seção (indexLabel), diferente
 * do título; Impacto, Contexto e desafio e Ficha técnica são o item "00
 * Introdução". Os nomes em inglês, para o content.en da etapa 6 (D194):
 * Before · Trigger · Discovery · Acquisition · Improvement · Storefront.
 */
import type { CaseEntry, CaseTickerItem } from './types';
import scrollColors from '../../assets/klubi-scroll-colors.json';
import coverPoster from '../../assets/cases/klubi/capa-animada-poster.webp';
import startFlow from '../../assets/cases/klubi/start-user-flow.webp';
import endFlow from '../../assets/cases/klubi/end-user-flow.webp';
import old1 from '../../assets/cases/klubi/app-antigo/old-app-01.webp';
import old2 from '../../assets/cases/klubi/app-antigo/old-app-02.webp';
import old3 from '../../assets/cases/klubi/app-antigo/old-app-03.webp';
import old4 from '../../assets/cases/klubi/app-antigo/old-app-04.webp';
import old5 from '../../assets/cases/klubi/app-antigo/old-app-05.webp';
import old6 from '../../assets/cases/klubi/app-antigo/old-app-06.webp';
import old7 from '../../assets/cases/klubi/app-antigo/old-app-07.webp';
import indicate from '../../assets/cases/klubi/telas-novas/indicate-with-balance.webp';
import shop from '../../assets/cases/klubi/telas-novas/clube-shop.webp';
import fixedBid from '../../assets/cases/klubi/telas-novas/fixed-bid.webp';
import consortium from '../../assets/cases/klubi/telas-novas/consortium.webp';
import insurance from '../../assets/cases/klubi/telas-novas/simulate-insurance-celular-plan-settings.webp';
import cardValidated from '../../assets/cases/klubi/telas-novas/simulate-insurance-celular-credit-card-number-validated.webp';

const LOTTIE = '/media/klubi/lottie';
const lottie = (name: string, label: string): CaseTickerItem => ({
  type: 'lottie',
  src: `${LOTTIE}/${name}/data.json`,
  label,
});

export const klubi: CaseEntry = {
  slug: 'klubi-native-app',
  content: {
    pt: {
      title: 'Um app que virou 1/3 das vendas',
      titleLines: ['Um app que virou', '1/3 das vendas'],
      line: 'Liderei o design do novo app nativo do Klubi, do discovery ao lançamento.',
      feature: {
        type: 'video',
        src: '/media/klubi/capa-animada.mp4',
        poster: coverPoster,
        uploaded: '2026-12-18',
        seconds: 36,
        stillPoster: true,
        // Sem a barra de controles (decisão do Nathan): pausa no clique, ou
        // Enter e espaço com o foco no vídeo.
        controls: false,
        bare: true,
        label:
          'Capa animada do app novo do Klubi: sobre o fundo preto, a tela "Do primeiro passo à conquista" no centro e, em volta, cartões do app, como os planos, a assistente Kris, os seguros, o extrato com os lances e a barra de navegação.',
      },
      numbers: [
        { value: '+54%', label: 'nota na Play Store' },
        { value: '+44%', label: 'satisfação' },
        { value: '3,2x', label: 'conversão na aquisição' },
        { value: '1/3', label: 'de participação nas vendas' },
      ],
      intro: [
        'O Klubi precisava de um app à altura do produto, e eu liderei o design da descoberta ao lançamento.',
        'Acumulei o papel de PM, conduzindo as frentes com stakeholders e definindo os próximos passos entre escopo técnico e impacto no negócio.',
        'O desafio era trocar uma solução limitada por um app que resolvesse sozinho o dia a dia do membro.',
      ],
      facts: {
        company: 'Klubi',
        sector: 'Fintech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo.
        team: ['2 designers', '2 tech leads', '5 devs', '6 stakeholders'],
        period: ['abr/2025', '— out/2026'],
      },
      blocks: [
        {
          kind: 'scrub',
          src: `${LOTTIE}/sequencia-scroll/data.json`,
          label:
            'Abertura do app novo do Klubi, que avança com o scroll: o splash amarelo, o passo a passo com fotos e as frases "Inteligência para decidir", "planejar", "conquistar" e "proteger", e uma tela em branco no fim.',
          colors: scrollColors.colors,
        },
        {
          kind: 'section',
          title: 'Como era antes',
          indexLabel: 'Antes',
          text: [
            'O app antigo era uma versão web adaptada para o celular. Ele era difícil de escalar e não cobria tudo o que o produto oferecia, então deixava lacunas na experiência do membro.',
            'Quando precisava de ajuda, o membro tinha que chamar o atendimento, porque até tarefas simples dependiam de alguém do outro lado.',
          ],
          media: [
            {
              type: 'ticker',
              label: 'Sete telas do app antigo, que andam de lado.',
              rows: [
                [
                  {
                    type: 'image',
                    src: old1,
                    alt: 'Tela de login do app antigo: o logo do Klubi, "Acessar área do membro", os campos de CPF e senha, o botão Entrar desativado, o botão "Primeiro acesso" e o link "Esqueci minha senha".',
                  },
                  {
                    type: 'image',
                    src: old2,
                    alt: 'Tela inicial do app antigo: a lista "Seus planos", com um plano de games com o aviso "Pagamento em dia" e um plano de celular cancelado, e a lista "Você também pode", com acompanhar mensalidades, acessar descontos e recomendar o Klubi.',
                  },
                  {
                    type: 'image',
                    src: old3,
                    alt: 'Tela de um plano do app antigo: o valor do crédito e a mensalidade desfocados, "24 de 24 meses", os atalhos Reunião mensal, Extrato e Mensalidades e o histórico de mensalidades pagas, por boleto e Pix.',
                  },
                  {
                    type: 'image',
                    src: old4,
                    alt: 'Tela de detalhes do plano no app antigo: "Você já pagou", o valor desfocado, "24 de 24 meses", a barra do 1º ao 24º mês com a liberação do crédito no 12º, e as linhas de valor do crédito, prazo e mensalidade.',
                  },
                  {
                    type: 'image',
                    src: old5,
                    alt: 'Tela "Antecipar mensalidades" do app antigo: um aviso para pagar a mensalidade em aberto, o texto sobre receber o crédito a partir do 6º mês, o seletor de quantidade de mensalidades, o botão "Entenda como funciona" e o botão Continuar desativado.',
                  },
                  {
                    type: 'image',
                    src: old6,
                    alt: 'Tela "Resumo da compra" do app antigo, com a faixa "Mensalidade reduzida em 30% até a conquista", o plano de imóvel com valor desfocado, os dados de cadastro, o pagamento por Pix e o botão "Finalizar pagamento".',
                  },
                  {
                    type: 'image',
                    src: old7,
                    alt: 'Aviso "Autorização concluída" do app antigo, sobre uma tela desfocada, com uma ilustração de celular e o texto "Acompanhe as informações enviadas no seu WhatsApp ou email."',
                  },
                ],
              ],
            },
          ],
        },
        {
          kind: 'section',
          title: 'O gatilho',
          indexLabel: 'Virada',
          text: [
            'A virada veio da necessidade de um canal mais próximo e ativo com o membro, com custo menor, e de uma base técnica que já não acompanhava a empresa.',
            'Os números deixavam a prioridade clara:',
          ],
          list: [
            { strong: '2,8', text: 'na Play Store' },
            { strong: 'Custo alto', text: 'com WhatsApp' },
            { strong: 'Atendimento', text: 'preso em tarefas simples' },
            { strong: 'Ruído', text: 'desde a contratação' },
          ],
        },
        {
          kind: 'text',
          text: [
            'O app nativo já aparecia nas nossas conversas entre design, produto e tecnologia, mas outras demandas sempre vinham antes. A prioridade mudou por causa do push. O atendimento era todo pelo WhatsApp, que tinha custo por mensagem e pouco rastreamento, e para ter push precisávamos de um app nativo. Com esse argumento, convencemos a área de negócio.',
            'A área de negócio queria começar com um chat conversacional já na abertura do app. Mostrei que era alto o volume de usuários que recusavam um "atendimento por robô" e que as reclamações sobre os canais de atendimento ainda pesavam nas avaliações.',
            'Por isso combinamos que precisávamos aprender com as interfaces antes de decidir como abordar o chat e o conversacional.',
          ],
        },
        {
          kind: 'section',
          title: 'Olhar para dentro',
          indexLabel: 'Descoberta',
          text: [
            'Começamos lendo os feedbacks que os membros já davam, mas também analisamos conversas do atendimento, ouvimos stakeholders e abrimos espaço para o time todo propor caminhos.',
            'Usamos IA para juntar todos esses feedbacks e conversas numa só base de dados que embasou todas as decisões. Os agentes resumiam o material e eu analisava e levantava os insights.',
            'O primeiro escopo foi a ação central para o membro manter o plano ativo, ou seja, entrar no app, ver os detalhes do plano e pagar a mensalidade.',
            'Essa é uma tarefa do dia a dia, que gera valor e permite comparar direto com a solução antiga.',
          ],
          media: [
            {
              type: 'image',
              src: startFlow,
              alt: 'Fluxo de entrada no app, tela a tela, ligadas por setas: o splash, as quatro telas de boas-vindas com fotos, o acesso por telefone e código, com os caminhos de erro e de reenvio, a confirmação por CPF e selfie, o carregamento e a tela inicial.',
            },
          ],
        },
        {
          kind: 'text',
          text: [
            'Com os insights e os requisitos de fluxo e telas em mãos, experimentamos ferramentas de IA para ideação e prototipação para não começar do 0 a partir de uma tela em branco.',
            'Esses experimentos guiaram a definição dos nossos padrões e de como adaptar diretrizes de design a um workflow com IA, e viraram a base para desenvolver todas as telas dali em diante.',
          ],
        },
        {
          kind: 'media',
          media: [
            {
              type: 'image',
              src: endFlow,
              alt: 'Fluxo do plano ao pagamento da mensalidade, tela a tela, ligadas por setas: os detalhes do plano, a tela de pagamentos, a escolha entre Pix e boleto, o código copiado, as instruções, o pagamento recebido, o pagamento aguardando e a ajuda do atendimento.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'A lacuna que virou a maior entrega',
          indexLabel: 'Aquisição',
          layout: 'aside',
          // Texto do Nathan (18/12/2026): 4 parágrafos, com a aquisição e os valores em negrito.
          text: [
            [
              'Na validação com o time interno, apareceu um fluxo essencial fora das primeiras fases: ',
              { strong: 'a aquisição' },
              '.',
            ],
            'Negociamos com os stakeholders de cada área e entendemos que o novo app só justificaria o uso, sem perder valor, se tudo o que já tinha sido levantado entrasse nele. Por isso conseguimos ajustar com a diretoria o prazo de lançamento.',
            [
              'Levamos para o app o que a experimentação já tinha ensinado no site e desenhamos a aquisição nativa. Foi a maior entrega de valor do projeto, porque a conversão foi de ',
              { strong: '2,5% para 8%' },
              ' e ficou 3,2 vezes maior.',
            ],
            [
              'Com isso, o app passou a responder por ',
              { strong: '1/3 das vendas da companhia' },
              '.',
            ],
          ],
          media: [
            {
              type: 'lottie',
              src: `${LOTTIE}/simulacao-consorcio/data.json`,
              label:
                'Fluxo completo da simulação de consórcio no app: da tela inicial, com Consórcios e Seguros, à escolha do plano e das mensalidades de um celular.',
              bare: true,
            },
          ],
        },
        {
          kind: 'section',
          title: 'Lançar, medir, melhorar',
          indexLabel: 'Melhoria',
          text: [
            'Lançamos a nova versão e medimos cada fluxo com métricas de satisfação. Os aprendizados viraram um processo de melhoria contínua para todas as iniciativas.',
            ['A satisfação foi de ', { strong: '3,2 para 4,6' }, ', uma alta de 44%.'],
          ],
          media: [
            {
              type: 'strip',
              label: 'Oito telas do app novo, que andam de lado com o scroll.',
              items: [
                lottie(
                  'walkthrough',
                  'Tela de abertura animada: fotos que se alternam com as frases "Inteligência para decidir", "planejar", "conquistar" e "proteger", e o botão "Acessar agora".',
                ),
                lottie(
                  'onboarding',
                  'Onboarding animado, "Do primeiro passo à conquista": "Tudo sobre seu plano, num só lugar", com a ilustração de um cartão amarelo e o botão Continuar.',
                ),
                lottie(
                  'tela-home',
                  'Tela inicial animada: os planos em cartões, os atalhos Pagamentos, Reuniões e Produtos, as ofertas e os benefícios.',
                ),
                lottie(
                  'tela-clube',
                  'Tela do clube, animada: "Acesse os programas", com os cartões do Klubi Indica, do Klubi Shop e do Vale Bonus.',
                ),
                {
                  type: 'image',
                  src: indicate,
                  alt: 'Tela do Klubi Indica: o valor disponível de R$ 150,00, o botão "Sacar valor disponível", o link de indicação e os contadores de cadastros e vendas das pessoas indicadas.',
                },
                {
                  type: 'image',
                  src: shop,
                  alt: 'Tela do Klubi Shop: o valor acumulado de R$ 135,10, as lojas parceiras Amazon, iPlace, Magalu e Mercado Livre, os benefícios de cupom ou cashback e o botão "Acessar agora".',
                },
                lottie(
                  'tela-pagamentos',
                  'Tela de pagamentos, animada: "Seu plano está em dia", o próximo pagamento e as opções Antecipar mensalidades e Pix automático.',
                ),
                {
                  type: 'image',
                  src: fixedBid,
                  alt: 'Tela "Ofertar lance fixo" de um plano de imóvel: o lance fixo de 30%, de R$ 75.000,00, a opção Turbinar lance e o lance total com o botão Continuar.',
                },
              ],
            },
          ],
        },
        {
          kind: 'section',
          title: 'O app também na vitrine',
          indexLabel: 'Vitrine',
          text: [
            'O impacto para os membros e para o time não aparecia de fora, e a nota da loja passou a jogar contra o app.',
            'Isso nos levou a olhar para a Play Store e a melhorar todas as vitrines do app, tratando-as como um novo canal de aquisição e de divulgação da marca.',
          ],
          media: [
            {
              type: 'strip',
              label: 'Sete telas do app novo, que andam de lado com o scroll.',
              items: [
                lottie(
                  'tela-kris',
                  'Tela da assistente Kris, animada: "Como posso ajudar hoje?", com sugestões de perguntas e o campo de mensagem.',
                ),
                {
                  type: 'image',
                  src: consortium,
                  alt: 'Tela "Consórcios": "O que você quer conquistar?", com as categorias Celular, Moto, Automóvel, Imóvel e Viagem, e o cartão de Celular com "Até 70% de desconto" e parcelas a partir de R$ 40 por mês.',
                },
                lottie(
                  'tela-plano',
                  'Tela de um plano, animada: o cabeçalho amarelo do plano KE003, de R$ 6.240, o aviso de crédito atualizado, a próxima mensalidade em dia, o extrato e os lances.',
                ),
                {
                  type: 'image',
                  src: insurance,
                  alt: 'Tela de um seguro de celular: o aparelho e a cobertura de R$ 8.000, e as proteções Essenciais, Roubo e furto e Quebras acidentais, cada uma com um interruptor.',
                },
                {
                  type: 'image',
                  src: cardValidated,
                  alt: 'Tela "Pagamento com cartão": o cartão ilustrado, o campo do número do cartão com os primeiros dígitos digitados e o teclado do celular aberto.',
                },
                lottie(
                  'documentos',
                  'Tela animada de envio do comprovante de residência, no envio de documentos.',
                ),
                lottie(
                  'resgate-pix',
                  'Tela animada do pagamento por Pix no resgate de crédito, da validação do código à confirmação.',
                ),
              ],
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'A avaliação foi de 2,8 para 4,3 e passou a refletir o que víamos dentro do app.',
        },
      ],
      meta: {
        title: 'App nativo Klubi · Nathan Santos',
        description:
          'Liderei o design do novo app nativo do Klubi, do discovery ao lançamento. Com a aquisição dentro do app, a conversão foi de 2,5% para 8%.',
        image: '/og/case-klubi.jpg',
        imageAlt:
          'Prévia do case do app nativo do Klubi: a home do app sobre um fundo amarelo, com "Olá, Kris", o plano do celular e os atalhos de pagamentos, reuniões e produtos, ao lado do logo de Nathan Santos.',
      },
    },
    en: {
      title: 'An app that became 1/3 of sales',
      titleLines: ['An app that became', '1/3 of sales'],
      line: 'I led the design of Klubi’s new native app, from discovery to launch.',
      feature: {
        type: 'video',
        src: '/media/klubi/capa-animada.mp4',
        poster: coverPoster,
        uploaded: '2026-12-18',
        seconds: 36,
        stillPoster: true,
        // Sem a barra de controles (decisão do Nathan): pausa no clique, ou
        // Enter e espaço com o foco no vídeo.
        controls: false,
        bare: true,
        label:
          'Animated cover of Klubi’s new app: on a black background, the "Do primeiro passo à conquista" (From the first step to the goal) screen in the center, surrounded by app cards, such as the plans, the Kris assistant, insurance, the statement with bids and the navigation bar.',
      },
      numbers: [
        { value: '+54%', label: 'Play Store rating' },
        { value: '+44%', label: 'satisfaction' },
        { value: '3.2x', label: 'acquisition conversion' },
        { value: '1/3', label: 'share of sales' },
      ],
      intro: [
        'Klubi needed an app that matched its product, and I led design from discovery to launch.',
        'I doubled as PM, running the workstreams with stakeholders and deciding next steps by weighing technical scope against business impact.',
        'The challenge was to replace a limited solution with an app that could handle a member’s day to day on its own.',
      ],
      facts: {
        company: 'Klubi',
        sector: 'Fintech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo.
        team: ['2 designers', '2 tech leads', '5 devs', '6 stakeholders'],
        period: ['Apr/2025', '— Oct/2026'],
      },
      blocks: [
        {
          kind: 'scrub',
          src: `${LOTTIE}/sequencia-scroll/data.json`,
          label:
            'Opening of Klubi’s new app, advancing with the scroll: the yellow splash screen, the walkthrough with photos and the phrases "Inteligência para decidir", "planejar", "conquistar" and "proteger" (Intelligence to decide, plan, achieve and protect), and a blank screen at the end.',
          colors: scrollColors.colors,
        },
        {
          kind: 'section',
          title: 'How it used to be',
          indexLabel: 'Before',
          text: [
            'The old app was a web version squeezed onto mobile. It was hard to scale and didn’t cover everything the product offered, so it left gaps in the member experience.',
            'When members needed help, they had to contact support, because even simple tasks depended on someone on the other end.',
          ],
          media: [
            {
              type: 'ticker',
              label: 'Seven screens of the old app, moving sideways.',
              rows: [
                [
                  {
                    type: 'image',
                    src: old1,
                    alt: 'Login screen of the old app: the Klubi logo, "Acessar área do membro" (Access the member area), the CPF and password fields, the disabled sign-in button, the "Primeiro acesso" (First access) button and the "Esqueci minha senha" (Forgot my password) link.',
                  },
                  {
                    type: 'image',
                    src: old2,
                    alt: 'Home screen of the old app: the "Seus planos" (Your plans) list, with a gaming plan marked "Pagamento em dia" (Payment up to date) and a canceled phone plan, and the "Você também pode" (You can also) list, with tracking monthly payments, accessing discounts and recommending Klubi.',
                  },
                  {
                    type: 'image',
                    src: old3,
                    alt: 'Plan screen of the old app: the credit amount and monthly payment blurred, "24 de 24 meses" (24 of 24 months), the Monthly meeting, Statement and Monthly payments shortcuts, and the history of paid installments, by boleto and Pix.',
                  },
                  {
                    type: 'image',
                    src: old4,
                    alt: 'Plan details screen of the old app: "Você já pagou" (You have paid), the amount blurred, "24 de 24 meses" (24 of 24 months), the bar from month 1 to month 24 with the credit released in month 12, and the credit amount, term and monthly payment rows.',
                  },
                  {
                    type: 'image',
                    src: old5,
                    alt: '"Antecipar mensalidades" (Prepay monthly installments) screen of the old app: a notice to pay the open installment, the text about receiving the credit from month 6, the installment quantity selector, the "Entenda como funciona" (Learn how it works) button and the disabled Continue button.',
                  },
                  {
                    type: 'image',
                    src: old6,
                    alt: '"Resumo da compra" (Purchase summary) screen of the old app, with the banner "Mensalidade reduzida em 30% até a conquista" (Monthly payment 30% lower until you get your credit), the real estate plan with the amount blurred, the registration details, Pix payment and the "Finalizar pagamento" (Complete payment) button.',
                  },
                  {
                    type: 'image',
                    src: old7,
                    alt: '"Autorização concluída" (Authorization complete) notice of the old app, over a blurred screen, with a phone illustration and a message asking the member to follow the information sent by WhatsApp or email.',
                  },
                ],
              ],
            },
          ],
        },
        {
          kind: 'section',
          title: 'The trigger',
          indexLabel: 'Trigger',
          text: [
            'The turning point came from needing a closer, more active channel with members at a lower cost, and from a technical base that no longer kept up with the company.',
            'The numbers made the priority clear:',
          ],
          list: [
            { strong: '2.8', text: 'on the Play Store' },
            { strong: 'High cost', text: 'with WhatsApp' },
            { strong: 'Support', text: 'stuck on simple tasks' },
            { strong: 'Noise', text: 'since the purchase' },
          ],
        },
        {
          kind: 'text',
          text: [
            'The native app already came up in our conversations across design, product and tech, but other demands always came first. The priority changed because of push notifications. Support ran entirely on WhatsApp, which had a cost per message and little tracking, and we needed a native app to have push. With that argument, we convinced the business team.',
            'The business team wanted to start with a conversational chat from day one of the app. I showed that a high share of users turned down "robot support" and that complaints about support channels still weighed on our ratings.',
            'So we agreed that we needed to learn from the interfaces before deciding how to approach the chat and the conversational side.',
          ],
        },
        {
          kind: 'section',
          title: 'Looking inward',
          indexLabel: 'Discovery',
          text: [
            'We started by reading the feedback members were already giving, but we also analyzed support conversations, listened to stakeholders and opened the floor for the whole team to propose paths.',
            'We used AI to bring all that feedback and those conversations into a single database that backed every decision. Agents summarized the material and I analyzed it and pulled out the insights.',
            'The first scope was the core action for a member to keep their plan active, which means opening the app, seeing the plan details and paying the monthly installment.',
            'It is an everyday task that creates value and can be compared directly with the old solution.',
          ],
          media: [
            {
              type: 'image',
              src: startFlow,
              alt: 'App entry flow, screen by screen, connected by arrows: the splash, the four welcome screens with photos, sign-in by phone and code, with the error and resend paths, confirmation by CPF and selfie, the loading screen and the home screen.',
            },
          ],
        },
        {
          kind: 'text',
          text: [
            'With the insights and the flow and screen requirements in hand, we experimented with AI tools for ideation and prototyping so we wouldn’t start from scratch on a blank screen.',
            'Those experiments guided how we defined our standards and how to adapt design guidelines to an AI workflow, and they became the base for building every screen from then on.',
          ],
        },
        {
          kind: 'media',
          media: [
            {
              type: 'image',
              src: endFlow,
              alt: 'Flow from the plan to paying the monthly installment, screen by screen, connected by arrows: the plan details, the payments screen, the choice between Pix and boleto, the copied code, the instructions, payment received, payment pending and support help.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'The gap that became the biggest win',
          indexLabel: 'Acquisition',
          layout: 'aside',
          // Texto do Nathan (18/12/2026): 4 parágrafos, com a aquisição e os valores em negrito.
          text: [
            [
              'While validating with the internal team, we found an essential flow missing from the first phases: ',
              { strong: 'acquisition' },
              '.',
            ],
            'We negotiated with stakeholders from each area and understood that the new app would only be worth using, without losing value, if everything already gathered went into it. That is why we were able to adjust the launch date with leadership.',
            [
              'We took what experimentation had already taught us on the website into the app and designed native acquisition. It was the project’s biggest delivery of value, because conversion went from ',
              { strong: '2.5% to 8%' },
              ', 3.2 times higher.',
            ],
            ['As a result, the app came to account for ', { strong: '1/3 of company sales' }, '.'],
          ],
          media: [
            {
              type: 'lottie',
              src: `${LOTTIE}/simulacao-consorcio/data.json`,
              label:
                'The full consortium simulation flow in the app: from the home screen, with Consortiums and Insurance, to choosing the plan and the monthly installments for a phone.',
              bare: true,
            },
          ],
        },
        {
          kind: 'section',
          title: 'Launch, measure, improve',
          indexLabel: 'Improvement',
          text: [
            'We launched the new version and measured each flow with satisfaction metrics. What we learned became a continuous improvement process for every initiative.',
            ['Satisfaction went from ', { strong: '3.2 to 4.6' }, ', a 44% increase.'],
          ],
          media: [
            {
              type: 'strip',
              label: 'Eight screens of the new app, moving sideways with the scroll.',
              items: [
                lottie(
                  'walkthrough',
                  'Animated opening screen: alternating photos with the phrases "Inteligência para decidir", "planejar", "conquistar" and "proteger" (Intelligence to decide, plan, achieve and protect), and the "Acessar agora" (Access now) button.',
                ),
                lottie(
                  'onboarding',
                  'Animated onboarding, "Do primeiro passo à conquista" (From the first step to the goal): "Tudo sobre seu plano, num só lugar" (Everything about your plan in one place), with the illustration of a yellow card and the Continue button.',
                ),
                lottie(
                  'tela-home',
                  'Animated home screen: the plans in cards, the Payments, Meetings and Products shortcuts, offers and benefits.',
                ),
                lottie(
                  'tela-clube',
                  'Animated club screen: "Acesse os programas" (Access the programs), with the Klubi Indica, Klubi Shop and Vale Bonus cards.',
                ),
                {
                  type: 'image',
                  src: indicate,
                  alt: 'Klubi Indica screen: the available balance of R$150.00, the "Sacar valor disponível" (Withdraw available balance) button, the referral link and the counters for sign-ups and sales from referred people.',
                },
                {
                  type: 'image',
                  src: shop,
                  alt: 'Klubi Shop screen: the accumulated balance of R$135.10, the partner stores Amazon, iPlace, Magalu and Mercado Livre, the coupon or cashback benefits and the "Acessar agora" (Access now) button.',
                },
                lottie(
                  'tela-pagamentos',
                  'Animated payments screen: "Seu plano está em dia" (Your plan is up to date), the next payment and the Prepay installments and Automatic Pix options.',
                ),
                {
                  type: 'image',
                  src: fixedBid,
                  alt: '"Ofertar lance fixo" (Place a fixed bid) screen for a real estate plan: the 30% fixed bid of R$75,000.00, the Boost bid option and the total bid with the Continue button.',
                },
              ],
            },
          ],
        },
        {
          kind: 'section',
          title: 'The app on the storefront too',
          indexLabel: 'Storefront',
          text: [
            'The impact for members and for the team wasn’t visible from the outside, and the store rating had started to work against the app.',
            'That pushed us to look at the Play Store and improve every storefront of the app, treating each one as a new channel for acquisition and brand awareness.',
          ],
          media: [
            {
              type: 'strip',
              label: 'Seven screens of the new app, moving sideways with the scroll.',
              items: [
                lottie(
                  'tela-kris',
                  'Animated screen of the Kris assistant: "Como posso ajudar hoje?" (How can I help today?), with suggested questions and the message field.',
                ),
                {
                  type: 'image',
                  src: consortium,
                  alt: '"Consórcios" (Consortiums) screen: "O que você quer conquistar?" (What do you want to achieve?), with the Phone, Motorcycle, Car, Real estate and Travel categories, and the Phone card with "Até 70% de desconto" (Up to 70% off) and installments from R$40 a month.',
                },
                lottie(
                  'tela-plano',
                  'Animated plan screen: the yellow header of plan KE003, worth R$6,240, the adjusted credit notice, the next monthly payment up to date, the statement and the bids.',
                ),
                {
                  type: 'image',
                  src: insurance,
                  alt: 'Phone insurance screen: the device and the R$8,000 coverage, and the Essential, Robbery and theft and Accidental damage protections, each with a toggle.',
                },
                {
                  type: 'image',
                  src: cardValidated,
                  alt: '"Pagamento com cartão" (Card payment) screen: the illustrated card, the card number field with the first digits typed and the phone keyboard open.',
                },
                lottie(
                  'documentos',
                  'Animated screen for uploading proof of address, in the document submission.',
                ),
                lottie(
                  'resgate-pix',
                  'Animated screen of the Pix payment in the credit redemption, from code validation to confirmation.',
                ),
              ],
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'The rating went from 2.8 to 4.3 and now reflects what we saw inside the app.',
        },
      ],
      meta: {
        title: 'Klubi Native App · Nathan Santos',
        description:
          'I led the design of Klubi’s new native app, from discovery to launch. With acquisition inside the app, conversion went from 2.5% to 8%.',
        image: '/og/case-klubi.jpg',
        imageAlt:
          'Preview of the Klubi native app case: the app’s home screen on a yellow background, with "Olá, Kris" (Hi, Kris), the phone plan and shortcuts to payments, meetings and products, next to the Nathan Santos logo.',
      },
    },
  },
};
