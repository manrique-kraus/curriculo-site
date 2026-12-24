# Currículo Manrique

Currículo profissional em forma de jogo de plataforma: uma caminhada noturna por Guarapuava em que cada porta guarda uma parte da trajetória. Quem tem pressa abre o **Currículo rápido** (também pelo link direto `…/#curriculo`), que pode ser salvo em PDF.

HTML, CSS e JavaScript puros, sem dependências no site e **sem etapa de build**: o que está no repositório é o que o GitHub Pages publica.

## Rodar

```
npm start
```

Abre em http://localhost:5501 (precisa do Node 20 ou mais novo). Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos em `file://`.

## Atualizar o currículo

Edite **apenas** [`js/dados/curriculo.js`](js/dados/curriculo.js). Jogo, painéis, currículo rápido e PDF leem dali. Cada texto tem versão `pt` e `en`.

| Quero mudar | Onde |
|---|---|
| Idade, objetivo, texto "Sobre" | `pessoa` |
| Contatos (tirar um = apagar a linha) | `contatos` |
| Curso novo ou formação | `cursos`, `formacao` |
| Experiência | `experiencias` (o `id` liga ao painel do jogo; sem painel, aparece só no currículo rápido) |
| Textos de botões e avisos | [`js/dados/textos.js`](js/dados/textos.js) |

Depois rode `npm test`.

## Estrutura

```
index.html            página única
css/console.css       TV de tubo (computador), portátil roxo (toque), tela inicial, HUD
css/paineis.css       janelas dos lugares
css/curriculo.css     currículo rápido e impressão
js/principal.js       liga interface e jogo
js/dados/             conteúdo (currículo e textos)
js/nucleo/            estado salvo, idioma, som, entrada, ajuda de DOM
js/jogo/              mundo (mapa), jogador (física), cenário, sprites, laço
js/ui/                janelas, painéis, fragmentadora, chiado da TV, botão Sair, currículo rápido
assets/               fontes e imagens otimizadas
tests/                testes de unidade e de navegador
ferramentas/          servidor local
```

- **Novo lugar no jogo**: some uma entrada em `lugares` ([`js/jogo/mundo.js`](js/jogo/mundo.js)), o nome em `textos.js`, a fachada em `cenario.js` e o conteúdo em `PAINEIS` ([`js/ui/paineis.js`](js/ui/paineis.js)).
- **Plataformas e baterias**: também em `mundo.js`. O teste de unidade avisa se alguma ficar inalcançável.
- **Arquivo `.js` novo**: inclua o `modulepreload` dele no `index.html` (o teste cobra).

## Controles

| | Teclado | Toque | Mouse |
|---|---|---|---|
| Andar (segurar corre) | setas ou A/D | ◀ ▶ | clicar na rua |
| Escolher na tela inicial | setas; Enter ou espaço confirma | direcional; A ou B confirma | clicar no botão |
| Pular | ↑ (fora das portas) ou W | A ou ▲ (fora das portas) | |
| Descer da plataforma | ↓ ou S | ▼ | |
| Entrar | espaço, Enter ou ↑ na frente da porta | B, ▲, tocar no lugar ou o botão amarelo | clicar no lugar |
| Carinho no caramelo | espaço ou Enter, longe das portas | B ou tocar nele | clicar nele |

O botão Iniciar mostra o carregamento e abre a rua. Recarregar a página (F5) sempre volta para a tela inicial.

## Testes

```
npm test
```

```
npm install
```

```
npx playwright install chromium
```

```
npm run test:navegador
```

## Versão original

O site de 2025 está na tag `original-2025`:

```
git worktree add ../curriculo-original original-2025
```

## Créditos

Fontes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) (OFL) e [Ubuntu](https://design.ubuntu.com/font) (UFL), com licenças em `assets/fonts/`.
