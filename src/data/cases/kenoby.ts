/**
 * Case 5 · Testes psicométricos Kenoby (etapa 5b).
 *
 * Textos: docs/"Portfólio · Conteúdo e decisões.md", seção "Case 5 · Testes
 * psicométricos Kenoby", sem mudança de palavra. Escolhas de apresentação,
 * marcadas como sugestão (fáceis de desfazer aqui):
 *   - o "Contexto e desafio" em dois parágrafos, com "O desafio era…" no segundo;
 *   - a última frase do "Um retorno no fim do teste" ("Quem se candidata também
 *     é usuário do produto.") sai do parágrafo e fecha o case como texto
 *     destacado, como no Suitcase. Para desfazer, devolva a frase ao fim do
 *     parágrafo e apague o bloco 'highlight'.
 *
 * Ficha: Quando em duas linhas (D200, nov/2020 — mai/2021); o time, uma área
 * por linha (D164). O doc ainda marca "[meses a confirmar]" no período; o
 * PLANO (D200) já fechou os meses, então a ficha usa o PLANO. Os números de
 * escala da plataforma (2 milhões+, 450+) não são do projeto: a legenda diz
 * "na plataforma", como no doc.
 *
 * Imagens (src/assets/cases/kenoby/): as do doc, na ordem do doc (que não é a
 * da numeração). Ficam fora, por não serem citadas: 09-kenoby-impactos_devolutiva
 * e as 17 a 20 (telas soltas do teste). A 07 usa a versão recortada
 * (07-kenoby-hipoteses-cropped), pelo texto do doc ("07-kenoby-hipoteses").
 * D176: sem pares 2 + 2. Os pares possíveis (14 com 15, duas tiras largas de
 * telas do teste) ficariam ilegíveis em meia largura; todas inteiras, nas 4
 * colunas. Nada é cortado. No tablet e no celular, uma por linha (D170).
 *
 * Índice (D186, D187, D201): nome curto em cada seção (indexLabel), diferente
 * do título; Impacto, Contexto e desafio e Ficha técnica são o item "00
 * Introdução". Os nomes em inglês, para o content.en da etapa 6 (D194):
 * Legacy · Scenario · Listening · Benchmark · Validation · Feedback.
 */
import type { CaseEntry } from './types';
import intro from '../../assets/cases/kenoby/01-kenoby-intro.webp';
import motivation from '../../assets/cases/kenoby/02-kenoby-motivation.webp';
import learnings from '../../assets/cases/kenoby/03-kenoby-aprendizados_oportunidades.webp';
import feedbacks from '../../assets/cases/kenoby/04-kenoby-feedbacks_xpcdd.webp';
import posts from '../../assets/cases/kenoby/05-kenoby-posts_linkedin.webp';
import research from '../../assets/cases/kenoby/06-kenoby-highlights_pesquisa.webp';
import hypotheses from '../../assets/cases/kenoby/07-kenoby-hipoteses-cropped.webp';
import firstFlow from '../../assets/cases/kenoby/08-kenoby-firstFlow.webp';
import benchmark from '../../assets/cases/kenoby/10-kenoby-benchmark.webp';
import validate1 from '../../assets/cases/kenoby/11-kenoby-validate-01.webp';
import validate2 from '../../assets/cases/kenoby/12-kenoby-validate-02.webp';
import prototype from '../../assets/cases/kenoby/13-kenoby-prototype.webp';
import journey from '../../assets/cases/kenoby/14-kenoby-prototype-journey.webp';
import protoFeedbacks from '../../assets/cases/kenoby/15-kenoby-prototype-feedbacks.webp';
import devolutiva from '../../assets/cases/kenoby/16-kenoby-prototype-devolutiva.webp';
import end from '../../assets/cases/kenoby/21-10-end.webp';

