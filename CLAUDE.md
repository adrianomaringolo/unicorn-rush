# UnicornRush — instruções do projeto

## Versão: subir a cada commit

**Todo commit que muda o jogo tem de subir a versão.** Ela aparece no cartão
*Sobre*, dentro do jogo, e é assim que se sabe o que está instalado no
aparelho de uma criança quando algo não bate.

Não edite os números à mão — use o script, que mexe nos quatro lugares de uma
vez:

```bash
npm run bump              # 0.2.0 → 0.2.1   (correção, ajuste, conteúdo pequeno)
npm run bump -- minor     # 0.2.1 → 0.3.0   (personagem, pista, mecânica nova)
npm run bump -- major     # 0.3.0 → 1.0.0   (mudança grande de como se joga)
npm run bump -- 1.4.2     # exatamente essa
```

Os quatro lugares que ele mantém em sincronia:

| Arquivo | Para quê |
| --- | --- |
| `src/game/version.js` | o número que o cartão *Sobre* mostra |
| `package.json` | a versão do pacote |
| `sw.js` | o nome do cache offline |
| `index.html` | o número no pé da tela de carregamento |

O `sw.js` é o mais importante deles: **o nome do cache carrega a versão**,
e é a troca dele que faz o aparelho de quem já jogou descartar os arquivos
antigos. Sem subir a versão, quem já abriu o jogo continua com o código
velho, mesmo depois de um deploy novo — e um arquivo quebrado que entre no
cache fica preso até a versão mudar.

O script recusa a subir se os arquivos estiverem em versões diferentes:
é melhor falhar do que deixar um deles para trás.

## Ícones: nunca emoji do aparelho

O jogo **não mostra emoji do sistema** — só os ícones da nossa coleção, em
`assets/icones/`, desenhados por código em `scripts/icones/` (contorno
roxo, gradiente e reflexo de bala de goma). Emoji do aparelho muda de cara
em cada celular e vira quadradinho nos antigos.

No código o texto continua escrito com o emoji (`t('🎀 Enfeites')`), e o
`withIcons()` de `src/game/icons.js` troca pela imagem na hora de
desenhar. Então, **sempre que um emoji novo entrar em algo que aparece na
tela** (texto, botão, toast, o `emoji` de um personagem, pista, power-up,
enfeite…):

1. confira se ele já está na tabela `ARQUIVOS` de `src/game/icons.js`;
2. se não estiver, **desenhe o ícone** em `scripts/icones/` — pode partir do
   emoji como referência, mas no estilo da coleção, usando o kit de
   `base.mjs` —, rode `node scripts/icones/gerar.mjs folha.html` e confira
   na folha de prova (grande e em 28px);
3. acrescente a linha em `ARQUIVOS` e o arquivo novo na lista do `sw.js`.

Não use emoji que não tenha ícone, nem deixe para depois: o
`npm run check` falha quando encontra um emoji sem desenho próprio.

## Unicórnio novo: atualizar todas as referências

**Todo unicórnio novo mexe em vários lugares** — não basta a entrada em
`src/models/characters.js`. Confira cada um:

1. **`characters.js`**: cores, `story`, `title`, `power`, `aura`, `trail`,
   `price` e **`fast`** (as pistas em que ele corre melhor — e então a ficha
   da pista já o lista sozinha). Os novos são do **pacote pago**.
2. **`src/game/capitulos.js`**: o id entra em `UNICORNIOS_CAP2` (o pacote
   pago; o teste de `tests/capitulos.test.js` confere as contas).
3. **Figurinhas**: a prateada dele em `PRATEADAS` (`src/models/figurinhasNovas.js`)
   e, se couber, ele posando numa cena arco-íris de `HISTORIAS`.
4. **`docs/desenhos-personagens.md`**: a ficha dele (quem é, o que
   identifica, cores) e os prompts das duas cenas de pintar. O retrato
   de referência sai com `npm run gravar-referencia -- <id> <número>`. Depois dos PNGs
   prontos, `pintar/referencias/`, `DESENHOS` em `pintura.js` e o `sw.js`
   (ver "Desenho novo de pintar").
5. **Emoji**: ícone em `scripts/icones/` se ainda não houver (ver "Ícones").
6. **`src/game/i18n-en.js`**: nome, título, história, poder e a frase da
   figurinha.
7. **README** (tabela de unicórnios), `docs/monetizacao.md` se mudar a conta
   do pacote, e `CHARACTER_SLOTS` se for do elenco principal.
8. Poder novo que mexe no jogo (como o `hover` do Elfo): teste em `tests/`
   para a regra e a mecânica no `Game.js`.

**Extras** (`extra: true`): unicórnios de bônus, **fora da história** — não
contam para libertar os amigos nem para o fim do livro, e ficam na seção
"✨ Extras" da grade. São sempre do pacote pago.

## Pista nova: atualizar todas as referências

**Toda pista nova mexe em vários lugares** — não basta a entrada em
`src/game/tracks.js`. Confira cada um:

