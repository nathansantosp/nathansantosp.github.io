# nathansantos.design

Portfólio de Nathan Santos, Product Designer. Site estático feito com [Astro](https://astro.build), CSS com tokens e TypeScript.

## Requisitos

- Node.js 22.23.4 ou mais novo, em versão par (22, 24, 26). O projeto foi criado com o Node 26.
- npm, que vem com o Node.

Funciona igual no Windows e no Mac. Nada precisa ser instalado fora do projeto.

## Como rodar

```bash
npm install
npm run dev
```

O site abre em http://localhost:4321/.

Ao levar a pasta para outra máquina, deixe `node_modules/` de fora e rode `npm install` no destino.

## Comandos

| Comando                | O que faz                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run dev`          | ambiente local, com o styleguide em `/styleguide/`                                                    |
| `npm run build`        | confere os tipos e gera o site em `dist/`                                                             |
| `npm run preview`      | serve o `dist/` como ele vai para o ar, em http://localhost:4322/                                     |
| `npm run check`        | só a checagem de tipos                                                                                |
| `npm run format`       | formata o código com Prettier                                                                         |
| `npm run format:check` | só confere a formatação, sem alterar nada                                                             |
| `npm run media`        | processa as imagens a partir da pasta-raiz do portfólio (`npm run media -- --dry` só confere e lista) |

## Estrutura

```
src/
  assets/       imagens usadas no site (geradas pelo script de mídia)
  i18n/         textos de interface em PT e EN
  layouts/      layout base: head, fonte, idiomas
  pages/        rotas: PT na raiz, EN em /en/
  styleguide/   página local do styleguide (fora do build publicado)
  styles/       tokens.css e base.css
scripts/        script de mídia e o manifesto do que entra no site
public/         arquivos servidos como estão (favicon e ícones)
```

## Idiomas

PT fica em `/` e EN em `/en/`. Os textos de interface estão em `src/i18n/ui.ts`.

## Fonte

Titillium Web (licença OFL), servida pelo próprio site a partir do pacote `@fontsource/titillium-web`. O subset latin está configurado em `astro.config.mjs`, e o pré-carregamento dos pesos 400 e 700, em `src/layouts/Base.astro`.

## Mídia

Os originais ficam fora deste repositório, na pasta-raiz do portfólio (`../assets` e `../refs`). O `npm run media` lê esses originais, redimensiona, remove metadados e grava aqui só o que o site usa. O manifesto está em `scripts/media.config.mjs`, e o script confere o manifesto antes de gravar. Os arquivos gerados ficam no git, então o build não depende do script.

## Styleguide

Só existe no ambiente local: rode `npm run dev` e abra http://localhost:4321/styleguide/. Ele fica fora do build publicado.

## Notas

- O Astro coleta dados de uso anônimos. Para desligar nesta máquina: `npx astro telemetry disable`.
- Publicação: GitHub Pages, pelo workflow `.github/workflows/deploy.yml` (o oficial do Astro). Cada envio para o `main` roda `npm run build` e publica o `dist/`. Em Settings > Pages, a origem fica em "GitHub Actions".
- Segurança: `scripts/csp.mjs` escreve em cada HTML do `dist/` de onde a página pode carregar scripts, imagens e dados. Um serviço novo, de outro endereço, precisa entrar na lista desse arquivo, senão o navegador bloqueia.
- IA e buscadores: `/llms.txt` e o `index.md` de cada página saem de `src/data/markdown.ts`, com os mesmos dados do site.
- O repositório se chama `usuario.github.io`, então o site é servido na raiz, sem `base`. Para usar o domínio, entra o arquivo `public/CNAME` com `nathansantos.design` e o domínio em Settings > Pages.
- Os endereços antigos do Framer sem `/case/` redirecionam para os cases (`redirects` em `astro.config.mjs`).