export const kenoby: CaseEntry = {
  slug: 'kenoby-psychometric-tests',
  content: {
    pt: {
      title: 'Ciência a favor de quem se candidata',
      titleLines: ['Ciência a favor', 'de quem se candidata'],
      line: 'Evoluímos os testes psicométricos da Kenoby, criados do zero com especialistas.',
      feature: {
        type: 'image',
        src: intro,
        alt: 'O produto de testes da Kenoby em telas soltas: a tela "Vamos começar?" com o botão Começar, o aviso para selecionar todas as opções, o resultado do estilo de decisão racional com um gráfico de radar, as escalas de ineficaz a muito eficaz, "Reserve 25 minutinhos" e "Você respondeu ao teste situacional".',
      },
      numbers: [
        { value: '2 milhões+', label: 'candidaturas por mês na plataforma' },
        { value: '450+', label: 'empresas atendidas' },
        { value: 'Novos testes', label: 'criados do zero por especialistas' },
        { value: 'Devolutiva', label: 'logo após o teste' },
      ],
      intro: [
        'A Kenoby, plataforma de recrutamento, criou com especialistas um produto de testes psicométricos.',
        'Na squad responsável, onde atuei como designer, evoluímos o MVP a partir de feedbacks e métricas de uso e criamos o novo teste situacional, com apoio do chapter de design.',
        'O desafio era tornar o teste claro e útil para quem se candidata.',
      ],
      facts: {
        company: 'Kenoby',
        sector: 'HR tech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo (D200).
        team: ['2 designers', '2 especialistas', '3 stakeholders', '3 devs'],
        period: ['nov/2020', '— mai/2021'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'Um produto novo sobre uma base antiga',
          indexLabel: 'Legado',
          text: [
            'A Kenoby já tinha uma ferramenta de testes, com anos de regras e interações de recrutadores e candidatos, mas sobre uma plataforma legada e difícil de evoluir.',
            'O novo produto precisava aproveitar esse histórico sem herdar as limitações.',
            'A plataforma como um todo recebia mais de 2 milhões de candidaturas por mês e atendia mais de 450 empresas.',
          ],
          media: [
            {
              type: 'image',
              src: motivation,
              alt: 'Linha do tempo da motivação do produto, em três etapas: "Automatizar, escalar e facilitar processos de R&S" e "Facilitar e melhorar fluxos e experiência das candidaturas", em azul, e "Conectar melhores candidatos com as melhores empresas", em cinza e tracejado, como a próxima.',
            },
            {
              type: 'image',
              src: learnings,
              alt: 'A ferramenta de testes antiga: a descrição de uma vaga de Visual Designer, a tela de configuração de um teste de inglês avançado com a lista de perguntas, uma pergunta de múltipla escolha vista pela pessoa candidata, a tela de respostas para o recrutador e a página de talentos da Kenoby.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Candidatar-se cansava',
          indexLabel: 'Cenário',
          text: [
            'Na mesma época, as redes se enchiam de relatos de candidaturas longas, frias e sem retorno.',
            'Duas pesquisas do chapter, com cerca de 12 mil e 4 mil pessoas candidatas, confirmaram esse cenário. Para mais de 70% de quem respondeu à segunda, o que mais incomodava era não receber retorno, e a empresa decidiu olhar de verdade para a pessoa candidata.',
          ],
          media: [
            {
              type: 'image',
              src: posts,
              alt: 'Postagens e comentários do LinkedIn sobre os testes online em processos seletivos: relatos de pessoas candidatas, uma lista de pontos a melhorar e o retorno de uma empresa à plataforma.',
            },
            {
              type: 'image',
              src: research,
              alt: 'Seis destaques da pesquisa da Kenoby com pessoas candidatas, em gráficos sobre fundo escuro: a forma mais justa de ser avaliado, testes e inteligência artificial, a percepção de justiça, a maior dificuldade na busca por emprego, a insatisfação com os formulários e o que mais incomoda no processo seletivo.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Ouvir o que já existia',
          indexLabel: 'Escuta',
          text: [
            'Já havia uma rotina de coleta de feedbacks sobre a ferramenta, então nosso esforço foi organizar tudo em painéis com indicadores por categoria, para guiar e embasar as decisões.',
          ],
          media: [
            {
              type: 'image',
              src: feedbacks,
              alt: 'Painéis de indicadores: os KPIs das páginas de carreiras, com acessos por semana, e o CSAT por categoria, em gráfico de barras e de pizza, além de tabelas e gráficos das respostas da pesquisa com candidatos.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Hipóteses a partir do MVP',
          indexLabel: 'Benchmark',
          text: [
            'O MVP saiu com o mínimo, que eram dois tipos de teste e interações simples de seleção e ordenação.',
            'A partir dele, montamos um board de hipóteses e estudamos como o mercado resolvia cenários parecidos.',
          ],
          media: [
            {
              type: 'image',
              src: firstFlow,
              alt: 'Fluxo do primeiro desenho no Miro, em três colunas, criação e configuração, inscrição e teste, com os passos de cadastrar o teste, adicionar fase, nota mínima, peso, feedback, onboarding e o teste.',
            },
            {
              type: 'image',
              src: hypotheses,
              alt: 'Board "Hipóteses de Produto", no Notion, em uma tabela de 21 hipóteses por squad, projeto, OKR e contexto, com o texto das hipóteses desfocado.',
            },
            {
              type: 'image',
              src: benchmark,
              alt: 'Benchmark de testes situacionais de outras plataformas: cenários com opções de "mais" e "menos" provável, perguntas de escolha única, a contagem do tempo e telas de resultado e de convite para praticar.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Testar com quem estava perto',
          indexLabel: 'Validação',
          text: [
            'Como o projeto era sigiloso, testamos os protótipos com 13 pessoas próximas. Todas concluíram a etapa de instruções, e as 11 que avaliaram o fluxo de resposta deram nota média de 4,2 em 5.',
            'Os testes mostraram que precisávamos ajustar componentes, o visual e termos técnicos que confundiam.',
          ],
          media: [
            {
              type: 'image',
              src: validate1,
              alt: 'Fluxo do protótipo do teste situacional: as telas de boas-vindas, de tempo e de como funciona, a análise da situação com as escalas de eficácia, o aviso de opções, a tela final e o resultado do perfil, ligados por setas.',
            },
            {
              type: 'image',
              src: validate2,
              alt: 'Relatório do teste de usabilidade no Maze: a introdução com 13 respostas, os caminhos da missão, a taxa de sucesso, o tempo médio por tela e as notas de facilidade e de comportamento do fluxo.',
            },
            {
              type: 'image',
              src: prototype,
              alt: 'Telas do protótipo do teste situacional: "Vamos começar?", o aviso para selecionar todas as opções, "Reserve 25 minutinhos", a escala de ineficaz a muito eficaz em cada estado, as mensagens de teste finalizado e a análise da situação.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Um retorno no fim do teste',
          indexLabel: 'Devolutiva',
          text: [
            'O teste situacional chegou mais claro, porque ele explica o objetivo antes, apoia a pessoa durante e entrega uma devolutiva logo depois, para ela não ficar sem resposta.',
          ],
          media: [
            {
              type: 'image',
              src: journey,
              alt: 'As quatro telas do teste, do começo ao fim: "Vamos começar?", "Reserve 25 minutinhos", "OH MY TECH! Como vai funcionar?", com o botão para começar a responder, e "Teste finalizado com sucesso".',
            },
            {
              type: 'image',
              src: protoFeedbacks,
              alt: 'Duas telas "Analise a situação", com a barra de progresso (1 de 48 questões), o aviso para selecionar todas as opções e a mensagem de que cada opção deve ser escolhida uma vez, e a mesma tela com três das quatro ações já avaliadas.',
            },
            {
              type: 'image',
              src: devolutiva,
              alt: 'A devolutiva do teste: a tela de boas-vindas ao perfil comportamental, as dimensões da personalidade com um gráfico de radar, o texto "Se prepare para o futuro" sobre o estilo de decisão racional e o fechamento "E aí, como foi essa jornada?".',
            },
            {
              type: 'image',
              src: end,
              alt: 'Tela final do teste: "Teste finalizado com sucesso. Você respondeu ao teste situacional. Agora já pode fechar essa aba e esperar enquanto torcemos pelo melhor.", com duas pessoas e um sinal de confirmação.',
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'Quem se candidata também é usuário do produto.',
        },
      ],
      meta: {
        title: 'Testes psicométricos Kenoby · Nathan Santos',
        description:
          'Evoluímos os testes psicométricos da Kenoby, criados do zero com especialistas. O novo teste é mais claro e entrega uma devolutiva logo depois.',
        image: '/og/case-kenoby.jpg',
        imageAlt:
          'Prévia do case dos testes psicométricos da Kenoby: telas do teste situacional, com "Vamos começar?", "Reserve 25 minutinhos" e a escala de eficácia, ao lado do logo de Nathan Santos.',
      },
    },
    en: {
      title: 'Science on the side of applicants',
      titleLines: ['Science on the side', 'of applicants'],
      line: 'We evolved Kenoby’s psychometric tests, built from scratch with specialists.',
      feature: {
        type: 'image',
        src: intro,
        alt: 'Kenoby’s test product in separate screens: the "Vamos começar?" (Shall we start?) screen with the start button, the reminder to select every option, the rational decision style result with a radar chart, the scales from ineffective to very effective, "Reserve 25 minutinhos" (Set aside 25 minutes) and "Você respondeu ao teste situacional" (You completed the situational test).',
      },
      numbers: [
        { value: '2M+', label: 'applications per month on the platform' },
        { value: '450+', label: 'companies served' },
        { value: 'New tests', label: 'built from scratch by specialists' },
        { value: 'Feedback', label: 'right after the test' },
      ],
      intro: [
        'Kenoby, a recruiting platform, built a psychometric test product with specialists.',
        'In the squad responsible, where I worked as a designer, we evolved the MVP from feedback and usage metrics and created the new situational test, with support from the design chapter.',
        'The challenge was to make the test clear and useful for applicants.',
      ],
      facts: {
        company: 'Kenoby',
        sector: 'HR tech',
        // D164: cada área do time numa linha; o fim do período na linha de baixo (D200).
        team: ['2 designers', '2 specialists', '3 stakeholders', '3 devs'],
        period: ['Nov/2020', '— May/2021'],
      },
      blocks: [
        {
          kind: 'section',
          title: 'A new product on an old foundation',
          indexLabel: 'Legacy',
          text: [
            'Kenoby already had a testing tool, with years of rules and interactions from recruiters and applicants, but it sat on a legacy platform that was hard to evolve.',
            'The new product had to build on that history without inheriting its limits.',
            'The platform as a whole received more than 2 million applications a month and served more than 450 companies.',
          ],
          media: [
            {
              type: 'image',
              src: motivation,
              alt: 'Timeline of the product’s motivation in three stages: "Automate, scale and simplify recruiting processes" and "Simplify and improve application flows and experience", in blue, and "Connect the best candidates with the best companies", in dashed gray, as the next one.',
            },
            {
              type: 'image',
              src: learnings,
              alt: 'The old test tool: the description of a Visual Designer job, the setup screen of an advanced English test with the list of questions, a multiple-choice question as seen by the applicant, the answers screen for the recruiter and Kenoby’s talent page.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Applying was exhausting',
          indexLabel: 'Scenario',
          text: [
            'Around the same time, social media filled up with stories of long, cold applications with no reply.',
            'Two surveys by the chapter, with around 12,000 and 4,000 applicants, confirmed it. For more than 70% of respondents in the second one, what bothered them most was not hearing back, and the company decided to truly look at the applicant.',
          ],
          media: [
            {
              type: 'image',
              src: posts,
              alt: 'LinkedIn posts and comments about online tests in hiring processes: stories from applicants, a list of points to improve and a company’s reply to the platform.',
            },
            {
              type: 'image',
              src: research,
              alt: 'Six highlights from Kenoby’s survey of applicants, in charts on a dark background: the fairest way to be assessed, tests and artificial intelligence, the perception of fairness, the hardest part of the job search, dissatisfaction with forms and what bothers people most in hiring processes.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Listening to what was already there',
          indexLabel: 'Listening',
          text: [
            'There was already a routine for collecting feedback on the tool, so our work was to organize it all into dashboards with indicators by category, to guide and back our decisions.',
          ],
          media: [
            {
              type: 'image',
              src: feedbacks,
              alt: 'Indicator dashboards: the career page KPIs, with visits per week, and CSAT by category, in bar and pie charts, plus tables and charts of the applicant survey answers.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Hypotheses from the MVP',
          indexLabel: 'Benchmark',
          text: [
            'The MVP shipped with the bare minimum, which was two test types and simple select and sort interactions.',
            'From there, we built a hypothesis board and studied how the market solved similar scenarios.',
          ],
          media: [
            {
              type: 'image',
              src: firstFlow,
              alt: 'The first design flow in Miro, in three columns, creation and setup, application and test, with the steps for registering the test, adding a stage, minimum score, weight, feedback, onboarding and the test.',
            },
            {
              type: 'image',
              src: hypotheses,
              alt: '"Hipóteses de Produto" (Product hypotheses) board in Notion, a table of 21 hypotheses by squad, project, OKR and context, with the hypothesis text blurred.',
            },
            {
              type: 'image',
              src: benchmark,
              alt: 'Benchmark of situational tests from other platforms: scenarios with "most" and "least" likely options, single-choice questions, the timer and result and practice-invitation screens.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Testing with people close by',
          indexLabel: 'Validation',
          text: [
            'Since the project was confidential, we tested the prototypes with 13 people close to us. All of them completed the instructions step, and the 11 who rated the answer flow gave it an average of 4.2 out of 5.',
            'The tests showed that we needed to adjust components, visuals and technical terms that were confusing.',
          ],
          media: [
            {
              type: 'image',
              src: validate1,
              alt: 'Prototype flow of the situational test: the welcome, timing and how-it-works screens, the situation analysis with the effectiveness scales, the options reminder, the final screen and the profile result, connected by arrows.',
            },
            {
              type: 'image',
              src: validate2,
              alt: 'Usability test report in Maze: the introduction with 13 responses, the mission paths, the success rate, the average time per screen and the ease and flow behavior scores.',
            },
            {
              type: 'image',
              src: prototype,
              alt: 'Prototype screens of the situational test: "Vamos começar?" (Shall we start?), the reminder to select every option, "Reserve 25 minutinhos" (Set aside 25 minutes), the scale from ineffective to very effective in each state, the test-completed messages and the situation analysis.',
            },
          ],
        },
        {
          kind: 'section',
          title: 'Feedback at the end of the test',
          indexLabel: 'Feedback',
          text: [
            'The situational test arrived clearer, because it explains the goal up front, supports people along the way and gives feedback right after, so they aren’t left without an answer.',
          ],
          media: [
            {
              type: 'image',
              src: journey,
              alt: 'The four screens of the test, from start to finish: "Vamos começar?" (Shall we start?), "Reserve 25 minutinhos" (Set aside 25 minutes), "OH MY TECH! Como vai funcionar?" (How will it work?), with the button to start answering, and "Teste finalizado com sucesso" (Test completed successfully).',
            },
            {
              type: 'image',
              src: protoFeedbacks,
              alt: 'Two "Analise a situação" (Analyze the situation) screens, with the progress bar (question 1 of 48), the reminder to select every option and the message that each option must be chosen once, and the same screen with three of the four actions already rated.',
            },
            {
              type: 'image',
              src: devolutiva,
              alt: 'The test feedback: the welcome screen of the behavioral profile, the personality dimensions with a radar chart, the "Se prepare para o futuro" (Get ready for the future) text on the rational decision style and the closing "E aí, como foi essa jornada?" (So, how was this journey?).',
            },
            {
              type: 'image',
              src: end,
              alt: 'Final test screen: "Teste finalizado com sucesso" (Test completed successfully), telling the applicant they can close the tab and wait while the team roots for the best outcome, with two people and a check mark.',
            },
          ],
        },
        {
          kind: 'highlight',
          text: 'Applicants are product users too.',
        },
      ],
      meta: {
        title: 'Kenoby Psychometric Tests · Nathan Santos',
        description:
          'We evolved Kenoby’s psychometric tests, built from scratch with specialists. The new test is clearer and gives applicants feedback right after.',
        image: '/og/case-kenoby.jpg',
        imageAlt:
          'Preview of the Kenoby psychometric tests case: screens of the situational test, with "Vamos começar?" (Shall we start?), "Reserve 25 minutinhos" (Set aside 25 minutes) and the effectiveness scale, next to the Nathan Santos logo.',
      },
    },
  },
};