1. **`tracks.js`**: cores, `decorations`, `obstacles`, `ambience`, `price`
   (a pista nova é do **pacote pago**) e `TRACK_SLOTS`. Modelo novo de cenário
   entra em `DECORATIONS`/`OBSTACLES` (`src/models/scenery.js`) e ganha o nome
   em `src/modelos.js`; a pista precisa de entrada em `BARRIER_LOOKS` (e em
   `CORTINAS`, com `PINGENTE`/`FOLHAGEM` se for o caso).
2. **`src/game/capitulos.js`**: o id entra em `PISTAS_CAP2`.
3. **Música**: um tema novo em `src/game/music.js` (nome traduzido no
   `i18n-en.js`).
4. **Figurinhas**: as 4 douradas em `PAGINAS` (`src/models/stickers.js`) e as
   4 arco-íris em `HISTORIAS` (`src/models/figurinhasNovas.js`). Depois,
   `npm run gravar-fotos` (`figurinhas` e `pistas`) e a foto da pista
   (`assets/pistas/<id>.webp`) na lista do `sw.js`. Os testes falham sem elas.
5. **`characters.js`**: acrescente a pista no **`fast`** de quem combina com
   ela (e então a ficha da pista já os lista sozinha).
6. **`docs/desenhos-personagens.md`**: o prompt da cena de pintar da pista
   (em "Pistas"; renumere as cenas seguintes e a contagem do começo). Depois
   dos PNGs prontos, `DESENHOS` em `pintura.js` e o `sw.js` (ver "Desenho
   novo de pintar").
7. **Emoji**: ícone em `scripts/icones/` se ainda não houver (ver "Ícones").
8. **`src/game/i18n-en.js`**: nome, tagline, história, nome das figurinhas e
   das cenas do álbum, e do tema de música.
9. **README** (tabela de pistas, contagens de pistas, fases e figurinhas, e a
   tabela de `fast` dos unicórnios) e `docs/monetizacao.md` (a conta do
   pacote: número de pistas, preço máximo e total de chaves).
10. `npm run check`, `npm run check:telas` e `npm run bump -- minor`.

## Ordem de trabalho

Rode `npm run check` antes de considerar qualquer mudança pronta — ele monta
todos os modelos, simula as fases fora do navegador e roda os testes de
`tests/`. Mexeu em tela, rode também `npm run check:telas` (abre cada uma
num Chrome sem janela). Regra nova que mexe com o progresso ganha teste em
`tests/`. Para ver na tela,
`npm start` e abrir `http://localhost:5173`.

O resto (arquitetura, como inventar personagem e pista, atalhos de teste no
console) está no `README.md`.

## Desenho novo de pintar: sempre conferir

**Toda vez que entrar um desenho novo de pintar, ou um PNG for trocado**
(em `assets/pintar/`, vindo de `~/Downloads/desenhos` ou de onde for), monte
o gabarito e **confira a página pintada por números antes de dar por
pronto**. A receita de instalar e montar o gabarito está no README, em
"Pintar". A conferência é esta:

1. `npm run check` — o gabarito fecha (toda área uma vez, nenhuma tinta
   inventada).
2. `node scripts/conferir-pintura.mjs <id> …` — pinta cada página inteira
   com o gabarito (já com as áreas miúdas automáticas) em `_conferencia/`
   e avisa sozinho de papel sem cor, vazamento e paleta grande demais.
   Resolva todo ⚠️ (brecha no contorno se fecha no PNG; nunca deixe ponto
   branco puro). Os "(confira)" são para olhar, não necessariamente erro.
3. **Olhe cada `_conferencia/<id>.png` de verdade**, inteira e com recortes
   ampliados (olhos, crina, flores, detalhes pequenos). Procure:
   - área sem cor ou branca demais onde devia ter cor;
   - cor no lugar errado (céu verde, folha azul, a mecha que ficou da cor
     do corpo, uma pétala de outra flor);
   - fundo aparecendo entre a cauda e a perna pintado como mecha (é fundo);
   - olhos: parte de fora `branco`, pupila na cor do olho do personagem,
     brilho `branco`;
   - vizinhas que deviam ser diferentes e ficaram da mesma cor.
4. Corrija o gabarito, rode de novo os passos 1 a 3 e só então conte ao
   usuário, dizendo o que a conferência achou e o que foi corrigido.

## Correções marcadas pelo usuário: `pintar/correcoes.json`

O usuário marca a cor certa de áreas em `http://localhost:5173/corrigir`
(ver README, "Corrigir um gabarito"). Quando ele pedir para aplicar:

1. leia `pintar/correcoes.json`;
2. confira se `areas` bate com o PNG atual;
3. um `hex` que não é de nenhuma tinta vira uma tinta nova em `TINTAS`,
   com nome descritivo. Se ficar igual a olho nu a uma que já existe, use a
   que existe e diga ao usuário. Depois rode
   `node scripts/aplicar-correcoes.mjs`, que move as áreas nos `GABARITOS`
   e tira as páginas aplicadas do json;
4. siga a conferência de "Desenho novo de pintar" (passos 1 a 3);
5. conte o que foi aplicado, e o que o script pulou.

