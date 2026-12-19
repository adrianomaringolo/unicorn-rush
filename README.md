# 🦄 UnicornRush

**Jogar: <https://unicorn-rush-ten.vercel.app>**

Jogo infantil de corrida feito com [three.js](https://threejs.org/): vinte e
dois unicórnios correm por dezoito pistas mágicas juntando corações e chaves,
desviando de obstáculos e pegando power-ups. Fala português e inglês, e lê as
fichas em voz alta para quem ainda não lê. Roda no navegador, sem build e sem
nada vindo de fora — dá até para instalar no celular e jogar offline.

## As pistas

| | |
| :---: | :---: |
| ![Pista Campo](docs/prints/1-campo.png) | ![Pista Doces](docs/prints/2-doces.png) |
| **🌈 Campo** — flores, cogumelos, borboletas e abelhas | **🍭 Doces** — pirulitos, granulado, chocolate e formigas |
| ![Pista Céu](docs/prints/3-ceu.png) | ![Pista Frutas](docs/prints/4-frutas.png) |
| **☁️ Céu** — mar de nuvens, balões e passarinhos | **🍓 Frutas** — pomar cheio (aqui com o Brasa e seu rastro de fogo) |
| ![Pista Oceano](docs/prints/5-oceano.png) | ![Pista Noite](docs/prints/6-noite.png) |
| **🐠 Oceano** — corais, peixinhos e bolha de ar na cabeça | **🌙 Noite** — lua cheia, vagalumes e o unicórnio brilhando |

## Personagens

O elenco planejado é de **21 unicórnios**; **dezenove estão prontos** e os
outros dois aparecem na grade como espaço vazio, com um `?` e "em breve" — a criança
vê que tem mais coisa vindo. A grade tem três colunas e rola por dentro do
cartão; as pontas desbotam quando há mais para ver.

Os retratos são de perfil, renderizados a partir dos próprios modelos, não
imagens prontas. A grade não tem legenda nenhuma: quem quiser saber quem é
cada um abre a ficha. Tocar num retrato abre a **ficha** dele — retrato grande,
quem é, a historinha inteira e um botão só. É a mesma tela para todos; o que
muda é o botão: **✅ Escolher esse** para quem já é seu, **🔑 Trocar N
chaves** para quem está à venda e você tem chaves, e **🗺️ Buscar chaves**
quando faltam (esse leva direto para as fases). A ficha da pista mostra a
música dela no lugar do preço.

### O que voa em volta de cada um

Correndo, cada unicórnio solta o **seu** punhado de coisinhas: o Relâmpago
larga raios, o Musgo perde folhinhas, o Floco deixa cair gelo, a Violeta vai
fumaçando. Não é o rastro (esse é o arco-íris no chão) nem as auras de
power-up (essas vêm e vão): é o jeito dele, sempre ligado, e é o que faz dar
para reconhecer quem está correndo mesmo de longe ou de costas.

São sete formas, todas desenhadas por código como o resto — faísca, raio,
folha, floco, bolha, anel e morcego —, recombinadas com as cores de cada um:

| | | | |
| --- | --- | --- | --- |
| ⚡ Relâmpago · 🍋 Limão | raios | 🍃 Musgo · 🍒 Cereja · 🥥 Coco | folhas |
| 🧊 Floco | flocos de gelo | 🫧 Chiclete · 🌊 Onda · 🤍 Lulu · 🍿 Pipoca · 🐚 Pérola | bolhas |
| 🔮 Violeta · 🎩 Vovô | anéis que abrem | 🦇 Sombra | morceguinhos |
| os outros sete | faíscas | | |

Cada personagem descreve o seu numa linha em `characters.js`
(`aura: { kind, color, count }`), e quem anima é `characterAura.js`: as peças
nascem junto ao corpo, saem andando para trás — mais depressa quanto mais
rápida a corrida — e somem. Cada forma some do seu jeito: o raio **pisca**
(que é o que raio faz), o anel **abre** enquanto desaparece e o morcego bate
asa. A fumaça começou como esferinhas translúcidas e foi trocada pelos anéis:
de perto, esfera cheia lia como bolha de gás, não como fumaça.

### O jeito de correr de cada um

**Todo unicórnio, menos a Uni, tem uma característica que muda como se
joga.** A Uni fica sem nenhuma de propósito: ela é a que vem de graça, e é
com ela que a criança aprende o jogo cru, sem nada por cima.

O campo mora no próprio personagem, em `src/models/characters.js`, e é lido
onde faz sentido — `updatePlayer`, `collect`, `hit`, `takePower`, o laço.
Quando personagem e pista têm o mesmo campo, eles se **multiplicam**: o chão
escorregadio da Geada atrapalha todo mundo, e por cima disso a Cereja é
ligeira e o Vovô é lento.

Cada número abaixo foi **medido em jogo**, não estimado:

| Unicórnio | Campo | O que muda |
| --- | --- | --- |
| ☀️ Sol | `powerTime: 1.5` | power-ups duram **12 s em vez de 8** |
| 🌙 Lua | `laneMagnet: 7` | **puxa um item de cada faixa** para perto, nas três ao mesmo tempo, sem power-up |
| 🌙 Lua | `nightGlow: 0.62` | na pista **Noite** ela brilha mais que todo mundo (0,34 é o padrão de lá) |
| 🔥 Brasa | `speedRamp: 1.6` | a velocidade sobe a **0,56/s contra 0,35** |
| 🤍 Lulu | `extraLives: 1` | corre com **4 vidas** em vez de 3 |
| ⭐ Estrela | `starValue: 2` | a estrela vale **10 corações em vez de 5** |
| 🫧 Chiclete | `startShield: 20` | começa cada corrida com **20 s de bolha** |
| 🍃 Musgo | `speedRamp: 0.55` | a velocidade sobe a **0,19/s** — o mais fácil de guiar |
| 🌊 Onda | `topSpeed: 1.14` | o teto vai a **29,6 em vez de 26** |
| 🧊 Floco | `steady: true` | **ignora o chão escorregadio**: 17 quadros na Geada contra 40 |
| 🥥 Coco | `firstHitFree` | a **primeira batida da corrida não custa vida** (ainda dói) |
| ☄️ Cometa | `extraJump: 1` | **três pulos** no ar em vez de dois |
| 🍒 Cereja | `laneGrip: 1.5` | troca de faixa em **11 quadros** contra 17 |
| 🎩 Vovô | `laneGrip: 0.6` | troca em **30 quadros** — e leva o rastro mais largo (1,5) |
| 🍋 Limão | `jumpBoost: 1.12` | o pulo sobe **2,52 contra 2,0**. A altura vai com o quadrado da velocidade, por isso 1,12 rende ×1,25 |
| 🔮 Violeta | `airGlide: 0.78` | fica **64 quadros no ar** contra 49 |
| 💎 Cristal | `translucent: 0.72` | o **corpo** fica de vidro (crina, rabo, asas e marca ficam opacos, senão ela desaparecia) |
| 🦇 Sombra | `glow` | acende e ganha halo **em qualquer pista** |
| ⚡ Relâmpago | `windproof: true` | **ignora o vento lateral** da Tempestade: sem ele o vento empurra até a borda da pista (±3,1) em cerca de 2 s |
| 🍿 Pipoca | `heartValue: 2` | **cada coração vale 2** — o par que faltava para a Estrela, que dobra as ⭐ e deixava os 💗 em 1 |
| 💫 Eco | `reach: 3.4` | **pega os itens das faixas ao lado** — os ecos dele correm lá, e dá para vê-los. Vale só para o que se pega: obstáculo continua com o alcance normal, senão ele apanharia da pista vizinha |
| 🐚 Pérola | `keyLuck: 1.8` | **as chaves nascem mais**: a chance sobe 80% e a espera mínima entre uma e outra encurta na mesma medida. Medido nas Fases, 3 min de corrida: 15 chaves com qualquer um, **26 com ela** (1,73×) |

O campo `power` de cada personagem é a frase que a **ficha mostra**, em
linguagem de criança ("a primeira batida não machuca ele"), com o destaque
mais forte do cartão — é ela que responde "por que escolher este?".

Sem esses campos o unicórnio corre do jeito normal, então inventar o próximo
continua sendo só uma entrada na tabela.

### A pista de cada um

Cada unicórnio tem **uma ou duas pistas em que ele corre mais rápido** — é o
que diferencia um do outro além da cor, e a ficha dele diz quais são. Correndo
numa delas, um botão **⚡ RÁPIDO** aparece no HUD **logo abaixo da dupla
pause + som**: apertar faz o mundo passar 35% mais rápido, apertar de novo
volta ao normal.

Ele é o maior controle do canto de propósito — é o único botão que muda a
corrida enquanto ela acontece, e o único que a criança precisa achar sem
tirar o olho da pista. Antes desenhava do tamanho de um botão só e se perdia
entre o pause e o som, três ícones iguais em fila. Agora é uma pílula larga
com a palavra escrita, e tem largura própria: numa tela estreita os painéis
do HUD espremem o grupo de controles para uns 57 px, e acompanhar isso o
deixaria menor do que era. Ancorado à direita, ele cresce para a esquerda,
para dentro do céu vazio embaixo dos painéis. Enquanto está disponível e
desligado, um anel dourado abre e some, chamando o dedo; ligado, ele fica
dourado cheio, com a palavra em branco e o pulso mais rápido — dá para ver
pelo canto do olho, correndo. O velocímetro logo abaixo tem a mesma largura,
para o canto ser um grupo só. Vale nos **três modos** — nas Fases
correr mais rápido junta as chaves antes, ao preço de mais obstáculo por
segundo; no Livre, onde não há obstáculo, é só diversão.

Nas Fases o ⚡ **atravessa a troca de fase**: quem escolheu correr rápido não
precisa apertar de novo a cada fase. Ele só cai fora sozinho se a fase
seguinte for numa pista em que aquele unicórnio não é rápido.

Na **grade de pistas** um ⚡ marca, no canto de cada miniatura, as pistas em
que o unicórnio escolhido é rápido — inclusive nas que ainda estão à venda,
porque isso ajuda a decidir qual comprar. A linha logo abaixo do título diz
de quem é o raio.

Dá para ver no unicórnio, não só no HUD: com o ⚡ ligado as **asas crescem
50% e acendem** e o **rastro engorda 90% e ganha estrelinhas** correndo por
cima dele, que giram, piscam e vão sumindo para trás. Tudo volta sozinho ao
desligar. A transição é suave nos dois
sentidos, senão ele mudaria de tamanho num salto no meio da corrida. O brilho
soma ao da pista — na Noite, onde todo mundo já é aceso, as asas ficam ainda
mais.

É opcional de propósito. Mais veloz é mais divertido e rende mais distância,
mas também é mais obstáculo por segundo — quem decide é a criança, no meio da
corrida. Fora das pistas dele o botão nem aparece.

| Unicórnio | Voa em | Por quê |
| --- | --- | --- |
| 🌈 Uni | Campo | o arco-íris do Campo é dela |
| ☀️ Sol | Céu, Frutas, Outono | o sol mora no céu, amadurece as frutas, e o rastro dele é do mesmo laranja e dourado do tapete de folhas |
| 🌙 Lua | Noite, Geada | a noite é a hora dela, e a geada tem o mesmo silêncio |
| 🔥 Brasa | Vulcão, Noite | o vulcão é a casa dele, e as brasas iluminam a noite |
| 🤍 Lulu | Céu | branquinha como as nuvens |
| ⭐ Estrela | Espaço, Noite | ela caiu de lá: no espaço está em casa |
| 🫧 Chiclete | Doces | os doces são a casa dela |
| 🍃 Musgo | Campo, Selva | o campo e a mata fechada são o quintal dele |
| 🌊 Onda | Oceano, Praia | nasceu na espuma: o mar inteiro é dela |
| 🧊 Floco | Geada, Polo Norte, Noite | a geada é dele, e a noite gela do mesmo jeito |
| 🥥 Coco | Praia, Frutas, Outono | a praia é dele, no pomar também se dá bem, e é o único marrom do elenco — a cor do tapete de folhas e troncos |
| ☄️ Cometa | Espaço | ele é de lá |
| 🍒 Cereja | **Parque**, Doces | o parque é dela: é onde mais se desvia |
| 🍋 Limão | **Tempestade**, Frutas, Selva | elétrico como a tempestade, é fruta, e não para quieto na mata |
| 🔮 Violeta | **Bruma**, Noite | ela é meio feita de névoa |
| 💎 Cristal | **Caverna**, Geada | os cristais da caverna são parentes dela |
| 🎩 Vovô | **Vilarejo**, Campo | o vilarejo é a rua onde ele cresceu |
| 🦇 Sombra | **Caverna**, Vulcão | o subterrâneo é a casa dele |
| ⚡ Relâmpago | **Tempestade**, Céu | nasceu no raio da tempestade, e mora nas nuvens do Céu |
| 🍿 Pipoca | **Parque**, Vilarejo | as duas pistas de gente, onde a música não para |
| 🐚 Pérola | **Oceano**, Bruma | as duas de pouca visibilidade: ela enxerga onde ninguém enxerga |
| 💫 Eco | **Bruma**, Caverna | a neblina onde ele viveu invisível, e o lugar onde cada passo volta duas vezes |

O campo `fast` de cada personagem em `src/models/characters.js` é só a lista
de ids de pista; o multiplicador fica em `RUSH_SPEED`, no `config.js`.

**Só a Uni vem liberada.** Todo o resto é trocado por chaves mágicas (ver
*A loja*).

Cada um tem corpo, crina, chifre, asas, marca na anca e rastro próprios:

| | Personagem | Jeitão | História |
| --- | --- | --- | --- |
| 🌈 | **Uni** | branca, crina arco-íris, asas de penas, rastro de sete cores | Nasceu na ponta de um arco-íris, num dia de sol com chuva. Onde ela pisa fica colorido. |
| ☀️ | **Sol** | dourado, crina de fogo, asas em raios de sol, rastro alaranjado | Acorda antes de todo mundo para acender o dia; seu rastro morninho faz as flores abrirem. |
| 🌙 | **Lua** | lilás clarinho, crina azul da noite, asas de véu, rastro violeta | Só sai quando escurece, para cuidar dos sonhos de quem dorme. Conhece todos os atalhos da noite. |
| 🔥 | **Brasa** | o único **macho** e o maior da turma (18% maior que os outros, de pernas compridas): corpo escuro, chifre grande, **asa bem grande** (mais de metade maior que o normal) em raios de fogo e **crina e rabo em labaredas** que tremem e esticam. O rastro dele é um caminho de brasas. Fala grosso — os sons de coleta são mais graves. | Corre tão rápido que a crina pega fogo; onde ele passa fica um caminho de brasas quentinhas que some devagar. |
| 🤍 | **Lulu** | unicórnia **bebê**: pequenina (78% do tamanho dos outros), cabeçuda, olhos grandes e perninhas curtas, toda branca com crina em tons pastel, **asa bem pequena** (metade do tamanho normal) e um coração na anca. O rastro dela é **um fiozinho** de brilho e ela pega os itens com uma **vozinha bem aguda** | É a menorzinha do grupo e ainda está aprendendo a voar; branquinha como nuvem, deixa um fiozinho de brilho por onde passa. |
| ⭐ | **Estrela** | dourada clara, crina de brilho, asas cor de creme, rastro de luz | Caiu do céu numa noite de agosto e ficou para brincar. Brilha tanto que as estrelinhas correm junto. |
| 🫧 | **Chiclete** 🔑 10 | rosa forte, crina de chiclete, olho grande e corpo pequeno de quem vive quicando; marca de bolha na anca | Faz bolhas do tamanho da cabeça dela e sai quicando pela pista; quando a bolha estoura, ri até precisar parar. |
| 🍃 | **Musgo** 🔑 18 | verde, **atarracado** (6% maior, mas de pernas curtas), chifre de madeira, crina de mato e folha na anca; o mais lento de se olhar | O mais calmo da turma, conhece cada árvore pelo nome. Onde ele cochila de tarde, no dia seguinte nasce uma flor. |
| 🧊 | **Floco** 🔑 34 | **azul-gelo** (não branco, para não se perder entre a Uni, a Lulu e a Estrela), crina azul-escura, parrudo e de perna curta, asas de pena bem claras, floco de neve na anca | Dorme o verão inteiro e acorda no primeiro dia frio; sopra baixinho e o ar vira purpurina de gelo. |
| 🥥 | **Coco** 🔑 38 | o **único marrom** do elenco: cor de casca, crina verde de folha de coqueiro, redondinho e de perna curta, concha na anca | Dormiu tanto debaixo do coqueiro que ficou da cor da casca; sabe o lugar exato onde a onda faz mais espuma. |
| 🍒 | **Cereja** 🔑 44 | o **vermelho** que faltava, crina verde-escura como o cabinho, miúda; **troca de faixa 50% mais rápido** | Não anda: desvia. Trocaria de pista duas vezes antes de a poeira do primeiro desvio assentar. |
| 🍋 | **Limão** 🔑 48 | amarelo-limão, o segundo menor depois da Lulu, crina espetada, **asa bem pequena** (quase metade do tamanho normal), a voz mais aguda; **pula 25% mais alto** | O menor depois da Lulu e não para quieto; quando pula, dá até para ouvir um estalinho no ar. |
| 🔮 | **Violeta** 🔑 54 | **roxo saturado** (a Lua é lilás pálido), crina que parece fumaça, asas de véu; **cai mais devagar** | É meio feita de fumaça: quando salta, demora para descer, como se o ar segurasse ela. |
| 💎 | **Cristal** 🔑 60 | **corpo translúcido** — o único de vidro no elenco —, alta e magra, brilhante de gelo | Transparente como uma janela de gelo; dá para ver o arco-íris passar por dentro dela. |
| 🎩 | **Vovô** 🔑 66 | o **cinza/prata** que faltava, crina branca comprida, o maior do elenco, **asa bem grande** (mais de metade maior que o normal); **vira devagar, mas tem o rastro mais largo do jogo** | Já correu em todas as pistas, algumas antes de elas terem nome. |
| 🦇 | **Sombra** 🔑 72 | **preto puro**, sem o laranja do Brasa, com **asas de morcego** em vez de pena; **acende sozinho em qualquer pista** | Preto de verdade, sem um fiozinho de cor. Brilha por conta própria, então nunca corre no escuro. |
| ☄️ | **Cometa** 🔑 42 | índigo com crina em ciano e rosa, **perna comprida e cabeça pequena**, asas em raios que lêem como cauda | Não sabe parar: desde que nasceu está atravessando o céu. Dizem que quem o acompanha ganha um pedido. |
| 🌊 | **Onda** 🔑 32 | **turquesa** de corpo inteiro (puxa para o verde, ao contrário do azul do Floco), com **chifre e mecha de coral** como acento quente, **esguia e de pernas compridas**, asas de véu que lêem como nadadeira | Nasceu numa espuma de onda grande e nunca aprendeu a andar devagar; debaixo d'água é a mais rápida de todas. |
| ⚡ | **Relâmpago** 🔑 78 | **azul-tempestade** escuro, crina elétrica em amarelo e branco, chifre e marca de raio na anca; **o vento da Tempestade não o desvia** | Nasceu no talho de um raio, numa noite de tempestade. Corta a Tempestade em linha reta, onde todo mundo é empurrado de lado. |
| 🍿 | **Pipoca** 🔑 75 | **creme de pipoca** com o vermelho da caixa listrada, crina de milho estourando, estrela vermelha na anca; **cada coração vale 2** | Mora onde a música nunca para, entre o carrossel do Parque e as pedras do Vilarejo. Onde ele passa cheira a manteiga. |
| 🐚 | **Pérola** 🔑 81 | **branco-perolado** com reflexo rosa e azul, asa de véu, concha na anca; **acha mais chaves mágicas** | Cresceu dentro de uma concha, no escuro do fundo do mar. Enxerga onde ninguém enxerga — e acha chaves que passariam despercebidas. |
| 💫 | **Eco** 🏆 | **branco-lilás de neblina**, asa de véu, coração roxo na anca; **o eco dele pega o que está na faixa ao lado**. Não tem preço: aparece quando os 21 amigos estiverem livres | Era invisível, e só a alegria podia deixá-lo visível. De tanto esperar sozinho, achou que prendendo todo mundo teria amigos. Foi a Uni quem o encontrou. |
| 🎄 | **Elfo** 🔑 99 · *extra* | **creme de gengibre**, crina vermelha, verde e branca, chifre vermelho, sino dourado na anca; **no segundo pulo paira no ar — quanto mais rápido corre, mais tempo** (de 1 s a ~1,5 s). Voa no Polo Norte, na Geada e na Noite | Passou tanto tempo entre as renas do Papai Noel que aprendeu a voar como elas; no reino mágico ainda não voa longe, só boia um pouco. |

**Extras** (`extra: true` em `characters.js`, como o Elfo) são unicórnios de
bônus: fazem parte do pacote pago (capítulo 2), compram-se com chaves, mas
**não contam** para libertar os amigos nem para o fim da história. Têm uma
seção própria ("✨ Extras") no fim da grade de unicórnios.

Tudo isso é dado, não código: cada personagem é uma entrada em
`src/models/characters.js` com as cores, o estilo do chifre, das asas
(`feather`, `ray`, `veil` ou `bat`), a marca da anca (`rainbow`, `sun`, `moon`,
`star`, `heart`, `flame`, `leaf`, `wave`, `bubble`, `snowflake`, `comet`,
`shell`, `bolt`, `diamond`, `bell`), as cores e a largura do rastro e, se quiser, o `price` em chaves, o tamanho
(`scale`), as proporções (`proportions`: cabeça, olhos e pernas — é o que faz
a Lulu parecer um bebê e o Brasa parecer adulto), o `fiery` (que acende a
crina e o rabo em chamas) e a `voice`, que é o tom dos sons de coleta (1 é o
normal; a Lulu usa 1,5, uma quinta acima). Para inventar o vigésimo
basta acrescentar mais uma entrada lá — o modelo 3D se monta sozinho.

### A loja

As **chaves mágicas** 🔑 são a moeda do jogo: elas somam para sempre e é com
elas que se destrava tudo. O jogo começa com **um unicórnio (a Uni) e uma
pista (o Campo)**; os outros 8 unicórnios e as outras 5 pistas prontas têm
`price` e são trocados por chaves.

Quem tem preço começa trancado: na grade aparece com o retrato desbotado, um
cadeado na quina e o preço no lugar do nome. Tocar nele abre a **tela da
troca** — retrato grande, o texto inteiro, quanto custa, quanto você tem, e
um botão só. É a mesma tela para unicórnio e para pista (`Game.showShopOffer`
recebe qual dos dois).

Quando falta chave, o botão não some: ele vira **🗺️ Buscar chaves** e leva
direto para a grade das fases, que é de onde as chaves vêm. Beco sem saída
com criança não funciona.

| | Preço em chaves |
| --- | --- |
| Unicórnios | Sol 4 · Lua 6 · Estrela 9 · Lulu 12 · Brasa 16 · Chiclete 20 · Musgo 26 · Onda 32 · Floco 34 · Coco 38 · Cometa 42 · Cereja 44 · Limão 48 · Violeta 54 · Cristal 60 · Vovô 66 · Sombra 72 · Relâmpago 78 |
| Pistas | Doces 5 · **Vilarejo 7** · Céu 8 · Frutas 12 · Praia 15 · Oceano 18 · Noite 22 · Geada 26 · Vulcão 30 · Parque 32 · Espaço 36 · Tempestade 40 · Bruma 46 · Caverna 54 |

Os preços seguem o ritmo do modo Fases: a **fase 1 já dá as 3 chaves** que
quase pagam o Sol. Uma volta completa pelas doze fases de uma pista dá 96
chaves, e o Desafio pinga mais algumas. Ter tudo o que existe hoje custa
188 chaves — cerca de duas voltas, e cada pista nova traz doze fases a mais.

As setas do teclado passeiam só pelo que já é seu; o trancado se pega tocando
nele, e o espaço vazio responde com uma chacoalhada e um "ainda está sendo
feito".

As chaves vêm de dois lugares.

**Da pista**, nas **Fases** e no **Desafio**. Nas Fases elas são a meta (uma
a cada ~12 linhas, ~8 s de corrida); no Desafio são só moeda e saem **bem
mais raras** — uma a cada ~27 linhas, perto de 15 s. Lá o HUD mostra só
quantas saíram, sem meta, e cada uma vai direto para a carteira: mesmo que a
corrida acabe no segundo seguinte, a chave fica. No **Livre** ela também
nasce, mais espaçada (~16 linhas), e é a renda principal de quem só joga
lá: **~1,8 chaves já na primeira corrida**, e nenhuma corrida termina em
zero — medido em 400 simulações por ajuste.

Isso deixa o Livre em ~7 chaves por minuto contra ~10 das Fases, o que é
mais perto do que se gostaria para uma pista **sem risco nenhum**. Foi uma
escolha, não um descuido: a primeira corrida do Livre dura uns 16 s, e
espaçar a chave o bastante para derrubar o rendimento traz de volta a
corrida que acaba com a carteira em zero. Entre as duas, a criança de três
anos que termina sem nada é o problema pior. O ajuste fica em
`MODES.baby.keyGap`.

**Dos corações**, em qualquer modo: **a cada 50 corações juntados** aparece
uma chave. A contagem é somada entre corridas e fica no save
(`stats.heartsToKey`), e a estrela, que vale 5, pode fechar a conta de uma
vez. É a segunda fonte de quem joga o **Livre**, somada à chave da pista.

E a regra se explica sozinha, sem texto: ao fechar os 50, **cinquenta
corações aparecem em volta do unicórnio, giram para dentro encolhendo, e no
lugar deles nasce a chave**, que sobe e some. Os cinquenta dividem uma
geometria e um material só, então a animação inteira custa pouco (ver
`src/models/keyReward.js`).

### Ouvir a ficha

Com a **voz ligada** (no cantinho dos adultos), a ficha de cada unicórnio e
de cada pista ganha um botão 🔊 ao lado da descrição. Ele lê a ficha inteira
na ordem em que está escrita — nome, quem é, a história e o poder —, que é a
mesma informação que a criança que lê recebe.

Só aparece com a voz ligada: sem ela o botão não faria nada, e um botão que
não faz nada é pior do que nenhum.

### A voz do aparelho

Quem lê em voz alta é a voz do próprio aparelho (`speechSynthesis`), no
idioma do jogo (`pt-BR` / `en-US`): nada sai do aparelho, não custa nada e
funciona offline. O jogo escolhe sozinho a melhor voz instalada, numa nota
em `src/game/speech.js`: idioma certo antes de tudo, depois as vozes da
lista `PREFERIDAS`, um bônus para as versões de qualidade (Premium,
Aprimorada/Enhanced, Natural, Neural) e o fim da fila para as vozes de
brincadeira do Mac (Eddy, Grandma, Rocko…). O adulto pode trocar em
"Trocar a voz", no cantinho dos adultos, quando o aparelho tem mais de uma
(a ⭐ marca a que o jogo escolheria). Cada fala nova corta a anterior.

Para a voz ficar bem melhor no iPhone/iPad ou no Mac, vale baixar a versão
de qualidade da Luciana: Ajustes › Acessibilidade › Conteúdo Falado › Vozes
› Português (Brasil) › Luciana › **Aprimorada** (ou Premium). O jogo passa a
usá-la sozinho.

**Todo botão dos menus fala o próprio nome** quando tocado ("Pintar", depois
"Livre" ou "Por números", o nome do desenho, "Voltar"…), para guiar quem
ainda não lê — `guiarPelaVoz`, no `Game.js`. Vale para o `#overlay` e a
tela de pintar (fora as bolinhas de cor e as setas); se a tela aberta tiver
fala própria, ela corta esta e fala por cima. Um desenho trancado diz por
que não abriu.

As frases que a voz diz (a ficha, a vitória, "… é sua!") são montadas em
`src/game/falas.js`, que também tira os emoji e o HTML antes de falar.

Já houve uma narração gravada no ElevenLabs (a "Aria", `assets/voz/` e
`npm run vozes`). Saiu na v0.56 porque a voz não agradou; está no histórico
do git, se um dia voltar.

### Ver de perto e girar

A ficha de cada unicórnio tem o botão **🔄 Ver em 3D**: abre o modelo de
verdade num painel, girando devagar sozinho, e o dedo (ou o mouse) o gira
para qualquer lado. É onde se vê o que o retrato esconde — o outro lado da
crina, a marca da anca, as asas por trás.

O retrato da grade é uma foto de perfil, sempre do mesmo ângulo, gerada uma
vez e guardada. Aqui é o `createUnicorn` rodando ao vivo, com o mesmo
`animateUnicorn` do jogo: ele galopa parado enquanto se gira.

Quem gira é um **pivô**, não o unicórnio: assim o `animateUnicorn` continua
mandando na pose sem brigar com a rotação do dedo. A inclinação para cima e
para baixo é presa em ±0,5 rad — de cabeça para baixo ninguém reconhece o
personagem, e uma criança não teria como voltar.

O botão **não aparece no Eco enquanto ele for mistério**: examinar de perto
quem ninguém deveria conseguir ver estragaria o fim da história.

**A distância da câmera foi medida, não escolhida no olho.** Girando o maior
do elenco de 30 em 30 graus e medindo a silhueta a cada volta, 6,9 é onde
ele enche 90% da altura sem tocar a moldura em nenhuma delas; a 6,4 estoura
e a 7,8 sobra margem. Os menores aparecem menores de propósito, como no
retrato — o tamanho faz parte do personagem.

Cada abertura monta o próprio contexto WebGL e o **descarta ao sair**
(`Game.fecharViewer`). Sem isso, abrir a ficha de dez unicórnios deixaria
dez contextos para trás, e o navegador, ao estourar o limite, começa a
descartar os antigos — inclusive o do jogo, que está rodando atrás do
cartão.

### O portal que se abre

Trocar chaves por um unicórnio ou uma pista é a maior conquista do jogo —
custa dezenas de corridas. Antes disso era um avisinho passando na tela.
Agora é o **portal do livro da história** abrindo de verdade, o mesmo da
página *"O segredo do arco-íris"*: arco de pedra roxa, o emoji de quem está
sendo destrancado no alto e um cadeado dourado na frente.

A cena leva uns três segundos e conta uma coisa de cada vez: o cadeado
chacoalha, o arco dele cede (é aí que sai o som da chave), o cadeado despenca,
as portas giram para fora, um clarão sai de dentro e o retrato passa de
silhueta preta a cor cheia — com faíscas e a fanfarra. Só então aparece o
nome.

O unicórnio flutua dentro do escuro, porque é uma figura recortada; a pista
**preenche o vão inteiro**, e o portal vira uma janela para o lugar — que é
exatamente como as pistas trancadas aparecem no livro. Um toque (ou uma
tecla) fecha antes da hora, para quem já viu; sozinho ele sai em 4,6 s.

Tudo é CSS por cima do retrato que a grade já usa (`#reveal` no `style.css`,
`Game.revealUnlock`) — nenhuma imagem nova. Quem pediu menos movimento ao
aparelho vê o fim da história direto: portal aberto, retrato revelado, sem
nada girando nem caindo.

## Pistas

Também dá para escolher por onde correr — a pista muda o céu, a neblina, a
luz, o chão, os enfeites das laterais, os bichinhos que voam por perto e até
os obstáculos. São **18 pistas**, e **as dezoito estão prontas** — a grade de
pistas não tem mais espaço vazio (`TRACK_SLOTS`, em `tracks.js`). Só o
**Campo** vem liberado — as outras são trocadas por chaves:

| | Pista | Como é |
| --- | --- | --- |
| 🌈 | **Campo** | O campo encantado: grama verde, **flores** (com caule, folha e pétalas) e tufinhos floridos rentes ao chão, **árvores frondosas com frutinhas** (copa larga em tom pastel, com frutas vermelhas ou douradas penduradas na borda), cogumelos, cristais, **borboletas e abelhas voando** e um arco-íris gigante no horizonte. Obstáculos de pedra, barreira de doce e arbusto espinhoso. |
| 🍭 | **Doces** | Mundo de confeitaria: chão de cobertura rosa, pista de biscoito, pirulitos, cupcakes, bengalas doces, **granulado colorido**, **pedacinhos de chocolate** espalhados pelo chão e **formigas** andando em fila pelas beiradas. Obstáculos de bala de goma, rosquinha e barra de doce. |
| 🎩 | **Vilarejo** | Uma rua de pedra ao pôr do sol: casinhas de telhado de barro com a luz acesa na janela, lampiões, poço com telhadinho e pombos. É a **pista mansa** — pouca coisa no caminho e nenhuma barreira —, e é barata de propósito: quem mais precisa dela é quem tem menos chaves. |
| ☁️ | **Céu** | Em cima das nuvens: chão de algodão, estrada dourada, sol grandão com raios, balões, arquinhos de arco-íris, morrinhos de nuvem e **passarinhos cruzando o céu**. Obstáculos de nuvem carregada, pipa e cacho de balões. |
| 🍓 | **Frutas** | Pomar cheio: grama, caminho de areia clara, morangos do tamanho de arbusto, laranjeiras carregadas, **parreirinhas com cachos de uva pendurados**, as mesmas árvores frondosas do Campo dando fruta e, espalhados pelo chão, bananas, melancias listradas (uma aberta ao meio), montinhos de laranja, kiwis cortados, **maçãs com uma metade cortada, cerejas e peras** — com **abelhas** zunindo por perto. Obstáculos de fatia de melancia, abacaxi e monte de cocos. |
| 🏖️ | **Praia** | Pista de beira-mar: **um lado é areia e o outro é água**, cada um com os seus enfeites — guarda-sóis, **coqueiros** (tronco curvo feito de gomos, com folhas compridas que arqueiam para baixo), **cadeiras listradas**, castelinhos, conchas e estrelas-do-mar na areia; **barcos a vela, pranchas de surfe e boias** flutuando na água. A água tem **cristas de espuma** que sobem, descem e esticam, e o que flutua **balança junto**; na beirada, uma linha de espuma marca onde a água encontra a pista. No céu, só **gaivotas** planando. |
| 🐠 | **Oceano** | Fundo do mar: água azul por todos os lados, trilha de areia, corais, algas, estrelas-do-mar, **cardumes de peixinhos** e **bolhas de ar subindo** — e **nenhuma nuvem**, porque debaixo da água não há céu. Aqui o unicórnio ganha uma **bolha de ar na cabeça**, para respirar debaixo d'água. Obstáculos de ouriço, concha gigante e pedra. |
| ❄️ | **Geada** | Tudo branco e azul-gelo: pinheiros nevados, iglus, cristais de gelo e bonecos de neve, com **neve caindo de verdade** (o único bichinho do jogo que desce em vez de subir). O chão é **escorregadio** — trocar de faixa demora mais que o dobro para pegar. |
| 🌋 | **Vulcão** | A pista do Brasa: chão de basalto quase preto, caminho cor de lava, **poças de lava** nas laterais (crosta escura em volta, miolo mais quente e uma bolha saindo do meio), pedras com veios acesos, chaminés soltando brasa e árvores queimadas. No ar, **faíscas de fogo subindo** por toda a volta e **fumaça** em alguns pontos, mais alta e mais lenta que as faíscas. Aqui o unicórnio **não** ganha aura: quem ilumina a cena é o chão, e um halo em volta dele competiria com a lava. |
| 🌙 | **Noite** | Céu estrelado com lua cheia, pinheiros escuros, cogumelos que brilham, **vagalumes voando em volta da pista** e chão enluarado. **O unicórnio brilha no escuro**: as cores dele viram luz e um halo suave pulsa em volta. Os obstáculos também são acesos — espinho de cristal, pedra de luar e cogumelão brilhante —, cada um com um disco de luz no chão para dar para ver de longe. |
| 🎪 | **Parque** | Tendas listradas de circo, **roda-gigante** de verdade — pé em A, eixo, aro duplo e doze cabines com capota que ficam **sempre em pé** enquanto a roda gira —, **carrossel** com toldo de gomos, cavalinhos em barras douradas e bandeirinhas, algodão-doce e balões. No ar não voam bichos: voam **cifras de música**, que sobem girando, e **confete**, que cai rodopiando. A fila de obstáculos é a mais apertada do jogo. |
| 🚀 | **Espaço** | **Não tem chão, nem serra no horizonte, nem nuvem** — só a faixa da pista flutuando no vazio, e é isso que dá a sensação de voo. As **estrelas ficam em cima e embaixo** da linha da pista, então dá para vê-las por baixo. Em volta, **discos voadores** com cúpula de vidro, luzinhas e facho apontando para baixo, muito **cascalho e pedaços de asteroide** espalhados, e — raros, mais ou menos um em dez enfeites — **planetas**, que saem em quatro tipos sorteados: listrado como Júpiter, de anéis múltiplos, cheio de crateras ou com lua e órbita próprias; atravessando o campo de visão, **meteoritos** com núcleo de pedra irregular, a frente em brasa, cauda de três camadas que pulsa e fagulhas tremendo na esteira. O unicórnio acende e ganha halo, e a **gravidade é baixa**: o pulo sobe 1,85× e desce devagar. |
| 🍂 | **Outono** | Chão e céu em tons quentes: árvores de copa rala em laranja, vermelho e dourado (a mesma construção da árvore do Campo, só que com menos folha e outra paleta), montinhos de folhas caídas rente ao chão, cogumelos e pedras com musgo. **Folhas caindo de verdade** no ar — mais devagar que a neve da Geada, e balançando de lado a lado em vez de girar reto — e passarinhos cruzando o céu. Obstáculos de abóbora, tronco caído e pedra. |
| 🦜 | **Selva** | Mata fechada: mais árvore que qualquer outra pista de mato, com **raízes que se espalham na base**, folhas largas saindo da copa bem verde e saturada (nada do tom pastel do Campo), e de vez em quando uma **árvore bem maior que as outras** (mesma árvore, escala 2,3×). Cipós pendurados de um galho com apoio de tronco até o chão — sem tronco, o cipó parecia flutuar no nada — em elos com folhinhas de vez em quando, e pedras com musgo. No ar, **borboletas, papagaios coloridos e moscas** — o papagaio é o passarinho do Céu com cor viva e cauda comprida, a mosca é bem menor e mais escura que a abelha, com voo em ziguezague nervoso em vez da curva suave de qualquer outro bichinho. Obstáculos de nó de cipós, tronco caído e pedra. |
| 🎅 | **Polo Norte** | Véspera de Natal no gelo: **árvores de Natal** (quatro andares, fio dourado, bolas, luzinhas acesas e a estrela), a **oficina do Papai Noel** (toras, telhado vermelho nevado, janela acesa, chaminé e fio de luzinhas), o **Papai Noel** acenando (**raríssimo**: `raros: { santa: 0.02 }` na pista, ~2 em cada 100 enfeites), **elfos** de gorro com sininho levando presentes, **casinhas de Natal** (parede de cor de bala, telhado nevado, pingentes, luzinhas e pinheirinho ao lado), o **trenó** com o saco de presentes, a **rena de nariz vermelho** e pilhas de presentes — além do pinheiro nevado e do boneco de neve da Geada e da bengala doce dos Doces. Céu azul-noite com lua grande, faixas vermelhas no chão, neve caindo e chão escorregadio (mas menos que a Geada). Obstáculos de **presente gigante**, bloco de gelo e pedra; a cortina de pingentes tem trave vermelha e a barreira vem com presentinhos em cima. Música: *Guizos de Natal*. |

As montanhas do fundo nascem sempre a pelo menos 20 unidades do meio da
pista, então nenhuma cai em cima do caminho.

Cada pista é uma entrada em `src/game/tracks.js` (cores, lista de enfeites e
obstáculos, os bichinhos do `ambience` — borboleta, abelha, passarinho,
vagalume ou peixinho, cada um com o seu jeito de voar — e, se for escura, um
`glow` que acende o personagem), então uma
pista nova é só mais uma entrada — os enfeites
disponíveis estão em `src/models/scenery.js`.

O Outono e a Selva trouxeram **`abóbora` e `tronco caído`**, que aparecem
como enfeite pequeno espalhado e como obstáculo com a mesma forma — igual
`stalagmite`, na Caverna, já fazia; a abóbora é decoração nas duas pistas,
mas o tronco é obstáculo nas duas (uma árvore caída não muda de cara entre
uma pista e outra). A barreira também ganhou dois enfeites de topo novos
(`folha`, `cipo`) em `BARRIER_TOPS`, e cada pista nova precisa de uma
entrada própria em `BARRIER_LOOKS` — sem ela, a barreira cai na cor do
Campo por padrão, o que destoa em qualquer pista escura ou muito colorida.

### Música

Cada pista tem sua música tema, tocada por osciladores do WebAudio (nada de
arquivo de áudio): *Passeio no campo* 🌈, *Valsa de açúcar* 🍭,
*Sonho de nuvem* ☁️, *Suco de melancia* 🍓, *Fundo do mar* 🐠 e
*Canção de ninar* 🌙. A música troca junto com a pista e
dá para desligar no botãozinho 🔊 do canto do HUD (a escolha fica salva).
Há um tema que não é de pista nenhuma: *Era uma vez* 📖, que toca enquanto o
livro da história está aberto — a mais lenta e a mais quieta de todas, porque
ali se está lendo (ver *A história*).
Quando a aba sai de foco — a criança troca de app ou bloqueia a tela — o
áudio inteiro é suspenso e a corrida entra em pausa sozinha, para ninguém
perder vida enquanto está fora.
As melodias ficam em `src/game/music.js`, uma nota MIDI por colcheia.

Os primeiros temas eram um laço de 4 compassos — uns 8 segundos que se
repetiam a fase inteira. Hoje **todas as pistas** têm um **tema com forma**:
partes de 4 compassos (A, A2, B) tocadas na ordem A–A2–B–A2, de meio minuto
a quase um minuto antes de repetir. A parte A é a melodia de sempre e
termina "no ar", a A2 fecha a frase, e a B sai para outro acorde. Cada parte
escreve a melodia e os acordes (um por meio compasso), e deles saem o baixo,
o acorde de fundo e uma harpinha em arpejo. A percussão (bumbo, caixa e
chimbal de ruído filtrado) vem de padrões em texto, `'x...o...'`, um por
peça, com uma virada no último compasso. Esses temas tocam numa cadeia com
filtro, reverb gerado por código e compressor. Os temas sem forma passam pela
mesma cadeia, sem reverb e sem filtro, e soam como antes — hoje só a
*Fanfarra da vitória* e o *Era uma vez* do livro, que não são de pista.

A música também acompanha o que acontece na corrida:

- **Pausa:** a música fica abafada e mais baixa (filtro fechando, como se
  viesse do outro cômodo) e volta inteira quando a corrida continua
  (`music.setPaused`).
- **Fase vencida, fim de jogo e lição concluída:** a música sai de cena em
  um instante (`music.cut`) e a fanfarra toca sozinha. Toda tela de escolha
  (início, fases, pistas) chama `music.play` de novo, e quem já está
  tocando não reinicia.
- **Ducking:** a fanfarra, o trovão, a Bomba Arco-Íris e os power-ups
  avisam a música (`onLoudSfx`, em `audio.js`), que abaixa para menos da
  metade enquanto eles tocam e volta devagar.
- **Efeitos na tonalidade:** coração, estrela, chave, power-up e fanfarra
  tocam notas do acorde da tônica da pista (o acorde em que a forma
  termina). A voz do unicórnio continua mudando o registro — a Lulu mais
  aguda, o Brasa mais grave —, mas o arpejo começa sempre na nota do acorde
  mais perto, então nunca sai da escala. A fanfarra é sempre em maior e
  começa na tônica, mesmo numa pista em tom menor.
- **Batida:** na trombada a música "afunda" meio segundo — o filtro fecha e o
  volume cai para um terço — e volta (`music.bump`).
- **Poder ativo:** enquanto houver um poder com barrinha no HUD, entra uma
  harpinha em semicolcheias uma oitava acima (`music.setSparkle`). Fora da
  corrida ela desliga.
- **Troca suave:** ao trocar de tema (lobby, livro, pista), o que sai desce
  e o novo sobe em meio segundo, em vez de um corte seco.
- **Botão 🔇:** cala a música **e** os efeitos — todos os efeitos passam por
  um volume só em `audio.js`. A voz que lê em voz alta é a do aparelho e
  não passa por ele.

**Modo leve.** Medido num Mac, a mesa de som inteira gasta uns 2% da thread
de áudio, e o reverb sozinho é mais da metade disso; num Android simples,
dez a vinte vezes mais lento, isso vira 20–45%. Por isso a cauda do reverb
encurtou para 1,6 s (o fim da de 2,2 s já estava 30 dB abaixo) e existe um
modo leve: sem reverb, sem a oitava de brilho, sem harpinha e sem chimbal,
acorde de fundo com duas notas. Ele liga sozinho quando o navegador diz que
o aparelho tem 2 GB de memória ou menos, ou quando o agendador da música se
atrasa três vezes em vinte segundos (sinal de que a página está engasgando).
Atrasado, o agendador pula as notas perdidas em vez de tocá-las todas de uma
vez. `musicaLeve()` no console liga à mão; `musicaLeve(false)` desliga. O formato completo
está comentado em `music.js`, em *Temas com forma*.

O **trovão** da Tempestade é o único som que não sai de um oscilador: ele
precisa de ruído. A primeira versão era só grave (55–90 Hz) e sumia em
alto-falante de celular, que não reproduz essas frequências — dava para ver
o clarão e não ouvir nada. Agora são duas partes: o **estalo**, um ruído
branco filtrado com corpo médio, que se ouve em qualquer aparelho, e o
**rugido** grave que vem depois e vai fechando o filtro enquanto some, como
um som que se afasta (`ruido()` em `src/game/audio.js`).

## O desenho do unicórnio

O modelo segue duas referências: as **ilustrações do livro**
(`assets/story/`) para a cara, e uma **escultura low-poly** para a silhueta —
facetada, chapada, com a crina em crista e o rabo em massa única.

**A crina é uma crista no alto do pescoço**, e não mechas caindo dos dois
lados. Além de ser o que a escultura faz, resolve um problema do jogo: pela
lateral, as mechas ficavam de perfil para a câmera (que vem de trás) e liam
como plaquinhas coloridas grudadas no pescoço. Em cima, formam uma silhueta
recortada que se reconhece de longe.

**O focinho afina para a frente.** Era uma caixa de lados paralelos, com cara
de vagão; agora é um cilindro de quatro lados — uma caixa que afina —, com a
geometria já girada na montagem para o eixo apontar para a frente sem
depender da ordem das rotações. As narinas ficam na ponta, na cor do
personagem escurecida.

**O olho** é uma bolinha com um brilho branco em cima, do lado de fora, onde
a luz bateria — é o que separa "olho" de "botão de casaco", por uma peça.

A cor sai do `eye` do personagem. O escuro que servia a todos sumia em quem
tem o corpo escuro: no Sombra, que é preto de verdade, o olho simplesmente
não existia. Agora cada um tem o seu — o **azul** da Uni (como na
ilustração), o âmbar do Brasa, o amarelo do Relâmpago, o lilás do Sombra —, e
quem não declarar nada e for escuro ganha um olho claro automaticamente, para
nenhum personagem novo nascer sem cara.

**As meninas têm cílios**: três espetinhos na borda de cima do olho, abrindo
para fora. É o traço que as ilustrações usam para diferenciar, e num modelo
de poucas faces ele cabe em três peças.

Quem é menina vem de um campo próprio (`menina: true`), e não do texto do
título. Dava para deduzir de "**a** unicórnia…", mas o título é traduzido — e
em inglês "the rainbow unicorn" não tem gênero nenhum. Um campo explícito não
depende do idioma.

Os cílios são escuros em quem tem o corpo claro e **da cor do olho** em quem
tem o corpo escuro, pela mesma razão do olho: preto sobre preto não existe.

**As orelhas** são baixas e largas, com o rosa por dentro. Cones altos, ao
lado do chifre, viravam um segundo chifre — três pontas na mesma cabeça.

**A crina encosta no pescoço.** As sete mechas (`makeMane`, em
`unicorn.js`) nascem numa posição própria, independente da geometria do
pescoço (`CylinderGeometry`, alguns parágrafos abaixo) — e as duas contas
não batiam: a primeira mecha (a da nuca) nascia uns 20 cm acima do ponto
onde o pescoço realmente termina, e a última (a da cernelha, perto do
ombro) nascia ainda mais alta e mais para a frente — sobrava céu entre a
crina e o pescoço, mais visível de perfil. Ajustado batendo a posição de
cada mecha contra o eixo de verdade do cilindro do pescoço (calculado à
mão a partir da posição e da rotação dele).

**O tamanho da asa** é um número por personagem (`wing.scale`, em
`characters.js`), por cima do tamanho normal de qualquer asa
(`WING_SCALE`, em `unicorn.js`) — sem ele, `1`. A Lulu e o Limão têm asa
bem pequena (metade do tamanho e pouco mais); o Brasa e o Vovô, bem
grande (mais de metade maior). O mesmo número entra na conta de
`Game.applyWingEffects` — o crescimento da asa com o ⚡ e a Pena Mágica —,
senão a primeira vez que um dos dois ligasse devolvia a asa pequena (ou
grande) ao tamanho padrão, e ela ficava presa lá depois.

### O rabo: uma mecha por cor, fina o bastante para não virar escudo

Este já passou por duas fases, e vale registrar por quê.

A mecha (`makeLock`) é uma corrente de nós, fina num eixo. Com **uma cor por
mecha** e só três fios grossos, qualquer arranjo falhava de algum ângulo —
o pior era de trás (o ângulo do jogo), onde o fio da frente cobria os
outros e virava um escudo achatado da cor dele só na garupa.

A correção anterior trocou **onde a cor mora**: em vez de uma cor por mecha,
uma cor por nó (o `makeLock` aceita uma lista), fazendo o arco-íris correr
em faixas ao longo do rabo. Resolvia o escudo, mas o pedido era o oposto:
listras **na vertical**, como mechas de cabelo de verdade, não faixas
atravessando o rabo.

A solução final volta para uma cor por mecha — mas com **uma mecha por cor**
(`count = colors.length`, tipicamente 5) em vez de três. Mais fios, mais
finos (`width: 0,15`, contra o grosso de antes), dispostos lado a lado num
leque raso (`t` de −1 a 1, com posição e rotação em `z` proporcionais a
`t`). É o que evita o escudo sem abrir mão da mecha: com só três fios
grossos, um cobre os outros de qualquer ângulo perigoso; com cinco finos,
sempre sobra mais de uma cor à vista, inclusive quase de ponta (o ângulo que
antes derrubava essa ideia). Verificado de lado e de um ângulo quase de
trás, na Uni e no Brasa (rabo de fogo) — listrado vertical nítido nos dois,
sem escudo em nenhum.

A lição que ficou: largura da mecha é o que se vê **por trás**, quantidade
de mechas é o que evita que uma tampe as outras nesse mesmo ângulo. São
eixos diferentes, e dá para consertar um estragando o outro sem perceber,
se só se olhar de um ângulo.

O leque de `t * abertura` (na base, perto da garupa) abria as mechas e
**as deixava assim até a ponta** — um rabo largo o comprimento inteiro, em
vez de afinar como um rabo de verdade. A correção calcula, por mecha, o
ângulo exato (`Math.asin`) que leva a base aberta até quase o centro na
ponta (`t * juncao`, um resto bem menor que a abertura da base): não é
outro leque por cima, é a mesma mecha reta virada para dentro. O rabo
segue largo e listrado perto da garupa e termina fino, com as mechas se
unindo — como um rabo de cavalo de verdade, não uma vassourinha.

### O chifre que brilha: Sol e Lua

`horn.glow: true` (em `characters.js`) é para quem o chifre **é** a própria
luz do personagem — o amanhecer do Sol, o luar da Lua. Sem ele, o chifre é
`mat(character.horn.color)`, o material padrão (Lambert, sem emissivo) que
todo o resto do bicho usa; com ele, ganha `emissive` na própria cor do
chifre (`emissiveIntensity: 0.8`) — o mesmo truque do rabo de fogo do
Brasa. Sem luz de verdade (um `PointLight` por chifre custaria caro
repetir em cada unicórnio da tela); é só o material que deixa de escurecer
na face virada para a sombra, o que já lê como "brilhando" num bicho todo
em flat shading.

`Game.applyTrackGlow` mexe no `emissive` do bicho inteiro para o
brilho-no-escuro das pistas (Noite, Espaço, Caverna) — inclusive nas
pistas **sem** esse brilho, para apagar o que uma pista anterior tinha
acendido. Sem cuidado, essa varredura genérica passava por cima do
emissivo próprio do chifre e apagava o brilho dele em toda pista sem
brilho-no-escuro (a maioria): o chifre parecia brilhar só no cartão de
personagem, porque ali `applyTrackGlow` nunca tinha rodado com a pista
errada. A correção marca o chifre com `userData.ownGlow` na montagem
(`unicorn.js`), e `applyTrackGlow` pula quem tem essa marca.

### A Lua brilha mais na pista dela

Na pista Noite todo mundo acende (`track.glow.intensity: 0,34`) — menos a
Lua, que é a própria unicórnia da noite e tem um brilho maior só ali
(`character.nightGlow: 0,62`, contra o padrão dela nas outras pistas, que é
nenhum). `applyTrackGlow` prioriza `nightGlow` sobre o brilho da pista só
quando as duas coisas — `track.id === 'noite'` e o personagem ter
`nightGlow` — são verdadeiras; em qualquer outra pista ela é uma unicórnia
normal, e em qualquer outro personagem na Noite vale o padrão de 0,34.

### As proporções da Uni

Ela ganhou `proportions: { head: 1.12, legs: 0.9, eye: 1.15 }` — cabeça e
olho maiores, perna mais curta que a dos adultos, sem chegar perto da Lulu
(1,35 / 0,72 / 1,35), que é o bebê de verdade. É por personagem, então só
mexe nela.

### O som da bomba

A 🌈 Bomba Arco-Íris tocava o arpejo genérico de power-up, que soa como
"peguei um item" e não como "explodiu". Agora tem estouro próprio, em três
camadas: o estalo (ruído com o corte caindo depressa), o corpo grave (um
oscilador descendo de 140 para 38 Hz, que é o "buum" que se sente no peito)
e, um quarto de segundo depois, um chuvisco de brilhos subindo — porque é
uma bomba de arco-íris para criança pequena: ela estoura e **vira
purpurina**, não escombro.

A envoltória foi medida num contexto offline, que é o jeito de conferir um
som sem poder ouvi-lo: **43% da energia nos primeiros 50 ms** e 74% nos
primeiros 150, seguidos dos quatro brilhos. É a forma de um estouro; o arpejo
antigo era quatro batidas iguais espalhadas por 210 ms.

### A vibração ao bater ou pegar power-up

`haptics.js` chama `navigator.vibrate()` por cima do som e do tremor de tela
que já existiam — um toque de **80 ms** ao bater num obstáculo (as três
formas de bater em `Game.hit`: a casca do Coco aguentando, a batida "de
brincar" do Aprender e a que tira vida de verdade tocam `sfx.hit()` e
sacodem a tela igual, então vibram igual também) e **25 ms** ao pegar
**qualquer** power-up — a chamada mora em `Game.takePower`, antes de
qualquer `if` por tipo, então vale para os seis (escudo, ímã, turbo,
pena, vida extra e bomba) sem precisar listar um por um.

A 🌈 Bomba Arco-Íris, o maior estouro do jogo, foge da regra: em vez do
toque comum, um padrão de dois toques (`[40, 30, 110]`) no mesmo desenho
do som dela (`sfx.bomb`) — um estalo curto primeiro, e só depois o "buum"
de verdade — terminando no toque mais forte e mais comprido do jogo, mais
forte até que o de bater num obstáculo.

`navigator.vibrate` é Android/Chrome só — o Safari/iOS nunca implementou.
Por isso segue o mesmo cuidado da voz em `speech.js`: checa o suporte antes
de chamar, embrulha a chamada em `try/catch`, e não tem toggle nenhum no
cantinho dos adultos — ao contrário do som (que tem o botãozinho 🔊) e da
voz (que tem a pergunta na primeira abertura), ninguém precisa decidir
nada: quem sente, sente; quem não sente (metade das crianças, em iPhone)
nem percebe que existe.

O `safe()` que embrulha todos os sons deixou de engolir o erro em silêncio e
passou a avisar no console — foi assim que deu para conferir, de uma vez, que
os 16 sons do jogo rodam sem estourar.

### O que fica gravado

O modelo é um só, então o resto vale para os 22. E duas coisas saem dele e
viram arquivo — a animação do carregamento (`npm run gravar-uni`) e as
imagens de anúncio (`npm run anuncio`): mexeu no unicórnio, refaz as duas.

## Modos de jogo

| Modo | Como é |
| --- | --- |
| 🗺️ **Fases** | **Doze fases por pista** — cada pista tem o seu caminho, guardado separado, então comprar uma pista nova abre doze fases novas. Em cada uma é preciso juntar um número de **chaves mágicas** 🔑 antes que as três vidas acabem. As chaves são raras e ficam **bem longe uma da outra** (uma a cada 7–10 segundos de corrida), e podem cair em qualquer faixa — às vezes é preciso desviar para chegar até elas. A fase 1 é bem tranquila (3 chaves, pouca coisa no caminho) e vai apertando até a 12 (15 chaves, pista cheia). Cada fase concluída abre a próxima e ganha uma ⭐ na grade. |
| 🎈 **Livre** | Sem nenhum obstáculo: a pista só tem corações e estrelas e o unicórnio corre devagar. A partida termina com festa quando a criança junta a meta de itens — e **a cada vitória a meta cresce**: 20 itens no nível 1, 25 no nível 2, 30 no 3… até 60. O nível fica salvo, então o desafio continua de onde parou. |
| ⭐ **Desafio** | A corrida infinita: os obstáculos de cada pista para desviar ou pular — e, em **todas** elas, a **barra de saltar** (a trave de hipismo, numa faixa só) —, mais as **barreiras que atravessam as três pistas** (dessas não tem desvio), 3 vidas e velocidade que vai aumentando. Aqui também saem **chaves mágicas**, bem mais raras que nas Fases — sem meta, direto para a carteira. A velocidade é escolhida no próprio card: 🐢 Devagarinho (22% de obstáculo por faixa, 16% de barreira), 🌞 Normal (40% / 30%) ou ⚡ Voando (62% / 45%, e mais rápido). |

A meta inicial do modo Livre, o quanto ela cresce por vitória (`targetStep`), o teto
(`targetMax`) e as velocidades de cada modo ficam em `MODES`, no começo de
`src/game/config.js`. O recorde é a **distância**, e é guardado por pista
(ver *O recorde é de cada pista*).

### 👆 Aprender (o tutorial)

A lição é **sempre com a Uni no Campo**. É a combinação que todo mundo tem
desde o primeiro dia, e é para ela que as aulas foram escritas: a barreira do
Campo, a pedra do Campo. Com outro unicórnio numa pista comprada, a mesma
frase ensinaria outra coisa — e o ⚡, que depende de quem corre onde, apareceria
ou não sem razão aparente para quem está aprendendo.

A troca vale **só para a corrida**: o save não é tocado. Quem estava com a Lua
no Oceano a encontra intacta ao voltar, inclusive se fechar o jogo no meio da
aula ou sair pela pausa (`Game.applyForRun` troca sem gravar, ao contrário de
`setCharacter` e `setTrack`, que gravam a escolha da criança).

**Como se chega nele:** pelo botão **👆 Aprender**, na tela inicial, ao lado
do *Sobre*. Ele não é uma das brincadeiras do seletor — o seletor é onde se
escolhe *como brincar*, e a lição não é uma brincadeira, é o caminho até
elas. Por isso mora fora de `MODES`, como `TUTORIAL_MODE`.

E, na **primeira vez que o jogo abre**, ele é oferecido sozinho: logo depois
da história aparece a pergunta
*"Quer aprender a correr?"*, com duas saídas do mesmo peso — **👆 Vamos
aprender!** e **▶️ Já sei jogar**. Ninguém fica preso numa aula que não pediu.

A pergunta acontece uma vez só. Quem reabre o livro pelo 📖 mais tarde já
conhece o jogo e vai direto para o menu: o que distingue os dois casos é um
`primeiraVez` guardado *antes* de a história marcar `storySeen`
(`Game.showFirstScreen`), e não uma marca nova no save.

É uma corrida de verdade — o mesmo mundo, o mesmo
unicórnio, a mesma pista —, só que a pista **não é sorteada**: é uma lição de
19 aulas, uma coisa de cada vez, cada uma com a sua frase numa faixa no alto
da tela.

A ordem ensina na ordem em que se precisa: primeiro andar de lado, depois o
que dá para pegar, depois desviar, depois pular a barreira, depois **quando
não pular** (a cortina no alto), a chave mágica, e só então os power-ups — do mais simples de entender (🛡️ Escudo) ao mais
espetacular (🌈 Bomba, que fecha). O ⚡ RÁPIDO só entra na lição se o botão
existir naquela combinação de unicórnio e pista: ensinar um botão que não está
na tela seria pior do que não ensinar.

### A lição cobra

As aulas de **movimento** não passam sozinhas. Quando a aula pede um comando,
aparece a **seta do que fazer**, bem em cima do botão de toque a que ela se
refere — e o próprio botão acende e pulsa, para a criança não ter de traduzir
a seta da tela para o botão embaixo do polegar. No teclado a seta é a mesma.

- **Acertou o comando**: um som curto subindo (`sfx.correct`, criado para
  isto — a fanfarra de fase concluída diria "acabou", que é outra coisa) e a
  seta some.
- **Passou de verdade**: só quando a aula fecha é que vem o ✅ grande no meio
  da tela, e um punhado de **confete** colorido do meio para fora. Ele já
  saiu no toque, e dava para ver um certinho verde seguido, meio segundo
  depois, de um *"bateu, de novo"* — dois sinais opostos quase juntos. O som
  responde ao comando; o ✅ responde à aula. O confete vem em **toda** aula
  vencida, inclusive nas de só olhar.
- **Bateu**: nas aulas de desviar e de pular, **encostar no obstáculo
  reprova**. Não adianta ter apertado o botão certo se apertou na hora
  errada: a aula recomeça, com *"Bateu! Vamos de novo"*. (A trombada continua
  não custando vida — o modo é `friendly`.)
- **Não fez**: quando o que a aula soltou passa sem o movimento, a pista é
  limpa e **a mesma aula recomeça**. A partir da terceira tentativa o aviso
  deixa de ser incentivo e passa a ser instrução: em vez de *"Vamos tentar de
  novo"*, *"⬆️ Toque na seta de cima para pular"*.

São oito aulas que cobram: ir para a esquerda, ir para a direita, sair da
frente de um obstáculo (serve qualquer lado), pular por cima de um obstáculo,
pular a barreira que atravessa a pista, o **pulo duplo**, **ficar no chão** e
o **⚡ RÁPIDO**.

### A aula de ficar no chão

Vem logo depois das três aulas de pular, para ensinar o contrário: a
**cortina no alto** (ver *A cortina no alto*, em *Pular*) cobrindo as três
faixas, com um coração embaixo. Não há desvio — o único jeito de passar é
continuar correndo no chão.

Ela é a única aula **ao contrário** (`acao: 'chao'`, em `tutorial.js`): não
pede movimento nenhum, então já **nasce cumprida** e passa sozinha quando a
cortina passa. O que reprova é **bater** — pular embaixo dela. Em vez de a
seta pedir um botão, aparece um ⚠️ em cima do botão de pular, e o botão
**não** acende: é justamente o que não se deve tocar. Na terceira tentativa o
aviso vira *"⚠️ Não toque em ⬆️: fique no chão e passe por baixo"*.

Mudar de faixa só conta se o unicórnio **saiu do lugar** — bater na parede da
pista não é ter aprendido a trocar de faixa. E uma aula de pulo simples se dá
por satisfeita com um pulo duplo (quem pulou duas vezes pulou), mas o
contrário não: a aula do duplo só passa no segundo toque.

### Quanto vale o que se pega

Duas aulas seguidas dizem a conta inteira, que antes o jogo nunca explicava:

- *"💗 Coração vale 1 ponto — ⭐ estrela vale 5!"*, com os dois na pista ao
  mesmo tempo, para a diferença aparecer no HUD na hora.
- *"A cada 50 pontos eles viram uma chave 🔑"* — e aqui a aula **dispara a
  animação** dos corações se juntando e virando chave, a mesma que aparece
  na corrida de verdade. Esperar 50 pontos para vê-la levaria a lição
  inteira; o campo `mostra: 'chave'` da aula manda tocá-la na hora
  (`Game.showHeartsToKey`, separado do `rewardKey` justamente para poder ser
  usada sem creditar chave nenhuma).

### O pulo e o pulo duplo

São dois comandos, e o segundo é o único do jogo que **ninguém descobre
sozinho** — não se toca de novo no ar sem que alguém diga que dá. Por isso
cada um tem a sua aula, e cada uma mostra para que ele serve:

| | serve para | o que a aula põe na pista |
| --- | --- | --- |
| ⬆️ Pulo | passar por cima de **um** obstáculo | um obstáculo no meio |
| ⬆️⬆️ Pulo duplo | passar por **dois seguidos** | duas barreiras a 3 passos |

Os 3 passos foram **medidos, não calculados**. A primeira versão punha as
barreiras a 8, a partir de uma conta de tempo de voo — e a aula ficou
impossível: a conta esquecia que só se passa por cima com o unicórnio acima
de `y = 1.1`, e que a barreira tem profundidade. O tempo em que ele está
*alto o bastante* é bem menor que o tempo em que está no ar.

Varrendo vão × momento do primeiro pulo × momento do segundo, 20 combinações
de tempo por vão:

| vão entre as barreiras | combinações que passam |
| --- | --- |
| 2 passos | 13 de 20 |
| **3 passos** | **10 de 20** |
| 4 passos | 6 de 20 |
| 5 passos | 4 de 20 |
| 8 passos (a versão errada) | 0 de 20 |

A 3, metade dos tempos funciona — folga suficiente para quem tem quatro anos,
e ainda assim duas barreiras visivelmente separadas.

A seta também distingue os dois: o pulo duplo mostra **duas setas** na casa
do mesmo botão, porque é o mesmo botão tocado duas vezes.

### A aula do ⚡

Ela só passa quando a criança **liga** o RÁPIDO — desligar não ensina nada. E
a frase diz a regra que o botão não consegue dizer sozinho: *"Cada unicórnio
só acelera nas pistas dele"*. Sem isso, o botão que aparece aqui e some na
pista seguinte pareceria defeito.

O ⚡ não fica na fileira de botões de toque, e sim no canto do HUD — então
esta aula não tem seta embaixo: **o próprio botão acende**, com um anel rosa
em volta do dourado. Rosa porque quem está pedindo é a lição; o pulso dourado
que ele já tem quer dizer outra coisa ("dá para usar").

Embaixo da frase fica uma **bolinha por aula**: dourada a que já passou, rosa
a de agora, branca a que falta. Mesma linguagem das páginas do livro da
história.

Três coisas fazem a lição funcionar:

- **Ninguém perde.** O modo tem `friendly: true`: a trombada ainda pisca,
  sacode e joga a pedra para o alto, para a criança entender que bateu, mas
  não custa vida nem acaba a corrida (`Game.hit`).
- **O relógio é a própria pista.** A aula seguinte só nasce quando tudo o que
  a anterior soltou já passou pelo unicórnio. Assim nunca há duas coisas
  novas ao mesmo tempo, e a lição se ajusta sozinha a quem joga devagar. Quem
  faz tudo certo termina em ~80 s. Quem monta a pista é o `World`
  (`spawnLessonItems`); quem decide se a aula passou, repetiu ou acabou é o
  `Game` (`updateLesson`) — depende de a criança ter feito o movimento, que é
  assunto de jogo, não de cenário.
- **O que a aula ensina chega logo depois da frase.** O que a lição solta
  nasce a 38 passos, e não a 90 como o resto do jogo: mais longe, a criança
  lia a frase e esperava tempo demais até ver a coisa.

Os power-ups que precisam de algo para enfrentar trazem esse algo junto: o
Escudo vem seguido de três pedras, o Turbo de duas, a Bomba de três pedras
mais uma barreira — o `depois` de cada aula, que nasce meio passo atrás para
chegar depois do power-up, e não junto.

A lição **não entra nas estatísticas** nem mexe em recordes, e **não vira a
brincadeira escolhida**: ao terminar, o modo volta a ser o que estava
guardado. Sem isso o hub ficaria mostrando "Aprender" e o botão JOGAR
repetiria a aula. As aulas ficam em `src/game/tutorial.js`, em texto — acrescentar ou
trocar uma é editar a lista.

### Fases por pista

A tabela é uma só — a mesma curva de doze fases vale para todas as pistas —,
mas **o progresso é separado por pista**: o save guarda
`levels: { campo: { unlocked, done }, doces: {…} }`, e o título da grade diz
em qual pista você está. Trocar de pista leva a fase atual para a última
aberta daquela pista.

Isso encaixa com a loja: a criança termina as doze do Campo, compra os Doces
e ganha um caminho inteiro de novo. Um save do formato antigo (uma sequência
só, sem pista) é migrado para o Campo, que é a pista que vem liberada.

A tela das fases tem duas vistas, trocadas pelos botões **Trilha** e
**Grade** no alto (a escolha fica em `choices.vistaFases`, no save de cada
criança; a trilha é a que vem de começo). A grade é a de sempre, quatro por
fileira. A trilha (`Game.trilhaDasFases`) é um caminho que serpenteia de cima
para baixo, da fase 1 até a bandeira 🏁: o trecho já andado fica pontilhado
de rosa, as fases feitas ficam douradas com estrela, as trancadas com
cadeado, e o retrato do unicórnio da criança (com os enfeites) fica parado em
cima da fase da vez — a próxima a abrir —, olhando para onde vai. A tela
abre rolada até ele, e tocar nele ou na bolinha começa a fase.

O **▶️ Próxima fase** do fim de uma fase passa pela trilha (mesmo para quem
escolheu a grade): ela abre com o unicórnio na fase que acabou de vencer,
ele anda pulando pela curva da estrada até a próxima
(`Game.caminharNaTrilha`, a mesma Bézier do SVG) e a fase começa sozinha
quando ele chega. Tocar numa fase no meio do caminho joga na hora.

O fundo da trilha é a própria pista: o céu e o chão nas cores dela, a
estrada na cor do caminho e do meio-fio, e o cenário com **os modelos 3D da
pista** (`Game.cenarioDaTrilha`). Os enfeites da beira (`decorations`) e os
obstáculos (`obstacles`) são fotografados uma vez cada, como as figurinhas
(`getModelPhotos`, em `portraits.js`), e espalhados dos dois lados do
caminho. Os bichinhos (`ambience`) viram uma tira de seis quadros tirada do
próprio `animateAmbience` da corrida (`getAmbiencePhotos`): a asa da
borboleta e do passarinho, o rabo do peixe e o pisca do vagalume batem de
verdade, e o CSS faz cada um voar, cair (neve, chuva, folha, confete), subir
(bolha, faísca, fumaça, nota) ou andar (formiga). As fotos vão uma vez só,
em variáveis CSS no quadro da trilha (`--m-<nome>`), e cada peça aponta para
a sua. Pista nova não precisa de nada a mais: a trilha usa as listas que ela
já tem em `tracks.js`.

A tabela das doze fases fica em `src/game/levels.js` — uma linha por fase, com
quantas chaves ela pede, a velocidade, o intervalo entre as linhas de itens, a
chance de sair obstáculo, a chance de sair barreira (`barrierChance`, zero
nas duas primeiras) e o espaçamento das chaves (`keyGap` é o mínimo de
linhas entre uma chave e a próxima; `keyChance`, a chance depois disso).
Mexer numa fase é mexer numa linha; o `npm run check` simula cada fase até
completar a meta e confere que ela fica mais difícil que a anterior, que as
chaves não ficam grudadas e que a fase inteira cabe num tempo razoável.

### Terminar uma fase: comemoração, resumo, botões

O fim de toda fase vem em três tempos (`Game.festejar`, com os números em
`FESTA`, no começo de `Game.js`):

1. **A comemoração, 3 s sem cartão nenhum.** A pista para, a câmera chega
   perto e o unicórnio pula e gira no meio dela, debaixo de uma **chuva de
   confete** que cai do alto da tela inteira (`ui.chuvaDeConfete`, com
   papelzinho e fitas balançando; o papel cai atrás do cartão, para não
   tampar os números, e some para quem prefere menos movimento). O Enter não
   aperta nada nesse meio-tempo, e começar outra corrida ou sair (tudo
   passa por `reset`) cancela o cartão que viria.
2. **O resumo da corrida** (`Game.resumoDaCorrida`): os corações, as chaves
   e o **tempo** daquela corrida, em três quadrinhos que entram um de cada
   vez. O tempo é `tempoCorrida`, que só anda com a corrida rodando: a
   contagem da largada e a pausa não contam.
3. **Os botões, 2 s depois do resumo.** Até lá ficam invisíveis e o Enter
   também não os aperta (`esperaBotoes`, em `ui.showOverlay`), para a
   criança olhar os números antes de sair tocando em "Próxima fase".

O cartão da última fase da pista (ver abaixo) segue os mesmos três tempos,
com o resumo antes da chuva de chaves.

### Vencer uma pista

Terminar a décima segunda fase de uma pista é o único troféu do jogo que não
é por pontuação, e sim por terminar tudo — e ganha um tratamento à parte de
qualquer outra fase (`Game.trackComplete`, chamado por `levelComplete` no
lugar do cartão de sempre):

- um **cartão diferente**, com borda de arco-íris e um brilho dourado que
  respira (`.card.vitoria`, em `style.css`) — a mesma linguagem de cor do
  recorde e da barra de carregamento, só que na moldura inteira;
- uma **música própria**, a "Fanfarra da vitória" (`THEMES.vitoria`, em
  `music.js`) — mais rápida e mais brilhante que qualquer tema de pista, para
  não parecer só mais uma fase. Toca por cima do som de sempre (`sfx.win()`)
  e some sozinha assim que uma corrida nova começa, do jeito que qualquer
  outra troca de tema já funciona;
- um **presente de 10 chaves mágicas**, além das que a fase já dava, creditado
  antes do cartão aparecer — quem olha para a carteira no topo já vê o número
  novo, e uma **chuva de dez chavinhas** cai por cima do cartão para ninguém
  duvidar de onde vieram (`Game.chuvaDeChaves`, `.chaves-presente` no CSS) —
  cada uma com sua posição e seu atraso, então não parecem uma fileira
  certinha. É decoração pura (`pointer-events: none`) e some sozinha ao
  acabar; some de vez, sem cair, para quem prefere menos movimento
  (`prefers-reduced-motion`). **Só na primeira vez**: `levelComplete` guarda,
  antes de marcar a fase 12 como feita, se a pista já não estava com todas
  as doze — repetir a última fase (o "🔁 Jogar de novo" desta mesma tela)
  continua abrindo o cartão de vitória, com a fanfarra e tudo, mas sem a
  chuva de chaves nem o crédito na carteira, e o texto vira "terminou de
  novo!" em vez de prometer um presente que não vem. Sem essa guarda dava
  para juntar 10 chaves de graça só repetindo uma fase;
- um **baú arco-íris** (ver [Missão do dia e baú arco-íris](#missão-do-dia-e-baú-arco-íris)),
  junto com as chaves e com a mesma guarda de "só na primeira vez". O botão
  grande do cartão passa a ser "🌈 Abrir o baú";
- um **"parabéns" falado** (`speak`, respeitando a voz ligada ou não, como
  todo o resto), para quem ainda não lê saber que venceu a pista sem precisar
  decifrar o texto;
- e, no lugar de "Escolher fase" como botão principal, um **"🌈 Escolher
  outra pista"** enorme — o convite natural depois de terminar uma é ir para
  a próxima. Repetir a última fase ou escolher outra fase da mesma pista
  continuam disponíveis, só que em segundo plano.

## Pular

O pulo é **duplo**: o primeiro sai do chão e o segundo é no ar mesmo — a asa
bate de novo. O segundo impulso é um tiquinho menor que o primeiro (8,6
contra 10), para ganhar altura sem virar voo, e vem com uma **cambalhota**
completa, que é o aviso visual de que a segunda chance foi usada. Sozinho, um
pulo sobe 2,0; com o duplo, 3,3. O contador zera ao encostar no chão, então
não dá para subir indefinidamente.

### As barreiras

Fora os obstáculos de uma faixa só, existem as **barreiras**: elas atravessam
as três pistas de ponta a ponta, então não tem para onde desviar — ou pula,
ou bate. Cada pista tem a sua (trave de madeira com flores no campo, balas no
mundo dos doces, cristais acesos na noite…), e todas seguem o mesmo desenho:

- uma **faixa colorida no chão com setas**, que entra na tela *antes* da
  trave e avisa o que vem — em cor saturada, porque o chão de todas as pistas
  é claro e um tom pastel simplesmente some;
- a trave em si, com **90 cm de altura** contra o 1,1 que a colisão libera no
  pulo: quem pula passa com folga visível;
- um **coração flutuando** na altura do salto, logo acima dela — pular rende
  prêmio, não só sobrevivência.

Elas são raras de propósito: nunca vêm coladas (no mínimo 8 linhas entre uma
e a próxima) e a primeira só aparece depois de 15 linhas, para ninguém levar
barreira nos primeiros segundos. No modo **Livre não existem** — lá não há
obstáculo nenhum — e nas **fases 1 e 2 também não**: essas são onde a criança
aprende a desviar, e pular vem depois. Os números ficam em `BARRIER`, em
`src/game/config.js`, e a chance por fase na coluna `barrierChance` de
`src/game/levels.js`.

### A cortina no alto

O contrário da barreira: uma **cortina pendurada numa trave alta**, que se
passa **por baixo**, correndo no chão — quem pula encosta o chifre nela e
bate. É o que ensina a outra metade do "quando pular": às vezes o certo é
ficar no chão. Cada pista tem a sua (`createOverhead`, em
`src/models/scenery.js`): **folhas** penduradas num tronco no Campo, Frutas,
Selva, Outono, Bruma e Oceano; **pingentes** de gelo ou de pedra na Geada,
Caverna e Vulcão; **lanternas** de papel acesas no Vilarejo, Noite, Parque e
Espaço; e **bandeirolas** de festa nas outras.

Ela cobre **duas ou três pistas** de uma vez. Era de uma pista só, e aí
bastava desviar para o lado: virava mais um obstáculo de desviar, e o "fica
no chão" quase nunca era a resposta. Agora:

- a de **três pistas** fecha a pista inteira — não há desvio, só passar por
  baixo (é também a da aula de "não pule", no modo Aprender);
- a de **duas** deixa uma faixa livre, e a criança escolhe entre desviar e
  passar por baixo.

Os postes ficam só nas pontas, na divisa de fora das faixas cobertas, para
nada atrapalhar quem troca de faixa por baixo; a trave, a corda e o que
pendura dela crescem com a largura. Nada desce abaixo de `ALTO_LIVRE`
(2,85 — acima do chifre do unicórnio mais alto), e a colisão vale na largura
inteira (`userData.halfWidth`, como a barreira), a partir de um pulinho de
`ALTO_BATE`. Embaixo dela nascem **corações** na altura de quem passa
correndo — o prêmio de ficar no chão.

A exceção é a **🪶 Pena Mágica**: o super pulo dela sobe ~5,4, e com os
cascos acima da trave (`ALTO_POR_CIMA`, 4,0) o unicórnio passa **por cima**
da cortina. Pular e ficar no meio dela ainda bate. Só a Pena faz isso — o
pulo duplo de quem já pula alto (o Limão) não, senão viraria atalho para a
lição de ficar no chão.

Como a barreira, ela toma a linha inteira: nada de obstáculo de chão junto,
e nunca vem colada nela — no mínimo 4 linhas entre uma cortina e a próxima
cortina ou barreira (`OVERHEAD`, em `src/game/config.js`, onde fica também a
chance de ela fechar as três pistas, 40%). A chance de uma linha ser cortina
é o `overheadChance` de cada velocidade do Desafio (8%, 15%, 22%) e, nas
Fases, uma rampa que começa na fase 4 (`levels.js`). A página `/modelos`
mostra as duas larguras de cada pista.

#### As três de fim de lista

| | Pista | O que tem |
| --- | --- | --- |
| ⚡ | **Tempestade** | Céu de chumbo, chuva caindo de verdade, poças refletindo, moinhos e para-raios com a ponta acesa. O **vento empurra de lado** e troca de direção, e a cada 2,5–7,5 s cai um **raio**: um risco quebrado que aparece num ponto qualquer do céu e pisca duas vezes, o **clarão** que acende a cena inteira e o **trovão**. |
| 🌫️ | **Bruma** | Névoa fechada: sem chão longe, sem serra, sem nuvem — árvores fantasmas, lampiões flutuando e pedras cobertas de musgo pálido aparecem **na hora**. A névoa fecha em 14 e engole tudo em 34, contra os 38–108 das outras. |
| 💎 | **Caverna** | Subterrâneo roxo escuro: veios de cristal acesos, estalagmites e poças que brilham. O **unicórnio acende**, como na Noite. |

## Pistas que mudam a corrida

Três pistas não mudam só a cor — mudam como se joga, e o campo que faz isso
mora na própria pista, em `src/game/tracks.js`:

| Pista | Campo | O que muda |
| --- | --- | --- |
| 🐠 Oceano | `helmet` | o unicórnio ganha uma bolha de ar na cabeça |
| 🌙 Noite / 🚀 Espaço | `glow` | o unicórnio acende e ganha um halo suave |
| ❄️ Geada | `laneGrip: 0.45` | chão escorregadio: a troca de faixa leva **2,4× mais quadros** para pegar |
| 🏖️ Praia | `shore` | um lado vira areia e o outro água, cada um com o seu conjunto de enfeites, mais as cristas de onda animadas |
| 🐠 Oceano · 🚀 Espaço | `cloud: null` | pista sem céu não constrói nuvem nenhuma |
| 🚀 Espaço | `ground: null` · `mountains: null` | sem chão e sem horizonte: a pista flutua no vazio |
| 🌫️ Bruma | `fog: { near: 14, far: 34 }` | a névoa mais curta do jogo: o obstáculo **aparece** em vez de se anunciar |
| ⚡ Tempestade | `sideWind: 1.5` · `lightning: true` | o vento empurra de lado e troca de direção; relâmpagos levam o sol de 1,0 a **3,1** por meio segundo |
| 🎪 Parque | `obstacleChance: 0.58` · `spawnInterval: 0.5` | fila apertada: desviar sem parar |
| 🎩 Vilarejo | `obstacleChance: 0.14` · `barrierChance: 0` | pista mansa, a de aprender |
| 💎 Caverna | `glow` | o unicórnio acende no escuro |
| 🚀 Espaço | `gravity: 0.55` | gravidade baixa: o mesmo pulo sobe **1,85×** e desce devagar |

Uma pista sem esses campos se comporta do jeito normal, então acrescentar
uma nova continua sendo só uma entrada na tabela.

## Power-ups

De vez em quando aparece um item especial na pista (sempre numa faixa livre,
com uma argolinha girando em volta):

| | Power-up | O que faz |
| --- | --- | --- |
| 🛡️ | **Escudo** | 8 segundos atravessando obstáculos sem perder vida. O unicórnio ganha uma **bolha de energia** em volta, com uma redinha brilhando. |
| 🪶 | **Pena Mágica** | 8 segundos com o pulo **mais alto e mais longo**: o impulso sobe 40% (a altura vai com o quadrado da velocidade, então já quase dobra) e a gravidade cai 25% enquanto dura, então o unicórnio também **demora bem mais para voltar ao chão** — medido em jogo, cerca de **2,7× mais alto e 2× mais tempo no ar**. As **asas batem quase o dobro mais rápido**, **crescem um pouco** e **mudam de cor para o violeta da pena**, acendendo — o aviso, no próprio personagem, de que o próximo pulo vai ser assim. |
| 🧲 | **Ímã** | 8 segundos puxando os corações e estrelas por perto. Três **argolas rosa** giram em volta do unicórnio. |
| ⚡ | **Turbo** | 5 segundos de super velocidade: o unicórnio **decola e passa voando por cima dos obstáculos**, com **anéis dourados** escapando para trás e a câmera abrindo um pouco. Ao acabar, ele pousa sozinho. |
| ✖️ | **Dobro** | 8 segundos em que cada **coração e estrela vale o dobro** (pontos, corações da carteira e o caminho até a chave) — e, na pista, **eles crescem para o dobro do tamanho**, para a criança ver o que está valendo mais. Vale por cima da Pipoca e da Estrela. Quem tinha subido o nível do antigo 🐢 Desacelerador (que o Dobro substituiu) mantém o nível. |
| 💖 | **Vida extra** | Devolve uma vida na hora (se já estiver com as três, vira 100 pontos), com um **estouro de anéis rosa**. |
| 🌈 | **Bomba Arco-Íris** | Uma bola listrada de arco-íris com pavio aceso. Ao pegar, **desintegra todos os obstáculos da pista à frente**. É o mais raro de todos. |

No **modo Livre** só nascem o **Ímã**, o **Turbo**, a **Pena Mágica** e o
**Dobro**. Os outros três dependem de coisas que aquele modo não tem: o Escudo e a Bomba
precisam de obstáculo (um escudo numa pista sem nada para atravessar é uma
promessa vazia), e a vida extra precisa de vidas. Cada power-up diz do que
depende, no próprio `powerups.js` (`needsObstacles`, `needsLives`), em vez de
a regra do sorteio carregar uma lista de exceções.

Enquanto está valendo, o power-up aparece no alto da tela com uma barrinha do
tempo que falta — e o efeito no personagem **pisca no último segundo**,
avisando que vai acabar. Os números (duração, velocidade do turbo) ficam em
`src/models/powerups.js`, junto com o modelo 3D de cada um.

A barrinha mede o tempo que falta contra `Game.powerDurations` — o quanto
aquele power-up durava **no total**, guardado no instante em que ligou —, e
não contra o `duration` de tabela. Os dois só coincidem para quem nunca
evoluiu nada e não é o Sol (`powerTime`): fora daí, o power-up dura mais que
o `duration` de tabela, e medir contra ele fazia a barra nascer em mais de
100% — travada no cheio até o tempo que sobrava cair dentro do `duration` de
tabela, e só então "destravar" e começar a andar. A Chiclete, com o escudo
inicial de 20 s contra um `duration` de 8, é o caso mais visível: a barra
ficava parada nos primeiros 12 segundos inteiros.

O cartãozinho do power-up nasce uma vez só: `Ui.setPowers` roda a cada
quadro enquanto o poder dura (é ela que anda a barrinha), mas só cria o
elemento na primeira vez — depois só muda a largura da barra no que já
existe. Recriar tudo a cada quadro, como era antes, reiniciava a animação de
entrada antes dela terminar, e o cartão parecia tremer o tempo todo em que o
poder valia.

### Evoluir com chaves

Depois que já se tem todos os unicórnios e todas as pistas, as chaves
continuam nascendo — e é para isto que elas servem então. Cada power-up tem
um **nível** próprio, guardado no save (`powerLevels`), que se compra com
chaves na tela **⬆️ Poderes**, no hub (ao lado de *Estatísticas* — gastar
chave é brincadeira da criança, então não fica atrás da coroa, como o
idioma ou a voz). Não tem teto: sempre existe o próximo nível, custando um
pouco mais.

Por padrão, cada nível soma **5%** ao tempo de ativação padrão — sempre do
tempo **original**, nunca do que o nível anterior já tinha somado: o nível 5
do Escudo dura 25% mais (8 s viram 10 s), não os quase 28% que dariam 5%
compostos nível sobre nível. É devagar de propósito: o sistema não tem teto
(ver acima), então um ritmo mais lento é o que deixa cada nível continuar
parecendo um reforço, em vez de um pulo grande logo nos primeiros — e é para
sempre existir um próximo que valha a pena, mesmo depois de muitos. A
**Bomba Arco-Íris** não dura (o efeito é na hora): o nível soma linhas
livres de obstáculo pista adentro em vez de tempo (ver abaixo), do mesmo
jeito reto — linha por nível, sem compor.

Na tela, porém, ninguém vê "5%": vê **"dura 10s"**, ou **"+12 linhas
limpas"** na Bomba (nível 4, a 3 linhas por nível — `graceRowsPerLevel`, que
não depende do `POWER_LEVEL_PERCENT` dos outros). Uma criança sente segundos
de corrida, não porcentagem — uma conta que ela ainda não faz.

A **Vida extra** fica de fora — ela não dura (o efeito também é na hora), e
não tem um "mais forte" que não distorça o jogo: devolve uma vida, ou vira
100 pontos se já estiver com tudo cheio, do mesmo jeito sempre.

O custo cresce devagar no começo e vai dobrando a cada uns três níveis:

| Nível | Custa | Total até ali |
| --- | --- | --- |
| 1 | 🔑 6 | 6 |
| 2 | 🔑 8 | 14 |
| 5 | 🔑 16 | 53 |
| 10 | 🔑 55 | 232 |

232 chaves só para o décimo nível de **um** power-up, dos cinco que evoluem
— de propósito: é a única coisa no jogo sem fim, para quem já conquistou
tudo o mais. Os números ficam em `POWER_LEVEL_PERCENT` e `powerLevelCost`,
em `src/models/powerups.js`; a tela é a aba Poderes da loja (`Game.showLoja`).

### A Bomba Arco-Íris

Ela limpa a pista inteira, então é a menos comum: cada power-up tem um
`weight` no sorteio (ver `World.rollPowerup`), os outros valem 1 e ela vale
**0,45** — uma bomba a cada dez power-ups.

**Menos no Desafio 🐢 Devagarinho**, onde ela sai com a mesma frequência que
os outros: é a velocidade em que a criança está aprendendo, e ver a pista
limpar é a melhor parte. Quem faz isso é o `powerWeights` da velocidade
(`DIFFICULTIES.facil`, em `src/game/config.js`), que sobrescreve o peso de um
power-up sem mexer na regra do sorteio. Sorteando 60 mil vezes:

| | bomba | cada um dos outros |
| --- | --- | --- |
| 🐢 Devagarinho | 20% | ~20% |
| 🌞 Normal · ⚡ Voando · 🗺️ Fases | 10% | ~22% |

O que acontece ao pegar:

1. A tela clareia num **arco-íris que abre do meio para fora**, e a câmera
   dá uma sacudida.
2. Uma **cortina de faixas coloridas** nasce *atrás* do unicórnio, na altura
   da câmera — a primeira coisa que a criança vê é ela passando por cima —,
   e sai varrendo a pista para a frente a 55 passos por segundo, bem mais
   rápido do que se corre.
3. Cada obstáculo que a cortina alcança **desmancha**: estoura em faíscas na
   cor dele mais um punhado de arco-íris, e some girando, encolhendo e
   subindo em meio segundo. Vale também para as **barreiras** que atravessam
   as três pistas, que são o que mais atrapalha.
4. A cortina segue até o fim da pista visível e some.

No nível de evolução (ver *Evoluir com chaves*, acima), a onda em si não
fica mais comprida — ela já cobre tudo o que já está visível. O que o nível
soma é o que vem **depois**: por `graceRowsPerLevel × nível` linhas (3 por
nível), o trecho que ainda vai nascer continua sem obstáculo, como se o
rastro mágico continuasse pista adentro — o nível 5 deixa 15 linhas extras
limpas depois da varredura. Quem decide isso é o `World.spawnRow`, e não a
onda: ela some do jeito de sempre, só a pista que nasce depois é que muda.

Nada do que a onda alcançou machuca mais: o obstáculo que está desmanchando
sai da conta de colisão no mesmo instante em que é marcado. E, como a onda
nasce **atrás** do unicórnio e leva um instante para cobrir o que está bem na
frente dele, pegar a bomba dá 0,6 s de carência — sem isso, um obstáculo
colado ainda batia no intervalo entre pegar a bomba e a onda chegar nele.

Duas coisas que precisaram de conserto no caminho, e o motivo de estarem
como estão:

- A cortina começou com **mistura aditiva** e um halo por trás. Contra o céu
  claro do jogo tudo somava até o branco: virava um domo leitoso e as cores
  sumiam. Agora são faixas translúcidas normais, com uma borda branca na
  frente.
- Ela também nascia **à frente** do unicórnio. Como corre a 55 passos por
  segundo, saía do campo próximo em dois quadros e virava um risquinho no
  horizonte. Nascendo atrás, atravessa a tela inteira antes de ir embora.

Não há fanfarra de vitória aqui de propósito: aquele som é o de fase
concluída, e ouvi-lo no meio da corrida faria a criança achar que acabou. O
estouro visual já é o "uau".

## Enfeites

A bolha **🎀 Loja**, no lobby, abre a loja, com três abas: **🎀 Enfeites**,
**⬆️ Poderes** (evoluir power-ups, com chaves; `Game.htmlDosPoderes`) e
**🔄 Trocar** (50 💗 = 1 chave, 500 💗 = 1 baú; regras em `src/game/troca.js`).

**💗 Mais uma chance**: ao perder uma corrida (ou fase) com 300 💗 na carteira, o fim de jogo oferece continuar de onde parou — 3 vidas, escudo de 8 s e a contagem 3, 2, 1. Uma por corrida; regras em `src/game/chance.js`.
A aba de enfeites é a tela de enfeitar o unicórnio
escolhido: a grade embaixo e o próprio unicórnio 3D em cima, girando. Cada
toque num enfeite que já é seu veste ou tira na hora, e a criança vê o
resultado nele, não num ícone.

**Comprar pergunta antes.** Os corações custam muitas corridas para juntar,
e um toque sem querer na grade — que rola com o mesmo dedo — gastava tudo
de uma vez, sem volta. Agora o toque num enfeite que dá para comprar abre a
confirmação (`Game.confirmarEnfeite`): o enfeite já aparece **vestido** no
unicórnio do palco enquanto a criança decide (o mesmo provador da ficha dos
unicórnios), com a pergunta "Tem certeza que quer gastar 💗 60 corações
para comprar este enfeite?" e quantos corações ela tem. **💗 Sim, gastar 60**
compra e já deixa vestido; **Agora não** tira e volta para a grade no mesmo lugar.
Quando faltam corações, o toque chacoalha o enfeite e diz quantos faltam.

**A tela não pode pesar no celular.** São mais de cem cartões com foto, e
dois jeitos de travar foram tirados:

- as miniaturas não são mais tiradas todas antes de a tela abrir (levava
  alguns segundos no celular). A tela abre com os cartões vazios e pede as
  fotos a uma fila (ver "Fotos dos modelos", abaixo), que as entrega aos
  poucos, na ordem da grade;
- vestir ou tirar não refaz mais a tela: só troca qual cartão está aceso
  (`Game.marcarEnfeitesVestidos`). Refazer a grade a cada toque fazia o
  celular decodificar todas as fotos de novo.

São cinquenta e quatro, em sete **vagas**: um por vaga, como vestir boneca. A
coroa tira a cartola, mas fica junto dos óculos, do colar, das asas, das
patas, da cauda e do chifre.

| Vaga | Enfeites (preço em 💗) |
| --- | --- |
| cabeça | 🎀 Laço 60 · 🪶 Pena no cabelo 70 · 🌸 Coroa de flores 100 · 🧢 Boné 120 · 🧶 Gorro de lã 130 · 🎉 Chapéu de festa 140 · 👒 Chapéu de palha 150 · 🎧 Fones de ouvido 160 · 🍄 Chapéu de cogumelo 170 · 🎓 Capelo de formatura 180 · 🤠 Chapéu de caubói 200 · 🎩 Cartola 250 · 👑 Coroa 400 · 🎅 Gorro de Papai Noel 200 · 🦌 Chifres de rena 250 · 🧙 Chapéu de bruxa 220 · 😺 Orelhas de gatinho 160 |
| rosto | 😊 Bochechas coradas 80 · 🍒 Brincos de cereja 90 · 🤡 Nariz de palhaço 90 · 💍 Brincos de argola 100 · 👓 Óculos de leitura 110 · 🥸 Bigode 110 · 🕶️ Óculos escuros 120 · 💕 Brincos de coração 120 · 🥽 Óculos de natação 130 · 🧐 Monóculo 150 · 🫧 Bola de chiclete 150 · 😍 Óculos de coração 180 · 🤩 Óculos de estrela 190 · 🤖 Óculos futurista 260 · 🎭 Máscara de fantasia 160 · 😽 Bigodes e nariz de gatinho 110 |
| pescoço | 🦋 Gravatinha 80 · 👔 Gravata 130 · 🌺 Colar havaiano 140 · 📿 Colar de pérolas 150 · 🧣 Cachecol 150 · 🎪 Gola de palhaço 160 · 🔮 Colar de cristal 170 · 🏅 Medalha 200 · 📷 Câmera fotográfica 210 · 🔑 Colar da chave mágica 230 · 🎄 Guirlanda 180 · 🎃 Colar de abóboras 190 · 🐈 Coleira de gatinho 140 |
| asas | 🦇 Asas de morcego 180 · 🦋 Asas de borboleta 220 · 🍭 Asas de doce 230 · ☁️ Asas de nuvem 240 · 🧊 Asas de gelo 260 · 🌈 Asas de arco-íris 280 · ⭐ Asas de estrela 290 · 🛡️ Asas de ferro 300 · 🔥 Asas de fogo 320 · 🐉 Asas de dragão 340 · 🦎 Asas camaleão 340 · 🫧 Asas invisíveis 350 |
| patas | 🌼 Tornozeleira de flores 90 · 🩴 Chinelos 90 · 🐚 Pulseiras de concha 100 · 🧦 Polainas 120 · 🌟 Tornozeleira de estrelinhas 130 · 🐰 Pantufas de coelhinho 150 · 🔔 Sininhos 150 · 👢 Galochas 140 · 🩰 Sapatilhas de balé 150 · 👟 Tênis 160 · 🍓 Sapatinhos de morango 160 · ☁️ Botinhas de nuvem 170 · 🪽 Asinhas nos pés 210 · 🛼 Patins 220 · 🕷️ Aranhinhas 140 · 🐾 Patas de gatinho 150 |
| cauda | 🌺 Flor na cauda 90 · 💖 Coração na cauda 100 · ⭐ Estrela na cauda 110 · 🎈 Balão na cauda 120 · 🎁 Laço de presente 130 · 🦊 Cauda de raposa 240 · 🦁 Cauda de leão 250 · 🪢 Cauda trançada 260 · 🦚 Cauda de pavão 320 · 🔥 Cauda de fogo 340 · 🦎 Cauda camaleão 330 · 🐱 Cauda de gatinho 200 · 🎊 Cauda de serpentina 220 · 🐿️ Cauda de esquilo 240 · ☁️ Cauda de nuvem 260 · 🐉 Cauda de dragão 290 · 🐠 Cauda de sereia 310 · ☄️ Cauda de cometa 350 · 👻 Fantasminha na cauda 170 |
| chifre | 🌈 Chifre arco-íris 220 · 💎 Chifre de cristal 260 · ✨ Chifre de ouro 300 · 🌙 Chifre de noite estrelada 200 · 🧊 Chifre de gelo 240 · 🔥 Chifre de fogo 280 · 🥕 Chifre de cenoura 140 · ✏️ Chifre de lápis 160 · 🌵 Chifre de cacto 170 · 🕯️ Chifre de vela de aniversário 190 · 🍦 Chifre de sorvete 210 · ⚡ Chifre de raio 250 · 🫥 Chifre invisível 350 · 🦎 Chifre camaleão 300 · 🍭 Chifre de bengala doce 180 · 🍬 Chifre de bala de milho 200 |

- **Patas e cauda** são o que a câmera da corrida mais vê, de trás. Os das
  patas vão nas quatro pernas, logo acima do casco (presos ao joelho, então
  dobram junto no galope); os da cauda, na raiz do rabo, virados para trás.
- **Sapatos** (tênis, galochas, sapatilhas, patins) calçam o casco por fora:
  cano, biqueira para a frente e sola (`sapato`, em `accessories.js`, que
  sabe onde o casco fica em cada perna). As galochas têm cano alto, as
  sapatilhas fitas cruzando a canela, e os patins quatro rodinhas e freio.
- **Caudas de enfeite** (raposa, leão, trançada, pavão, fogo) trocam o rabo
  inteiro, como as asas: o enfeite devolve `rabo`, as mechas de verdade
  somem e a cauda nova entra no mesmo grupo do rabo, balançando com ele.
  Cada uma se anima sozinha (`userData.animar`, chamado por
  `animateUnicorn` a cada quadro):
  - **fogo**: labaredas compridas em três planos em volta do rabo (tem
    volume de chama de trás, de lado e de cima), outras três mais curtas
    entre elas, duas lambidas saindo pelos lados e algumas faíscas. Cada
    labareda é uma **língua de fogo** de `fogo.js`: miolo claro (branco,
    amarelo) e borda quente (laranja, vermelho), esquentando da raiz para
    a ponta, com a borda ondulada. A forma é desenhada **uma vez só**; o
    tremular vem do giro e da escala da peça em volta da raiz (estica,
    encolhe, lambe de um lado para o outro), cada língua no seu compasso.
    Antes cada língua refazia os vértices a cada quadro e reenviava tudo
    para a placa de vídeo — ~50 envios por quadro com o conjunto inteiro,
    pesado demais no celular. Tudo sem sombra e sem a luz das pistas
    escuras (`ownGlow`): fogo brilha, não escurece. É um **conjunto**: as
    **asas de fogo** (estilo de asa `fogo`, ver `asaDeFogo`) são um leque de
    cinco labaredas e duas curtas claras na raiz, e o **chifre de fogo**
    (`chifreDeFogo`) é um feixe das mesmas línguas em pé, em planos
    cruzados, tremulando (`head.userData.animarChifre`);
  - **leão**: a corda cor de areia com o tufo escuro na ponta, chicoteando;
  - **trançada**: três mechas cruzadas nas **cores da crina de quem veste**,
    com elástico e lacinho no fim;
  - **raposa**: fofa, laranja com a ponta branca, ondulando;
  - **pavão**: o leque de penas com olhos abre em pé atrás do unicórnio;
  - **camaleão**: cinco mechas em leque que **vão trocando de cor**, devagar,
    pelo arco-íris. É um conjunto com o **chifre camaleão** (seis gomos
    empilhados) e as **asas camaleão** (`camaleao: true` na asa): todos usam
    `src/models/camaleao.js`, que gira a matiz de cada peça com uma `fase`
    um pouco diferente da vizinha — é isso que faz a cor *correr* pelo
    chifre, pelas penas e pelas mechas, em vez de piscar tudo junto.
    Uma volta inteira leva 12 s. As peças são `ownGlow`;
  - **sereia** (corpo de escamas com cinto de pérolas e a barbatana lilás
    de duas pontas, aberta para trás), **dragão** (espinhos amarelos nas
    costas e ponta de lança) e **nuvem** (tufos brancos, arco-íris e
    gotas de chuva pingando) ondulam a partir de bolotas ao longo de um
    caminho (`bolotasAoLongo`);
  - **gatinho** (laranja tigrada, subindo em ponto de interrogação, com laço e
    sininho) e **esquilo** (enorme e fofa, colada às costas, com a
    sacudida de esquilo a cada 2,5 s) **sobem** em vez de cair: montam num
    grupo `emPe()`, que desfaz a inclinação de -0,72 do rabo;
  - **serpentina**: seis fitas de papel de festa num nó dourado. Cada fita
    é uma tira cujos vértices se movem a cada quadro (ondulam e torcem);
  - **cometa**: a estrela dourada acesa na raiz e o rastro de três véus
    (amarelo, rosa e lilás) com estrelinhas correndo por ele. Tudo
    `ownGlow`.
  - A **cauda de gatinho** começou como um tubo liso e fino de listras, e
    lia como rabo de **rato**: o que faz o rabo ser de gato é o pelo. Agora
    é uma fila de bolotas facetadas como a do esquilo, grossa do começo ao
    fim e de ponta branca redonda (rabo de rato afina até virar um fio), e
    a onda do abano corre da raiz para a ponta.
- **Conjunto gatinho**: a cauda ganhou companhia, uma peça por vaga, no
  mesmo laranja tigrado com o rosa do laço — 😺 **orelhas** (tiara rosa),
  😽 **bigodes e nariz** (narizinho rosa de triângulo, almofadinhas brancas
  e três bigodes de cada lado, compridos o bastante para passar da
  silhueta e aparecer de trás), 🐈 **coleira** (couro rosa de bolinhas,
  fivela, sininho grande e plaquinha de peixe) e 🐾 **patas** (luvinhas
  brancas de punho tigrado, dedinhos na frente e, atrás, a almofada e os
  quatro feijõezinhos rosa — a foto da loja é tirada de trás, por eles).
  As **orelhas trocam as do unicórnio**, como o chifre: o enfeite devolve
  `orelha(lado)`, as dele somem e as de gato entram no mesmo lugar,
  mexendo junto (`ear.userData.troca`, em `animateUnicorn`). Por cima
  das dele seriam quatro orelhas e um chifre na mesma cabeça.
- **Chifres** trocam o chifre do unicórnio: a peça é montada nas medidas
  do chifre de quem veste (o da Lulu é curtinho, o do Brasa comprido), no
  mesmo lugar, e o original fica escondido enquanto ela estiver vestida.
- **Asas** também trocam, e por inteiro: em vez de uma peça por cima, as
  duas asas do unicórnio são montadas de novo com as do enfeite
  (`trocarAsas`, em `unicorn.js`) e, ao tirar, voltam as dele. O enfeite
  diz a asa no mesmo formato da de um personagem (`{ style, colors, scale }`)
  e pode trazer mais três coisas:
  - `material` — o que muda em cada pena: a transparência das **invisíveis**
    (quase sumidas, sem sombra no chão) e das **de gelo**;
  - `brilho` — a asa acende na própria cor (**fogo**, **estrela**, um pouco
    as invisíveis e as de gelo), e a luz das pistas escuras não mexe nela
    (`ownGlow`, em `Game.applyTrackGlow`);
  - `ponta` — algo na ponta de cada pena: a **estrelinha** acesa das asas de
    estrela ou a **garra** do dedo das asas de dragão.

  Dois formatos de asa existem só para enfeite: `butterfly` (dois lobos
  redondos de cada lado) e `dragon` (a membrana do morcego, maior e com um
  dedo a mais). O tamanho é o do personagem vezes o do enfeite — a asa de
  ferro da Lulu continua pequenininha —, e o ⚡ e a Pena Mágica crescem a
  asa a partir desse tamanho. Ela fecha na corrida e abre no pulo como
  qualquer asa.
- Na grade, cada vaga tem a **sua seção** (🎩 Cabeça, 🕶️ Rosto, 📿 Pescoço,
  🪶 Asas, 🧦 Patas, 🎀 Cauda, 🦄 Chifre) e, dentro dela, os enfeites vão do
  mais barato ao mais caro. Ver as vagas separadas também explica por que a
  coroa tira a cartola: as duas moram na mesma prateleira.
- **Natal** (os marcados com `natal: true`: gorro, chifres de rena,
  guirlanda, sininhos, laço de presente e chifre de bengala doce) aparecem
  numa seção própria, no fim da grade, com a fita vermelha e verde.
- **Halloween** (os marcados com `halloween: true`) vem logo antes do
  Natal, na ordem do calendário, com a fita laranja e roxa — um enfeite
  por vaga: 🧙 chapéu de bruxa roxo (a ponta dobra e cai para trás), 🎭
  máscara de fantasia (de gatinho, com o furo do olho), 🎃 colar de
  abóboras num cipó, com a grande na frente de cara acesa, 🦇 asas de
  morcego, 🕷️ aranhinhas agarradas atrás de cada pata, 👻 fantasminha
  amarrado na cauda como o balão (de pé no mundo e olhando para a câmera
  da corrida) e 🍬 chifre de bala de milho (amarelo, laranja e branco).

- **Corações não chovem.** Cada fileira tem 30% de chance de um coração
  (ou estrela) na faixa livre e 14% nas outras (`COLETA` em `world.js`;
  eram 45% e 22%), para cada enfeite custar umas boas corridas.
- **A moeda são os corações.** Cada coração pego entra numa carteira própria
  (`save.enfeites.coracoes`) **além** de contar para a próxima chave, então
  gastar corações não tira chave nenhuma. Quem já jogava antes dos enfeites
  chega com a carteira cheia de tudo o que já tinha juntado.
- **Compra uma vez, usa em todos.** O enfeite comprado fica em
  `save.enfeites.meus`, e cada unicórnio lembra o que está vestindo
  (`save.enfeites.vestindo`).
- Os enfeites aparecem também **na corrida** e no **retrato** da grade e do
  lobby: o retrato de quem trocou de enfeite é tirado de novo (só o dele).

Os modelos ficam em `src/models/accessories.js`, nas medidas da cabeça e do
pescoço de `createUnicorn`. Os da cabeça entram no grupo `head`, então
crescem junto na Lulu, que é cabeçuda. O laço e a cartola vão no lado
esquerdo, que é o lado que o retrato de perfil mostra.

## Álbum de figurinhas

São **158 figurinhas**, de três tipos:

| Tipo | Quantas | O que é | Onde nasce | Fechar a coleção dá |
| --- | --- | --- | --- | --- |
| 📒 **Dourada** | 4 por pista (72) | um modelo da pista: o papagaio da Selva, o disco voador do Espaço, o boneco de neve da Geada | só na própria pista | 3 chaves (a página) |
| 🌈 **Arco-íris** | 4 por pista (72) | um **capítulo da historinha** daquela pista: uma cena do cenário, com o chão, o céu e a luz dela, alguns modelos arrumados e, às vezes, um unicórnio posado | só na própria pista, **em ordem** (sempre o próximo capítulo) | 5 chaves (a história) |
| 🦄 **Prateada** | uma por unicórnio (22) | o unicórnio numa pose (dormindo, dando oi, empinando…) | em **qualquer** pista | 12 chaves (todas) |

Na corrida, de vez em quando, nasce numa faixa um **cartão** girando — com a
moldura dourada, prateada ou arco-íris — e o desenho dentro. Passar por
ele cola a figurinha no álbum. Elas também saem do **baú arco-íris** (ver
abaixo).

- Figurinha é **prêmio difícil**, não item a mais (`STICKER`, em
  `world.js`):
  - **no máximo uma por corrida** (uma fase, uma rodada do Desafio ou do
    Livre). Passou sem pegar, foi-se;
  - **nem toda corrida tem**: 50% de chance, sorteada quando ela começa
    (era 40% quando só havia as douradas);
  - ela nasce numa linha sorteada entre a 12ª e a 80ª (de ~8 s a quase um
    minuto). Fase curta pode acabar antes;
  - e nasce **na faixa livre**, na altura dos outros itens, como um
    power-up: pega-se no chão ou pulando.
- Nunca divide a linha com power-up ou chave, nem com barreira ou cortina.
- **Qual nasce** (`Game.sortearFigurinhaDaCorrida`): três montes com peso —
  dourada desta pista 50%, arco-íris desta pista 30%, prateada 20%. Só
  entram os montes que ainda têm alguma faltando, então a coleção sempre
  anda. Com tudo colado, não nasce mais nenhuma.
- No álbum, **tocar numa figurinha colada** abre ela grande (o cartão da
  cor do tipo, com o nome, a história e o número — "Capítulo 2 de 4" nas
  arco-íris) e tudo é lido em voz alta. A que falta chacoalha e diz onde
  procurar (ou que a história vem em ordem).
- A figurinha aberta **inclina** para onde está o mouse ou o dedo
  (arrastando por cima, no celular), como figurinha virada contra a luz, e
  um brilho corre por cima: branco na dourada, um risco de metal na
  prateada, holográfico na arco-íris (`Game.inclinarFigurinha` e o
  `::after` de `.figurinha-grande`). Com "reduzir movimento" no aparelho,
  ela fica parada.
- **Figurinha nova avisa.** Cada uma que chega (da corrida ou do baú) entra
  em `figurinhasNovas` no save, e a bolha 📒 do lobby mostra **quantas**
  num selo rosa. Ao abrir, o álbum vai direto para a seção da primeira
  nova, e cada nova ganha a fitinha **"Nova!"**. O selo some na hora em que
  o álbum abre; a fitinha fica até ela voltar ao lobby (`novasNoAlbum`),
  para continuar valendo depois de abrir uma figurinha e voltar.
- **A história completa vira livrinho.** Com os quatro capítulos arco-íris
  de uma pista, aparece **📖 Ler** ao lado do "🌈 A história". Ele abre os
  capítulos em sequência (`Game.lerHistoria`), na figurinha grande, cada um
  lido em voz alta, com **➡️ Continuar**, **⬅️ Página anterior** e **✅ Fim**.
- No **modo teste**, o álbum mostra todas as figurinhas como coladas
  (`Game.figurinhaAMostra`), para conferir fotos e textos. O sorteio da
  corrida continua olhando o que foi colado de verdade, então os cartões
  seguem nascendo.
- O álbum (bolha **📒 Álbum**) é **uma tela que rola**: em cima os
  unicórnios prateados; depois uma seção por pista, com a página dourada e,
  embaixo, **🌈 A história**. Abre na seção da pista escolhida. A dourada
  e a prateada que faltam aparecem como **sombra** (dá para ver o
  contorno); a arco-íris que falta aparece **cinza e borrada** — numa foto
  com céu, a sombra virava um quadrado. As fotos de cada seção só são
  pedidas quando ela chega perto da tela (um `IntersectionObserver`), e
  chegam aos poucos pela fila de fotos (ver "Fotos dos modelos"): a seção
  que acabou de aparecer passa na frente.

**Onde mora cada coisa:**

- `src/models/stickers.js` — as douradas (`PAGINAS`: troque o nome do
  modelo para trocar a figurinha), a lista inteira (`FIGURINHAS`, cada uma
  com `tipo`), os cartões da corrida (`createStickerCard`) e a cena
  arco-íris (`cenaDaFigurinha`).
- `src/models/figurinhasNovas.js` — os dados das prateadas (`PRATEADAS`:
  unicórnio, pose e frase) e das arco-íris (`HISTORIAS`: por pista, os
  quatro capítulos com nome, texto e a cena). A cena é
  `{ arranjo, itens, unicornio? }`: `itens` são nomes de `createModelo`, e
  os bichinhos que voam ficam no ar sozinhos; o `arranjo` diz onde cada um
  fica — `destaque` (o primeiro grande no meio), `par` (um de cada lado),
  `trilha` (um caminho indo para longe), `fila` e `roda` (em meia-lua atrás
  do unicórnio). Na foto do álbum, a cena ganha o resto da pista em volta
  (`preencher`): morros nas cores das montanhas dela, uma fileira de
  enfeites da pista atrás e nos lados, miudinhos na frente e os bichinhos
  no ar. O sorteio sai de uma semente com o id, então a foto é sempre a
  mesma, e nada cai em cima dos modelos da história.
- `src/models/poses.js` — as 12 poses do unicórnio (`posar(u, pose)`):
  galope, pulo, voo, empinada, deitado, sentado, dormindo (olhos fechados
  e um zzz), aceno, reverência, coice, olhando para trás e brincando com a
  borboleta (pousada no chifre). Parte de um quadro de `animateUnicorn` e
  dobra pernas, cabeça e corpo por cima.
- `src/models/portraits.js` (`getStickerPortraits`) — as fotos do álbum: a
  dourada como sempre; a prateada enquadrada pela caixa da pose; a
  arco-íris com o céu, a névoa e a luz da pista (as de céu escuro ganham
  uma luz a mais, senão sumiam).

O `npm run check` confere que toda pista tem as quatro douradas e os
quatro capítulos, que todo unicórnio tem a prateada e que todo cartão sai
com o desenho dentro. Modelo que é só um brilho (o vaga-lume) não serve,
porque a foto vira uma mancha.

## Fotos dos modelos

O jogo não tem imagem pronta dos unicórnios, das pistas, dos enfeites nem
das figurinhas: tudo é **fotografado dos próprios modelos 3D**, na hora
(`src/models/portraits.js` e `trackPortraits.js`). São centenas de cenas,
e no celular isso custava segundos, então:

- **as telas com muitas fotos não esperam por elas.** A de enfeites e o
  álbum abrem com os lugares vazios e pedem as fotos a uma **fila**
  (`filaDeFotos`): ela tira algumas por quadro, sem segurar a tela mais
  de ~10 ms de cada vez, e avisa cada uma que fica pronta. O pedido mais
  novo passa na frente. Ao começar uma corrida, `pararFotos()` esvazia as
  filas: o quadro é da corrida;
- **cada foto é um Blob** com endereço curto, e não um data: de dezenas de
  KB dentro do HTML;
- **e fica guardada no aparelho** (`src/models/fotosGuardadas.js`), no
  Cache Storage, no cache da versão do jogo — o mesmo do `sw.js`. Na
  próxima visita ela é lida de lá, e ao subir a versão o service worker
  apaga as velhas junto com o resto. Os retratos dos unicórnios e das
  pistas, que saem na abertura, são lidos **antes da primeira tela**
  (`main.js`, no máximo 1,2 s de espera); o retrato guarda junto o que o
  unicórnio vestia, e se mudou, é tirado outro.

Medido com a CPU 4× mais lenta (perto de um celular simples): a abertura
caiu de ~6,5 s para ~1,5 s na segunda visita, e uma seção do álbum de
2,6 s para 0,4 s.

Em **localhost e na rede local nada é guardado**: lá o modelo muda sem a
versão mudar, e a foto velha enganaria. Para testar o cache no computador,
abra por um nome que não seja local (ver `--host-resolver-rules` do
Chrome) com `--unsafely-treat-insecure-origin-as-secure`.

## Missão do dia e baú arco-íris

A bolha 🎯 **Missão** do lobby (na lateral direita) abre a missão de hoje:
uma meta pequena, que cabe em uma a três corridas, com o ícone, a barra de
progresso e o texto lido em voz alta.

| Missão | Meta |
| --- | --- |
| 💗 Pegue corações | 30 |
| ⭐ Pegue estrelas | 5 |
| ⬆️ Pule | 25 vezes |
| ✨ Pegue power-ups | 3 |
| 🔑 Junte chaves mágicas | 2 |
| 🏃 Corra | 3 vezes |
| 🏆 Vença uma fase ou a meta do Livre | 1 |

- A missão é **sorteada pela data** (no relógio do aparelho): a mesma o dia
  inteiro, outra no dia seguinte, e **nunca a mesma de ontem**.
- O progresso conta em **todas as brincadeiras** (Livre, Fases, Desafio),
  menos na lição do Aprender (`Game.contarMissao`).
- Cumprida, vem um aviso; a bolha ganha o selo ✅ até o dia virar.
- **Sequência**: cada missão cumprida num dia seguido ao da anterior acende
  uma estrela na fileira de 7 casas. **Pulou um dia, a conta recomeça.** Na
  sétima casa está o baú: **7 dias seguidos valem um baú arco-íris**, e a
  fileira volta a zero.

### O baú arco-íris

O prêmio grande do jogo. Ganha-se de dois jeitos:
- 7 dias seguidos de missão cumprida;
- terminar as **doze fases de uma pista** (só na primeira vez, junto das 10
  chaves).

O baú fica guardado (`save.baus`) até a criança abrir. Com baú guardado, a
bolha 🎯 pisca com o selo 🌈 e a tela da missão troca o JOGAR por
"🌈 Abrir o baú". Ao abrir, ele sorteia **um** prêmio:

| Prêmio | Peso | Quanto |
| --- | --- | --- |
| 🎀 um enfeite que ela **ainda não tem** | 26 | — |
| 📒 uma **figurinha** que falta | 22 | — |
| ⬆️ **+1 nível** num power-up (o mesmo da loja de poderes) | 20 | — |
| 💗 corações para os enfeites | 18 | 60 a 150 |
| 🔑 chaves mágicas | 14 | 3 a 8 |

Quando ela já tem todos os enfeites, o enfeite sai do sorteio; o mesmo
com as figurinhas. A figurinha do baú (`Game.figurinhasParaOBau`) é uma
dourada das pistas abertas, o **próximo capítulo** arco-íris de uma pista
aberta ou uma prateada; se ela fechar uma coleção, as chaves vêm junto.

**A cena**: o baú é um modelo 3D (`createRainbowChest`, em
`src/models/chest.js`):
- arca lilás de tábuas, com cintas e cantoneiras douradas e uma tampa
  abaulada rosa;
- na frente, o fecho com o buraco da chave e o símbolo de um **pequeno
  arco-íris entre duas nuvens**.

Ele toma o lugar do unicórnio no palco, **com a pista parada** (nos outros
menus ela rola devagar; aqui o baú é o centro da tela), e a cena segue
nesta ordem (`Game.animarBau`):
1. chacoalha cada vez mais forte por um segundo;
2. a tampa abre para trás com um tranco e uma explosão de brilhos;
3. a luz de dentro acende;
4. o prêmio sobe de dentro do baú girando, já em 3D (o enfeite, o power-up,
   a chave ou o coração), e fica flutuando em cima dele.

A bandeja de baixo só traz o nome do prêmio, que também é lido em voz
alta, e os botões.

A abertura é uma função do próprio modelo, `animarAbertura`, com os tempos
e a subida do prêmio em `ABERTURA` (`chest.js`). O jogo e a página de
modelos usam a mesma: em `/modelos`, o cartão **Baú arco-íris** abre de perto
em loop, com um prêmio sorteado dentro, e o 🎲 Outro troca o prêmio. O
tamanho do baú no palco do jogo fica em `BAU`, no topo do `Game.js`. A fileira dos 7 dias usa uma foto do mesmo modelo
(`getChestPortrait`).

Tudo que é regra (o sorteio da missão, a sequência, o sorteio do prêmio)
está em `src/game/missao.js`, sem tela. O `npm run check` passa 30 dias
por ele: missão nunca repetida, 7 dias dando baú, dia pulado zerando a
conta, e o baú dando os quatro tipos de prêmio sem repetir enfeite.

## O que o jogo lembra

Tudo fica num único registro no localStorage (`unicornrush-save`), montado em
`src/game/storage.js`:

- **escolhas**: personagem, pista e último modo jogado;
- **nível do modo Livre**, que define a meta da próxima partida;
- **progresso das fases**: até qual fase foi liberada e quais já estão feitas;
- **recorde de distância**, um por pista — é o que vira a faixa dourada;
- **pontuação** máxima, uma por modo (aparece nas estatísticas);
- **contagens**: vitórias, corridas jogadas, corações e itens coletados no
  total, quantas corridas em cada pista e com cada unicórnio, e quantos
  power-ups de cada tipo;
- as **chaves mágicas** somam para sempre e aparecem num selo ao lado do nome
  do jogo, nas telas de escolha — são a moeda do jogo, e é com elas que se
  trocam os unicórnios trancados;
- quais **unicórnios já foram trocados** por chaves;
- o **nível de evolução de cada power-up evoluível** (`powerLevels`), sem
  teto — é para onde as chaves continuam servindo depois de já ter todo
  mundo (ver *Evoluir com chaves*, em *Power-ups*);
- se a **música** está ligada ou desligada.

No primeiro passo da escolha ainda tem o botão **ℹ️ Sobre**, com quem fez, o
que foi usado e os links do autor.

Tem uma **tela de estatísticas** (botão 📊 no primeiro passo da escolha e na
tela de fim de corrida) com tudo em números grandes: vitórias, nível e meta
atual, corridas, corações, itens e recorde, mais duas barrinhas — quantas
corridas em cada pista e com cada unicórnio. Lá também fica o
*Recomeçar do zero*, que pede confirmação antes de apagar o save.

As vitórias, os corações e as corridas também aparecem no último passo da
escolha.
Um save antigo (de quando cada coisa tinha sua própria chave) é migrado
sozinho na primeira vez, e um campo novo no save não quebra o que já estava
salvo.

## Perfis: mais de uma criança no mesmo aparelho

Duas crianças que dividem o mesmo tablet não podem dividir save: a fase que
uma abriu, os personagens que a outra trocou por chaves, tudo isso ficaria
misturado. Por isso o jogo tem **perfis** — cada um com nome e avatar
próprios, e um save totalmente separado (`src/game/storage.js`).

Um perfil é só `{ id, name, avatar }`, guardado à parte do save de verdade,
numa lista pequena em `unicornrush-profiles`. O avatar é um dos emojis dos
seis unicórnios e das dezesseis pistas extras — os mesmos retratos que já
existiam na loja, sem nenhum desenho novo. O save de cada perfil mora na sua
própria chave, `unicornrush-save:<id>`; trocar de perfil não lê nem escreve
save nenhum, só troca **qual delas** o resto do jogo usa a partir do próximo
carregamento.

**Ninguém precisa digitar nada antes de jogar.** Assim que o jogo abre e não
existe nenhum perfil ainda — aparelho novo, ou de quem já jogava antes de
perfis existirem —, um perfil **padrão** nasce sozinho, sem pedir nada:
`storage.js` adota o que já estava na chave antiga (`unicornrush-save`, sem
`:id`) — progresso de verdade, se havia, ou só os padrões, se o jogo era
novo. O avatar padrão é o do personagem que já estava escolhido (para quem
já jogava, é literalmente "ele mesmo"); o nome fica `null` — sem nome
próprio ainda —, e a tela mostra um nome-modelo traduzido ("Amiguinho" /
"Friend") onde quer que o nome apareça, até alguém editar. Perguntar nome e
avatar de saída não podia virar obstáculo entre a criança e o botão JOGAR.

Personalizar esse perfil (ou criar mais um, para um irmão) é sempre coisa
de **depois**, pelo trocador — nunca obrigatório:

- tocando no **chip do perfil atual** (avatar + nome + 🔀), no topo do hub,
  abre a grade de perfis (**"Quem vai brincar?"**);
- ali, o **✏️** no canto de cada retrato abre a ficha de edição — nome
  (campo livre, até 16 letras) e a mesma grade de avatares da criação, com
  o de agora já marcado. Como editar não mexe no save de ninguém, **✅
  Pronto** só volta para a tela de onde veio, sem recarregar nada;
- **➕ Novo perfil**, na mesma grade, cria um irmão de verdade: começa de um
  save limpo (`DEFAULTS`), com seu próprio idioma e sua própria passagem
  pela história — são pessoas diferentes, então nada é herdado. O "+"
  desaparece ao chegar em `MAX_PROFILES` (6) — dá para um tablet inteiro de
  irmãos, sem a grade virar uma lista para rolar.

O trocador (**"Quem vai brincar?"**) mostra um **cartão por perfil**, dois
por linha no celular em pé e três quando há espaço. Cada cartão tem o avatar
grande num círculo, o nome e as fases vencidas (🏁) e as chaves guardadas
(🔑) daquele perfil (`resumoDoPerfil`, em storage.js), para o irmão que ainda
não lê reconhecer o seu. O de quem está jogando agora tem a borda rosa e o
selo "Jogando agora"; o lápis de editar fica no canto de cada cartão, com
alvo de 40px e fora do botão de jogar. O "Novo perfil" é um cartão
tracejado no fim. Com a tela baixa (celular deitado) os cartões encolhem.

Tocar num retrato diferente do atual **troca** de perfil, e isso sim dá um
**recarregamento de verdade da página** (criar um perfil novo também) — não
a cortina de mentira que a troca de idioma usa. Um perfil diferente muda o
save inteiro (idioma, progresso, tudo), e é fácil algum módulo ficar com um
pedaço do perfil antigo em memória se só o `render()` rodasse de novo por
cima.

### Apagar um perfil é coisa de adulto

Trocar, criar e editar um perfil são ações da criança, no trocador — mas
**apagar** um perde progresso para sempre, sem volta, e por isso mora no
**cantinho dos adultos** (a coroa 👑), não no trocador. Em **"👑 Dos
adultos" → "🗑️ Apagar perfil"** aparece um retrato por perfil; tocar nele
uma vez só **arma** o apagar (o retrato vira ⚠️ e o texto muda para "toque
de novo"), e é preciso tocar de novo no mesmo, sem tocar em outro no meio —
tocar num perfil diferente só troca qual está armado, sem apagar nada. É o
mesmo desenho de dois toques do **"🧹 Recomeçar do zero"**, alguns
parágrafos abaixo.

Apagar (`deleteProfile`, em `storage.js`) remove o registro do perfil **e**
o save de verdade dele (`unicornrush-save:<id>`) — não sobra nada para trás.
Apagar o perfil **ativo** deixa outro no lugar (o primeiro que sobrar) e dá
um recarregamento de verdade, como qualquer troca de perfil; apagar o
**último** que existia não deixa o jogo sem ninguém — no carregamento
seguinte, o mesmo perfil padrão que nasce sozinho num aparelho novo nasce de
novo (ver acima).

### Tempo de jogo por dia

Em **"👑 Dos adultos" → "⏱️ Tempo por dia"** o adulto escolhe, para cada
perfil, um limite diário: sem limite, 15, 30 ou 45 min, 1 h, 1 h 30 ou 2 h.
A lista mostra quanto cada criança já jogou hoje, e dentro de cada perfil dá
para **zerar o tempo de hoje**.

- **O que conta** (`src/game/tempo.js`): todo o tempo com o jogo aberto e à
  vista, em qualquer tela (correr, pintar, olhar o álbum). Com o jogo
  escondido (outra aba, tela bloqueada) não conta, nem no modo teste. O
  relógio soma de 5 em 5 s, nunca mais de 15 s de uma vez: se o aparelho
  dormiu, o buraco não vira tempo jogado.
- **Onde fica**: no registro de perfis, não no save (`limite` e `uso` em
  `storage.js`, "Tempo de jogo por dia"). "Recomeçar do zero" apaga o
  progresso, não a regra dos pais. O dia é o do relógio do aparelho; virou o
  dia, o uso começa do zero.
- **Faltando 2 minutos**, o jogo avisa uma vez ("⏱️ Faltam 2 minutos!") e
  **fala** "vá terminando o que está fazendo", mesmo com a voz desligada
  (`falarSempre`, em `speech.js`): quem ainda não lê precisa ouvir.
- **Acabou**: a corrida para onde está e aparece a tela da **Uni brincando de
  bola** (pose `bola`, foto em `getFotosDaBrincadeira`, a bola pulando no
  CSS), falando que é hora de brincar sem o celular. O lobby e a coroa não
  abrem mais; recarregar a página volta direto para ela.
- **Sair dela** só pelo adulto: "👑 Sou adulto" pede uma conta de vezes (6 a
  9 × 6 a 9, três respostas; errou, volta). Acertou: mais 15 ou 30 minutos
  só hoje, ou mudar o limite. Virando o dia ou aumentando o limite, ela sai
  sozinha.

### Cópia de segurança

Tudo o que o jogo lembra mora no navegador do aparelho; trocar de celular ou
limpar os dados do site perdia tudo. Em **"👑 Dos adultos"**:

- **"💾 Guardar cópia"** gera `unicornrush-copia-AAAA-MM-DD.json` com **todos
  os perfis** (o registro, com os limites de tempo, e o save de cada um). No
  celular abre o "compartilhar" (Drive, WhatsApp, Arquivos); no computador,
  ou se o compartilhar recusar, baixa o arquivo.
- **"📂 Restaurar cópia"** lê o arquivo, mostra a data e os perfis que vêm
  nele e pergunta antes: restaurar **troca tudo** o que está no aparelho
  (perfis que não estão na cópia são apagados) e recarrega a página. O modo
  teste não viaja na cópia.

As regras ficam em `storage.js` ("Cópia de segurança": `exportarCopia`,
`problemaDaCopia`, `importarCopia`); as telas, em `src/game/telas/copia.js`.

O aviso de **versão nova** ("✨ Chegou versão nova!", `maybeOfferUpdate`) já
existia: quando o service worker acha uma versão nova, o jogo oferece
atualizar.

## Partida, distância e recorde na pista

Toda corrida começa com uma contagem: **3, 2, 1, Vai!**, em números grandes
no meio da tela. Durante ela a pista já escorre devagar — a criança vê para
onde vai antes de precisar reagir —, mas nada é simulado: sem tempo correndo,
sem colisão, sem pontuação, e as setas e o pulo não respondem. Sem isso, quem
largava com o dedo já na seta trocava de faixa antes de ver o primeiro
obstáculo. O botão de pausa e a primeira aula da lição só entram depois do
"Vai!". **Voltar da pausa também conta**: quem parou para atender alguém
largaria de novo com a pista andando e um obstáculo em cima.

Toda corrida começa passando por um **portal de partida**: uma faixa
quadriculada atravessando o chão, dois postes, um travessão rosa com uma
fileira de bandeirolas penduradas e bandeirinhas douradas no alto. Ele nasce a sete passos do
zero — não em cima do unicórnio, para caber inteiro no quadro —, e a criança
passa por baixo dele no primeiro segundo. Vale para os três modos: quem o
planta é o `World.placeStart`, chamado pelo `Game.start` e pelo
`Game.startLevel`, que são as duas portas de entrada de uma corrida. Nas
telas de menu ele não aparece, porque ali o mundo está parado e um portal em
volta do unicórnio atrapalharia a escolha.

Enquanto corre, o HUD mostra a **distância percorrida** em passos, e a cada
100 passos passa uma **placa numerada** nas duas beiras da pista (100, 200,
300…) — ela nasce lá na frente já na posição certa, então cruza com o
unicórnio exatamente no número dela.

A maior distância já corrida **em cada pista, em cada brincadeira**, fica
salva e vira a **marca do recorde**: uma faixa quadriculada **dourada** atravessando o chão, com
uma estrelinha de ouro em cada beira — rente ao chão, sem nada na altura dos
olhos para atrapalhar a visão do caminho. Ao passar por ela aparece o aviso
*"🏁 Novo recorde!"*. A maior distância de todas também virou um quadro na
tela de estatísticas.

### O recorde é de cada pista e brincadeira

E é **distância**, não pontos. Antes o painel *Recorde* do HUD mostrava a
maior **pontuação** por modo enquanto a faixa no chão marcava a maior
**distância** por modo: duas contas diferentes com o mesmo nome, e a que a
criança via na pista não era a que ela via no painel. Agora são a mesma, e
na mesma unidade da caixinha *Distância* ao lado — dá para comparar as duas
de relance, correndo.

Por pista porque a marca é **um lugar**: o recorde do Campo é do Campo, e
correr no Oceano não mexe nele. E por brincadeira porque o quanto se corre
num lugar depende dela — uma partida de Desafio no Campo vai muito mais
longe que uma do Livre, que acaba assim que a meta de itens fecha. Com uma
marca só por pista, a marca do Livre nunca mais apareceria: a distância do
Desafio ficaria lá na frente, fora de alcance.

A chave é `${pista}:${modo}` — `campo:baby`, `oceano:levels`. As doze fases
dividem **um** recorde (`levels`), e não um por fase: o recorde é da
brincadeira, não de cada etapa dela.

A pontuação continua guardada por modo, mas deixou de se chamar recorde: na
tela de estatísticas o quadro virou *pontos na aventura*.

Saves antigos guardavam a distância por modo (`baby`), e por um momento só
por pista (`campo`). Nenhuma das duas formas casa com a chave nova, então
os recordes recomeçam do zero em vez de quebrar — e o `npm run check` cobre
os três formatos.


### Sem palavra escrita

O portal dizia *PARTIDA* no travessão e a marca do recorde dizia *RECORDE*
ao lado. As duas saíram, e o que ficou é só a figura.

Palavra escrita na pista não servia por dois motivos. O primeiro é que boa
parte de quem joga tem três, quatro anos e **ainda não lê** — a palavra era
enfeite para eles. O segundo apareceu quando o jogo ganhou inglês: eram
letras desenhadas num canvas dentro do 3D, não texto de tela, então ficaram
para trás na tradução sem ninguém notar.

Tirar as palavras criou um problema que elas escondiam: sem *PARTIDA* e sem
*RECORDE*, as duas marcas viravam a mesma coisa — uma faixa quadriculada
deitada no chão —, e elas dizem coisas **opostas**. Por isso o recorde
mudou de rosa para **ouro**, que é a cor que o jogo já usa para recorde no
🏆 e no 🥇, e ganhou as duas estrelinhas; e o travessão da partida, que sem
a palavra virava uma barra rosa vazia, ganhou a fileira de bandeirolas.

Em telas estreitas o HUD mostra só o essencial de cada modo (o recorde e,
nas fases, os pontos e a distância saem de cena) para tudo caber numa linha
só.

## Pausa

Durante a corrida aparece um **⏸️ no canto do HUD** (ou Esc / P no teclado).
A pista congela na hora e o cartão de pausa oferece três caminhos:
**▶️ Continuar**, **🔁 Começar de novo** (a mesma fase ou o mesmo modo) e
**🏠 Sair para o menu**. O tempo parado não conta: ao voltar, o jogo segue
exatamente de onde estava.

## Como começa

A tela inicial é um **hub**, não uma fila de passos — e tem cara de
**saguão de jogo**, não de formulário. Não há cartão: o **unicórnio 3D
escolhido fica no meio do palco**, girando de frente para a câmera com o
cenário da pista atrás (a câmera do lobby é `LOBBY_CAMERA`, em `Game.js`), e
o resto se arruma em volta dele:

- em cima, o **logo**: "Unicorn" em letras de bala de goma, cada uma de uma
  cor do arco-íris, pulando em onda, e o "RUSH" numa fita torta;
- um **balão de fala** saindo do unicórnio: *Vamos correr?*;
- nas laterais, **bolhas redondas** — à esquerda as duas grandes e coloridas
  (📖 A história, ⬆️ Poderes), à direita as miúdas (📊 Estatísticas,
  ℹ️ Sobre, 👆 Aprender);
- embaixo, **três figurinhas** com o que está escolhido — o unicórnio (rosa),
  a pista (azul) e a brincadeira (amarela) —, tortinhas como figurinha colada
  no caderno, boiando fora de compasso, com um 🔄 na quina dizendo que tocar
  ali troca;
- e o **▶️ JOGAR** enorme, com um arco-íris andando por dentro e respirando.

Quem quer jogar joga com um toque, na mesma combinação de ontem; quem quer
trocar alguma coisa toca na figurinha daquilo. O placar e os botões de toque,
que antes ficavam apagados atrás do cartão, somem do lobby (a classe
`lobby` no `#stage`, ligada pelo `ui.js` só no hub).

No alto, ao lado da coroa, ficam os dois saldos: as **🔑 chaves** e os
**💗 corações** dos enfeites (`ui.setCoracoes`; o selo rosa só aparece no
lobby, ver `.wallet.coracoes` no `style.css`).

Em pé, as figurinhas ficam lado a lado embaixo; deitado, descem em coluna à
esquerda e as bolhas vão para a direita, com o unicórnio no meio. Numa tela
mais quadrada (tablet) a câmera recua para ele caber na coluna do meio, e o
Brasa e o Vovô, que são maiores, também ganham uma câmera mais afastada.
Todas as animações param com *reduzir movimento* ligado no aparelho.

**A pista do lobby corre vazia**: o cenário passa, mas nenhum obstáculo,
coração, estrela ou power-up nasce nela (`semItens` no `World.update`) — o
palco é só do unicórnio. O `reset` do `showHome` já tira o que havia, então
voltar de uma corrida ou de outra tela também cai numa pista limpa. A tela
dos **enfeites** (a grade e a confirmação de compra) é igual: ali o que
importa é o unicórnio vestido, e ela limpa a pista ao abrir
(`World.limparItens`). As telas em que isso vale ficam em `PALCO_VAZIO`, no
`Game.js`.

**Tocar no unicórnio do lobby faz ele brincar.** Cada toque é um truque, um
depois do outro: o **pulo com a cambalhota** do pulo duplo (girando em volta
do meio do corpo, no ar), a **empinada** e o **giro**, cada um com o seu som
e uma chuva de estrelinhas no fim. O toque vale só em cima dele — um raio da
câmera até o modelo (`Game.tocarNoUnicornio`) —, e não no palco inteiro,
senão um toque perto das bolhas também o faria pular. Para a cambalhota e a
empinada acontecerem no corpo dele, para onde quer que ele esteja virado, a
rotação do unicórnio aplica primeiro o giro (`rotation.order = 'YXZ'`).

Cada figura abre uma tela só, com **todas as opções à vista**:

- **Quem vai correr?** — todos os retratos numa grade. Tocar num retrato
  abre a ficha dele — a historinha, o poder e as pistas rápidas —, com um
  botão só embaixo: ✅ escolher, 🔑 trocar chaves ou 🗺️ buscar chaves;
- **Por onde vamos?** — a mesma tela, com o mesmo gesto: tocar numa
  miniatura abre a ficha da pista, com a música dela e quem corre mais
  rápido ali;
- **Como vamos brincar?** — os três modos em cards que mostram *como é* cada
  um: a pista limpa do Livre, o mini-mapa das doze fases da pista (cheio = feita,
  contornado = aberta) e a pista cheia do Desafio. A velocidade do Desafio
  (🐢 Devagarinho, 🌞 Normal, ⚡ Voando) abre dentro do próprio card, sem
  outra tela.

O ✅ **Pronto** volta para o hub. O **⬅️** fica sempre no mesmo canto da
tela.

Essas telas de escolha — e também a ficha de cada unicórnio ou pista, o 3D
e a grade das fases — seguem o estilo do lobby (e as outras telas também:
ver logo abaixo). Não há cartão no meio da
tela: a escolha mora numa **bandeja** presa embaixo (com o celular deitado,
à direita), e o resto é palco, com o unicórnio escolhido à vista. O título
é uma **fita** colada na borda da bandeja, como o "RUSH" do logo; o ⬅️ e a
carteira de chaves vão para os cantos; e os retratos viram **figurinhas**
tortinhas — rosa para unicórnio, azul para pista —, com a escolhida na cor
cheia, reta, com um ✅ na quina e um anel dourado pulsando. As trancadas
ficam num lilás acinzentado, com o cadeado numa bolinha. As brincadeiras
têm uma cor cada (Livre rosa, Fases azul, Desafio amarelo), as
velocidades viram bolhas, e o JOGAR tem o mesmo arco-íris do lobby. Nas
fases, a próxima a jogar chama em rosa e as feitas ficam douradas.

A bandeja tem uma altura em cada tela (a grade de 22 retratos é alta, a
das brincadeiras é baixa), então a câmera dessas telas é **calculada**: o
`Game.enquadrarBandeja` lê onde a bandeja está (o `ui.palco()`, medido com
um `ResizeObserver`) e põe o unicórnio no meio da faixa livre, longe o
bastante para ele caber nela.

Na ficha de um unicórnio que não é o escolhido, quem fica no palco é **ele**:
o **provador** (`Game.atualizarProvador`) monta o modelo daquele unicórnio,
com os enfeites que ele tiver, girando no lugar do escolhido — é o que dá
vontade de juntar as chaves. Ele some sozinho quando a ficha fecha. No 3D
ninguém fica no palco (a figura já gira na bandeja), nem na ficha do mistério:
o Eco ainda não pode ser visto.

As duas bolhas grandes da esquerda são as que valem um botão de verdade
mesmo sem ser o de jogar: **📖 A história** (roxa, reabre o livro; ver *A
história*) e **⬆️ Poderes** (dourada, a tela de evoluir os power-ups com
chaves; ver *Evoluir com chaves*, em *Power-ups*) — uma é o porquê do jogo, a
outra é para onde as chaves continuam servindo depois de já ter tudo o mais.
Quando o fim do livro abre, **📖 A história** ganha um ✨ na quina e um pulso
dourado (a mesma linguagem do ⚡ pedindo toque).

As miúdas da direita são de adulto, e **instalar** sai do caminho da criança:
mora atrás do **👑**, no canto oposto ao perfil, que só abre segurando o dedo.

O mesmo vale para **todas as outras telas** — os resultados da corrida
(fase completa, pista vencida, "Quase!", fim da aula), a pausa, o convite
de versão nova, o cantinho dos adultos, os perfis, o idioma, os convites,
as estatísticas, o sobre e os poderes: a bandeja é o padrão de toda tela
que não é o lobby nem o livro da história (o `ui.showOverlay` liga a
classe `bandeja` sozinho). Título comprido quebra a fita em duas linhas,
em vez de ser cortado. A vitória de uma pista inteira continua com a
bandeja de borda de arco-íris e o brilho dourado. Com o jogo parado no
menu, o unicórnio aparece no palco; na pausa, o palco mostra a pista onde a
corrida parou. Nos **resultados**, a pista para e o unicórnio vem para o
meio do palco, girando devagar para se mostrar — e quem venceu (a fase, a
pista inteira, a meta do Livre, o fim da aula) **comemora aos pulinhos**,
girando mais rápido (`Game.noPalcoDoResultado`). O botão grande de cada tela
tem um reflexo de luz passando de tempos em tempos.

No livro da história o placar e os botões de toque também saem de trás da
página (a classe `livro` no `#stage`).

O livro da história fica de fora de propósito: ele é a página inteira de
um livro, com a figura sangrando até a borda — outro objeto, não uma
bandeja.

Todo toque faz som, inclusive a fase que ainda não abriu — ela chacoalha e
avisa, em vez de ignorar (toque que não faz nada parece defeito). No cantinho
dos adultos dá para ligar a **voz**, que lê em voz alta o nome do que a
criança toca — para quem ainda não lê.

Os retratos e as miniaturas não são imagens prontas: saem dos próprios
modelos e cenários, renderizados uma vez quando a grade abre. A miniatura da
pista monta **tudo o que a define** — chão (ou a falta dele, no Espaço),
caminho com as faixas, a metade de água da Praia com as cristas de espuma, os
enfeites de cada lado, um obstáculo, a serra no horizonte, o quadro do fundo
(arco-íris, sol ou lua com estrelas) e os bichinhos no ar. Antes desenhava só
chão, caminho e alguns enfeites, e por isso pistas bem diferentes saíam
parecidas. No teclado, as
setas ← → passeiam pela grade aberta e Enter aciona o botão grande.

## A história

A primeira vez que o jogo abre, ele não abre no menu: abre num **livro**.

> Os unicórnios sumiram das Terras Mágicas e só a Uni ficou. Atrás dos
> amigos, ela descobriu que cada um está preso atrás de uma porta trancada —
> e que cada porta pede o seu tanto de **chaves mágicas** 🔑. As chaves só
> aparecem para quem corre nas pistas do reino. Os outros cantos do reino (o
> País dos Doces, a Praia, a Noite) também estão fechados, cada um com o seu
> preço em chaves. E ninguém sabe **quem** trancou tudo: dizem que a resposta
> mora na torre da neblina, que só abre para quem vencer todas as fases.

São nove páginas, cada uma com uma figura grande em cima e duas ou três
frases embaixo — **mais duas que não vêm de graça** (ver *O fim do livro*). É o que dá sentido a tudo o que a criança vai encontrar
depois: por que se juntam chaves, por que os unicórnios e as pistas da loja
estão trancados, por que cada um custa um número diferente — e por que vale a
pena chegar até a fase 12.

### O fim do livro

A página *"Mas quem foi?"* pergunta quem trancou os amigos. A resposta existe,
mas só quando **os 21 unicórnios estiverem livres** — 743 chaves. Aí o livro
ganha duas páginas no fim, e o botão 📖 da tela inicial pisca avisando.

A condição é a própria história, não uma trava arbitrária: o Eco só sente
alegria no dia em que não sobrou nenhum amigo trancado. É por isso que a
página *"Mas quem foi?"* diz que a torre *"só abre no dia em que o último
amigo sair de trás da porta dele"*.

**As pistas não entram na conta**, de propósito: elas são lugares, não
amigos. Quem libertou os 21 merece o fim do livro mesmo que ainda vá comprar
a Caverna depois.

Quem trancou foi o **Eco** — e não por maldade. Ele era **invisível**, e só a
alegria podia deixá-lo visível; ninguém nunca o viu. Achou que, prendendo
todo mundo, teria amigos, e só ficou mais triste. Então espalhou as chaves
pelas pistas para que a **Uni, que é a alegria em pessoa**, o encontrasse.
Na última página ela abre a porta, chama ele para correr, e é aí que ele
fica visível pela primeira vez.

### Os ecos que se veem

O poder dele alcança as **duas** faixas vizinhas, então correm **dois ecos**,
um de cada lado: cópias translúcidas dele, meio passo atrás. Sem elas, os
itens da faixa ao lado sumiam sozinhos e ninguém entendia por quê.

Não são cópias congeladas nem clones: são unicórnios montados pelo mesmo
`createUnicorn`, animados pelo mesmo relógio. Como o `animateUnicorn` é
determinístico no tempo, os três galopam em sincronia de graça — e os ecos
recebem o tempo com **0,12 s de atraso**, que é o que faz parecerem eco e não
gêmeos. A pintura some: as dezenas de cores do original dão lugar a **um
material só**, translúcido, compartilhado pelos dois — e bem apagado (0,26 de
opacidade): a 0,45 os três competiam, e a criança perdia de vista qual deles
está controlando.

Custam 200 malhas (100 cada) sobre as 126 do personagem, num cenário de
~1100 — e só existem para um dos 22 unicórnios. Quem troca de personagem os
descarta junto (`disposeEchoes`).

### Quando o último amigo sai

Comprar o 21º unicórnio não termina numa etiqueta de "comprado". A compra
encadeia três momentos, sozinha: o portal daquele unicórnio abre como
sempre; ao fechar, **o livro abre na página nova** (a resposta que faltava);
e ao fechar o livro, **o portal do Eco abre**, com confete. Depois disso ele
já é o unicórnio escolhido, e a criança cai na tela inicial correndo com ele.

**E aí ele vira jogável.** O Eco é o 22º unicórnio e o único que **não se
compra**: na grade ele aparece com um 🏆 no lugar do preço, e a ficha dele diz
quantos amigos ainda faltam em vez de oferecer uma compra impossível.

Até lá ele é **um mistério de verdade**, e não um cadeado com nome: na grade
o retrato dele é uma **sombra escura** — bem diferente do desbotado que
marca os outros trancados, onde ainda dá para ver quem é —, e a ficha não mostra nome (só `❓ ???`),
nem história, nem poder, nem as pistas dele — só um recado dizendo que
alguém espera na torre da neblina. A voz também não fala o nome. Seria
estranho o jogo apresentar em detalhe justamente o unicórnio que ninguém
consegue ver. Quem
faz isso é o `earned: true` dos dados dele — sem esse caso, `isOwned` veria um
personagem sem preço e o daria de graça no primeiro dia. E `storyEndUnlocked`
ignora os `earned`, senão o Eco dependeria de si mesmo para existir.

Isso responde a pergunta que o jogo nunca tinha respondido — **de onde vêm as
chaves** — e dá um fim ao jogo inteiro, que antes simplesmente parava quando
não havia mais o que comprar. As duas
páginas ficam em `STORY_END` (`story.js`); quem decide se elas existem é o
`Game.storyEndUnlocked`, e o `storyEndSeen` do save é o que faz o 📖 parar de
piscar depois de lidas.

As onze ilustrações estão em `assets/story/` — as duas últimas, 10 e 11,
mostram o Eco em contorno luminoso na neblina e depois correndo visível ao
lado da Uni entre os portais abertos.

A história vive em `src/game/story.js` e a tela em `Game.showStory`:

- vira a página no botão grande, nas setas ⬅️ ➡️, tocando na figura ou com as
  setas do teclado;
- as bolinhas embaixo dizem de quantas páginas é o livro e em qual estamos —
  e levam direto para qualquer uma;
- o **Pular**, no canto da figura, fecha o livro de uma vez — para o adulto
  que já conhece a história ou para a criança que só quer correr; some na
  última página, onde não há mais o que pular;
- o ⬅️ do canto também fecha o livro, a qualquer momento;
- a página seguinte já vai baixando enquanto a atual é lida, para a virada
  ser instantânea;
- a música muda: enquanto o livro está aberto toca *Era uma vez* (`historia`
  em `music.js`), uma caixinha de música em fá maior a 80 bpm, mais lenta e
  mais baixa que qualquer tema de pista — a criança está lendo, ou ouvindo a
  voz do aparelho ler. Ao fechar o livro volta o tema da pista escolhida;
- com a **voz** ligada (no cantinho dos adultos), cada página é lida em voz
  alta — o livro funciona para quem ainda não lê; fechar o livro no meio de
  uma página (`speech.stop()`, chamada de `closeStory`) corta a fala ali —
  sem isso a voz continuava sozinha por cima do menu, lendo uma página que
  não estava mais na tela;
- fechar o livro grava `storySeen` no save. Da segunda vez em diante o jogo
  abre no menu, e a história volta pelo botão **📖 A história**, na tela
  inicial, quantas vezes a criança quiser.

### As figuras

As onze ilustrações estão em `assets/story/` (`1.webp` … `11.webp`, na ordem
das páginas). Foram geradas a partir dos prompts de
`docs/prompts-historia.md` e depois **otimizadas**: de 1586×992 em PNG
(13 MB no total) para 1280 px de largura em WebP, ~87 KB cada, **784 KB o
livro inteiro** — sem diferença visível, e é o tamanho certo para um jogo que
cabe todo no cache offline. Os PNGs originais ficam em
`assets/story/originais/`, fora do repositório (`.gitignore`), só para
gerar de novo se precisar:

```bash
cwebp -q 88 -resize 1280 0 -m 6 -sharp_yuv assets/story/originais/1.png \
      -o assets/story/1.webp
```

Cada figura também existe **desenhada por código**, em SVG, dentro do próprio
`story.js` — é como o livro nasceu, antes das ilustrações. Continua ali como
rede de segurança: se um arquivo faltar (deploy pela metade, cache
estragado), o `onerror` da imagem põe o desenho no lugar, em vez de deixar um
buraco no meio do livro. Não custa download nenhum, porque o SVG já está no
módulo. As peças são reaproveitadas entre as páginas (o unicórnio de perfil,
os morros, o arco-íris, a chave, a porta trancada, o portal de uma pista, a
torre da neblina, o selo de preço, o caminho das doze fases).

## A tela de carregamento

Antes de qualquer coisa aparecer, o navegador baixa **1,9 MB de three.js** e
só então o jogo monta 21 unicórnios, 18 pistas e o mundo 3D — tempo
suficiente, num celular, para uma criança achar que travou.

A espera é uma **barra de progresso, e quem a enche é a Uni**: ela galopa da
esquerda para a direita e vai deixando o arco-íris atrás de si. Não é uma
barra com um bichinho ao lado — o rastro colorido *é* o preenchimento, e ela
é sempre a ponta dele.

A Uni daqui é o **modelo 3D do jogo**, com o galope do jogo — mas **gravada**,
não tocada ao vivo. Rodar three.js na tela de carregamento seria esperar
1,9 MB de JavaScript justamente para cobrir a espera de 1,9 MB de
JavaScript: ela só entraria em cena no fim da espera, que é quando não faz
mais falta. E travaria junto com a thread principal, exatamente nos segundos
em que o jogo monta o mundo.

Gravada, ela corre **no primeiro quadro**, sem script nenhum, e continua
correndo enquanto o jogo trava a thread — quem desenha é o decodificador de
imagem do navegador. Pelo mesmo motivo o resto (céu, nome, barra e o
preenchimento) é HTML e CSS puros, no `index.html`: são animações de
`transform` e `width`, que rodam no compositor.

O nome é o **mesmo logo do lobby**: "Unicorn" em letras coloridas pulando em
onda e o "Rush" na fita torta, com as mesmas classes (`.lobby-logo`). No
lobby quem monta as letras é o JavaScript; aqui elas estão escritas à mão no
`index.html`, para aparecerem antes de qualquer script.

A tela sai quando as duas coisas já aconteceram: o navegador pintou a
primeira tela de verdade **e** passaram **3 segundos**. Com o jogo em cache
ele abre em poucas centenas de milissegundos, e sem esse mínimo a animação só
piscava: dava para ver que algo apareceu, não o quê. Quando o carregamento
demora mais que isso — primeira visita, celular devagar —, a conta dá zero e
ninguém espera um milissegundo a mais. O mínimo é o `ESPERA_MINIMA`, no
`src/main.js`.

### Regravar

```bash
npm run gravar-uni
```

O script abre `scripts/gravar-uni.html` num Chrome sem janela, põe o modelo
para galopar, colhe uma volta inteira de passada quadro a quadro e junta tudo
num WebP animado — `assets/loading/uni.webp`, 32 quadros a 24 fps, ~90 KB.
Para conferir antes de gravar, `npm start` e abrir
`http://localhost:5173/scripts/gravar-uni.html`, onde ela fica correndo.

A volta é exatamente `2π / 2.6` segundos — o ciclo de pernas do
`animateUnicorn` —, então o primeiro quadro é a continuação do último e o
laço não tem emenda. (Os balanços mais lentos, da cabeça, não fecham no mesmo
período: a diferença na emenda é de uns 2°, dentro do que já varia de um
quadro para o outro.)

Duas escolhas do enquadramento, que existem por causa da barra:

- a câmera fica do lado **direito** do modelo, para ela aparecer correndo
  para a direita — o sentido em que uma barra enche;
- a gravação **não tem o rastro de arco-íris** do jogo, porque quem marca o
  caminho já percorrido é o preenchimento da barra. Dois arco-íris no mesmo
  lugar brigavam.

O CSS assenta a Uni na barra a partir de duas medidas do quadro gravado: os
cascos ficam a **80%** da altura e o desenho começa a **13%**. É de onde saem
o `bottom` dela e a margem que a barra reserva acima de si — se mudar o
enquadramento, essas duas contas mudam junto.

## Dois idiomas

O jogo fala **português e inglês**. Na primeira abertura ele pergunta, antes
de qualquer outra coisa — antes até da história, que é o primeiro texto que
a criança encontra e não pode sair no idioma errado. Depois disso a troca
mora no botão 🌍 do menu, e a escolha fica no save.

O botão do idioma que o aparelho sugere já vem em destaque, mas quem decide
é quem está jogando: `navigator.language` diz a língua do celular, não a da
casa. E a tela de escolha é a única do jogo escrita **nos dois idiomas ao
mesmo tempo**, cada botão no seu — ela não pode depender de o leitor
entender o idioma em que ela está.

Logo depois do idioma, e só nessa primeira vez, vem uma segunda pergunta:
**🔊 Quer que eu leia os textos em voz alta?** — com **🔊 Sim, por favor** e
**🔈 Não, obrigada** do mesmo peso, e um aviso de que dá para trocar depois,
na **coroa 👑**, no cantinho dos adultos. É a mesma voz que lê a história
que vem a seguir e as fichas de unicórnio e pista (ver *A história* e o
cantinho dos adultos), então perguntar antes de tudo — e não deixar para
quem já está lendo achar o botão sozinho — é o que faz a voz servir a quem
mais precisa dela: quem ainda não lê. Onde o aparelho não tem voz nenhuma
(`canSpeak()` falso) a pergunta nem aparece: direto para a história. Quem
faz isso é o `Game.showVoiceInvite`.

### A chave é a própria frase

O costume em tradução é dar um código a cada texto (`menu.jogar`) e guardar
as duas versões numa tabela. Aqui a chave é **o texto em português**:

```js
t('Vamos correr?')                              // → "Shall we run?"
t('Faltaram {n} chaves na fase {fase}.', { n, fase })
```

Duas razões:

1. **o código continua legível.** `t('Vamos correr?')` diz o que aparece na
   tela; `t('menu.correr')` não diz nada sem abrir outro arquivo;
2. **frase sem tradução cai no português**, e não num código cru na tela de
   uma criança. Um unicórnio novo funciona no dia em que é escrito e espera
   a tradução sem quebrar nada.

O preço: mudar a redação em português *perde* a tradução daquela frase, que
volta a aparecer em português até alguém atualizar o dicionário. É visível
na hora — melhor do que silencioso.

Os buracos `{assim}` existem porque a ordem das palavras muda de um idioma
para o outro; o número nem sempre cai no mesmo lugar da frase.

### Os nomes são traduzidos

**Relâmpago** vira **Lightning**, não "Relampago". O nome é a primeira coisa
que conta quem é cada unicórnio, e um nome em português não conta nada para
uma criança inglesa. Ficam iguais só os que já são nome próprio nos dois
idiomas — Uni, Lulu, Coco.

O mesmo vale para as pistas (Geada → Frost, Parque → Carnival) e para os
nomes das músicas (Valsa de açúcar → Sugar waltz).

### Onde cada texto mora

| Onde | Como troca |
| --- | --- |
| Prosa dentro dos dados (`name`, `story`, `tagline`, `fala`…) | `traduzItens()` reescreve os campos **uma vez**, na troca de idioma |
| Frases da interface (`Game.js`, `ui.js`) | `t('…')` no lugar |
| Texto já escrito no `index.html` | marcado com `data-t`; `traduzHtml()` troca no DOM |
| A voz que lê em voz alta | a voz do aparelho, no idioma do jogo (`pt-BR` / `en-US`) |

Traduzir os dados **mutando as listas** foi o que evitou espalhar `t()` por
dezenas de lugares que leem `personagem.name`: o resto do jogo continua sem
saber que existe tradução. O português original de cada objeto fica guardado
num `WeakMap` antes da primeira troca — sem isso, ir e voltar de idioma
traduziria em cima do já traduzido e o original sumiria.

### O que o `npm run check` cobre

Como a chave é a própria frase, **um acento trocado faz a tradução sumir em
silêncio**: o jogo continua rodando e mostra o português. Por isso o teste
verifica, e falha:

- todo texto dos dados e da interface tem tradução (415 frases);
- nenhuma chave do dicionário deixou de bater com algum texto;
- **nenhuma chave repetida** — a segunda apaga a primeira quando o objeto é
  montado, e isso não dá erro nenhum. Foi assim que se descobriu que
  `'Pular'` era ao mesmo tempo o `aria-label` do botão de pulo e o botão de
  pular a história: em inglês um é *Jump* e o outro é *Skip*;
- ida e volta pt → en → pt devolve o português exato.

A primeira checagem (a de "todo texto dos dados tem tradução") só cobre o
que está listado ali dentro — `CHARACTER_LIST`, `TRACK_LIST`, `MODES`, os
power-ups, a música, o livro… Foi assim que os três **níveis de
dificuldade do Desafio** (`DIFFICULTY_LIST`, em `config.js`) ficaram sem
tradução por um tempo sem o teste acusar nada: a lista simplesmente não
estava na conta. O nome de cada nível (`nivel.name`) também precisou ir
para dentro de um `t(...)` no HTML das pílulas de velocidade — sem isso
`Devagarinho`/`Normal`/`Voando` continuavam em português mesmo com a
tradução no dicionário, porque ninguém pedia a tradução deles. Um lembrete
para o próximo campo de dados novo: além de traduzir, é preciso **entrar
na lista de `ver(...)`** do `npm run check` e ser lido com `t(...)` onde
aparece na tela.

O `manifest.webmanifest` é a única coisa que fica de fora: o navegador o lê
antes de o jogo abrir, então não há como escolher o idioma dele. A descrição
está nos dois.

## Vídeo de anúncio

```bash
npm run video               # o vídeo inteiro
npm run video -- --fotos    # uma foto de cada cena, para conferir o roteiro
npm run video -- --montar   # só remonta, reaproveitando os quadros já gravados
```

Sai `assets/video/unicornrush-anuncio.mp4`: 1080x1920, ~55 s, com som — o formato
de Reels, TikTok e Shorts. Precisa do **Google Chrome** e do **ffmpeg**
(`brew install ffmpeg`).

Ele abre com a **contagem do próprio jogo** — "3, 2, 1, Vai!", um número por
batida da música, com a pista ainda vazia e o portal de partida no chão.
Depois: onze das quinze pistas, uma corrida só de power-ups (Ímã, Pena
Mágica, Escudo e Bomba Arco-Íris, cada um posto na pista de propósito — ver
`__poderes`, em `scripts/video.js`), a grade dos 22 unicórnios rolando
inteira, a ficha de um deles, três páginas do livro e os três modos de jogo
em cartões. Fecha no letreiro com o endereço, que fica 7,3 s no ar.

### O jogo se grava sozinho

Não é uma filmagem da tela. O jogo abre num Chrome sem janela e o
`scripts/video.js` chama o `game.tick()` **na mão**, um por quadro, com o
relógio preso em 1/30 de segundo:

```js
game.renderer.setAnimationLoop(null);
game.clock.getDelta = () => 1 / 30;
```

Isso troca a pressa por qualidade. Sem GPU o three.js roda por software, uns
oito quadros por segundo, e uma filmagem sairia aos pedaços; chamando quadro
a quadro, cada um leva o tempo que tiver de levar e o vídeo sai liso, com
sombra e antisserrilhado ligados. De brinde, sai igualzinho toda vez que
roda.

A foto de cada quadro é da **página inteira** (`Page.captureScreenshot`, do
protocolo do DevTools), e não do `<canvas>`: é o que põe o HUD, os cartões e
o 3D no mesmo quadro.

Cada cena roda 900 quadros antes de valer — menos a da contagem, que é
justamente o primeiro instante da corrida. Não é enfeite: o mundo sorteia o
que nasce conforme a distância andada, e a primeira fileira de corações só
alcança o unicórnio depois de uns sessenta metros — gravando antes disso, o
anúncio abria com pista vazia e o HUD marcando zero.

### Quem joga

O `scripts/video-piloto.js`. Ele lê o `world.entities`, dá nota a cada faixa
pelo que vem chegando e vai para a melhor; quando o obstáculo não dá para
desviar, pula com o ápice em cima dele.

A decisão que mais mudou o resultado foi **encurtar o medo**. Com o perigo
pesando na conta a distância inteira, o piloto passava a corrida fugindo: em
Aventura nasce obstáculo em duas das três faixas a cada fileira, então há
sempre um lá longe empurrando ele para o lado, e ele terminava com um
coração pego e sete perdidos. Contando só o que está a menos de 0,95 s, ele
passou a pegar cerca de metade de tudo o que nasce na pista — e atravessou
as oito pistas do anúncio, a 18 de velocidade, sem perder uma vida.

### A trilha

`scripts/video-musica.html` monta um medley com os `THEMES` de verdade do
jogo — Campo, Frutas (três laços, o trecho mais longo), Campo — num
`OfflineAudioContext`, com bateria entrando por camadas, e devolve um WAV. Não há licença de música para
resolver: o jogo nunca teve arquivo de áudio, as melodias são notas MIDI em
osciladores (ver `src/game/music.js`), e o anúncio toca as mesmas.

### Os cortes caem no tempo

A duração de cada cena está em **batidas da música**, não em segundos (o
`ROTEIRO`, em `scripts/video.js`), e o quadro de cada corte sai do tempo
acumulado, arredondado uma vez só. Arredondar a duração de cada cena
separadamente somava o erro de todas elas, e no fim do vídeo os cortes já
estavam meio quadro atrás da música.

As três seções do medley são um número **inteiro** de laços do tema, e as
cenas de cada uma somam exatamente as batidas desse trecho — 32 do Campo,
48 das Frutas, 32 do Campo. É o que faz a virada de tema cair no corte, e
não no meio de uma pista.

### Duas animações que precisaram de rédea

Gravando quadro a quadro, o relógio da máquina não tem nada a ver com o
tempo do vídeo — e animação de CSS anda pelo relógio da máquina. Duas
apareceram tortas por isso:

- **os números da contagem** (`#contagem.pop`, meio segundo) sairiam num
  ponto qualquer a cada foto, tremendo. São **pausados e adiantados na mão**,
  com o `currentTime` no ponto exato do quadro: é a animação de verdade, do
  arquivo de estilo do jogo, no tempo do vídeo;
- **a página do livro**, que entra esmaecendo. A foto tirada logo depois de
  virar pegava o desenho lavado. Ali as animações são **terminadas na hora**,
  que é o que se quer de uma página que já virou.

### Os textos

`scripts/video-cartelas.html`, em HTML, capturados com fundo transparente e
sobrepostos pelo ffmpeg. Não é o `drawtext` do ffmpeg porque a Fredoka é um
`woff2`, que ele não lê — o texto sairia numa letra qualquer, que num
anúncio é o mesmo que sair errado. O letreiro do fim usa a foto que o
`npm run anuncio` gera, cortada por baixo: ela já traz o nome do jogo
pintado, e com o letreiro em cima ele apareceria duas vezes.

## Publicar (Vercel)

Está no ar em **<https://unicorn-rush-ten.vercel.app>**, e a Vercel publica
sozinha a cada push na `main` — não há passo manual depois do primeiro
deploy. Para conferir o que está lá fora sem abrir o navegador:

```bash
curl -s https://unicorn-rush-ten.vercel.app/src/game/version.js | grep -o "'[0-9.]*'"
```

Se o número não bater com o do `package.json`, o deploy ainda não terminou (ou
falhou).

O jogo é estático — não tem build, e o three.js já está em `vendor/`. Na
Vercel: *Add New… → Project* → importar o repositório e mandar **Deploy**.
Não precisa mexer em nada do *Application Preset* nem do *Build and Output
Settings*: o `vercel.json` já manda `"framework": null` (que é o antigo preset
"Other"), `"buildCommand": null` e `"installCommand": ""`, e o arquivo
sobrepõe o que estiver no painel — mesmo que ele mostre "Node", por causa do
`package.json`. Pelo terminal dá no mesmo: `npx vercel` e depois
`npx vercel --prod`.

O `vercel.json` também impede que o `sw.js`, o `index.html` e o
manifesto fiquem em cache longo — senão quem já abriu o jogo continuaria com
a versão velha mesmo depois de um deploy novo. O resto (módulos, three.js,
fonte, ícones) pode ser cacheado à vontade, porque quem controla isso é o
service worker.

**A cada deploy com mudanças, rode `npm run bump`** — é a versão dentro do
nome do cache, no `sw.js`, que faz o cache antigo ser descartado no aparelho
de quem já jogou (ver *Versão*, mais abaixo).

## Instalar no aparelho (PWA)

O UnicornRush é um **PWA**: dá para instalar na tela inicial do celular ou do
computador e jogar **sem internet**.

Quando o navegador permite, aparece um botão **📲 Instalar** no cantinho dos
adultos (o **👑** do cartão, segurando o dedo), que abre o convite de
instalação na hora. No iPhone, onde não existe esse convite, o mesmo botão
mostra o passo a passo (Compartilhar → Adicionar à Tela de Início). Se o jogo
já estiver instalado, o botão some sozinho.

Dá para instalar pelo navegador também:

- No Android/Chrome: abrir o jogo → menu → *Instalar app*.
- No iPhone/Safari: abrir o jogo → compartilhar → *Adicionar à Tela de Início*.
- No desktop (Chrome/Edge): ícone de instalar na barra de endereço.

Depois de instalado ele abre em tela cheia, com o ícone próprio e sem barra de
navegador. O `sw.js` guarda o jogo inteiro no aparelho na primeira visita
(HTML, CSS, fonte, os módulos e o three.js — nada vem de fora), então a partir
daí funciona offline. Ao mudar arquivos, é só trocar a `VERSION` no começo do
`sw.js`: o cache antigo é apagado sozinho.

## Virar app Android

O jogo é estático e não busca nada de fora — o three.js está em `vendor/` e o
`sw.js` guarda tudo no aparelho. É justamente o que os empacotadores Android
pedem, então existem três caminhos, do mais simples ao mais completo.

**1. PWA instalado — já funciona, sem mexer em nada.** É o que está descrito
na seção acima: Android/Chrome → menu → *Instalar app*. Vira ícone na gaveta,
abre em tela cheia e roda offline. Não é um app de Play Store, mas para jogar
em casa resolve.

**2. Capacitor → APK/AAB — um app Android de verdade.** O
[Capacitor](https://capacitorjs.com/) gera um projeto nativo com o jogo
embutido nos assets: não depende de servidor, de HTTPS nem de a hospedagem
estar no ar. Só precisa montar uma pasta `dist/` antes, porque o Capacitor
copia um diretório inteiro e a raiz do repo tem o `node_modules/`:

```bash
npm i -D @capacitor/cli @capacitor/core @capacitor/android
# um script "build" copia para dist/: index.html, style.css, fonts.css,
# manifest.webmanifest, sw.js, src/, vendor/ e assets/
npx cap init UnicornRush com.seudominio.unicornrush --web-dir dist
npx cap add android
npx cap sync && npx cap open android   # Android Studio → Build APK
```

Precisa de Android Studio e JDK 17. Dois ajustes que valem a pena: travar
`landscape` e o modo imersivo no tema/`AndroidManifest.xml`, e **não registrar
o service worker quando estiver rodando dentro do app** — os arquivos já são
locais ali, e o cache do `sw.js` só atrapalha na hora de atualizar.

**3. Bubblewrap / TWA — o site hospedado dentro de um app.** O
[Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) empacota a URL
publicada (a da Vercel) num app que é o Chrome sem barra de navegador. Fica
leve e sempre atualizado, mas exige o site em HTTPS e um
`.well-known/assetlinks.json` com o fingerprint da chave de assinatura; e se a
hospedagem cair antes da primeira visita, o app não abre.

Para este jogo o **Capacitor** é a escolha mais sensata: não há backend nem
conteúdo dinâmico, então embutir tudo deixa o app independente. Publicar na
Play Store depois é opcional (conta de desenvolvedor, US$ 25 uma vez) — um APK
assinado, instalado direto no aparelho, já basta para uso na família.

## Pintar

Uma área de colorir com os personagens, como em muitos apps infantis. Entra
pela bolha **🎨 Pintar** do lobby, que primeiro pergunta **como pintar**:
dois cartões grandes, 🖍️ Livre e 🔢 Por números, cada um com a mesma Uni
pintada do jeito do modo (`amostraDoModo` em `telaPintura.js`) — no Livre,
toda colorida com cores de brincadeira e uma fileira de bolinhas de cor; no
Por números, a crina pintada e o corpo e o fundo ainda brancos, com o número
numa bolinha, e bolinhas numeradas embaixo. Quem não lê entende pela figura,
e o toque fala o nome e o que se faz ali. **Na área de pintar não toca
música** (`music.silenciar()`): só os efeitos de pintar e a comemoração da
página pronta; o tema volta quando a criança sai para o lobby. Escolhido o modo, abre a grade
das páginas (o ⬅️ dela volta para a escolha); tocar numa
página abre a tela de pintar, que cobre o jogo inteiro (o desenho precisa de
todo o espaço para o dedo acertar as áreas).

| Arquivo | O quê |
| --- | --- |
| `src/game/pintura.js` | a lista `DESENHOS`, a paleta `CORES` e a divisão em áreas — sem tela, testada no `npm run check` |
| `src/game/telaPintura.js` | a tela: desenho com zoom, paleta, ↩️ Desfazer e 🗑️ Limpar, e as miniaturas da grade |
| `src/game/pinturaNumeros.js` | os gabaritos da pintura por números: a cor de cada área de cada página |
| `scripts/png.mjs` | leitor de PNG para os scripts (o `npm run check` divide as páginas de verdade) |
| `scripts/mapa-areas.mjs` | o mapa numerado das áreas de uma página, para montar o gabarito |
| `assets/pintar/*.png` | as páginas |
| `save.pinturas` | pintura livre: `{ [id]: { areas, cores: { [área]: índice } } }` |
| `save.pinturasNumeros` | pintura por números, no mesmo formato, com o índice na paleta do gabarito |
| `save.pinturaModo` | o último modo escolhido na grade: `'livre'` ou `'numeros'` |

**Dois modos**, escolhidos em cima da grade, e cada um é uma folha separada
do mesmo desenho:

- **🖍️ Livre**: 33 cores e a borracha, qualquer cor em qualquer área. As
  cores novas entraram no fim de `CORES` (o save guarda o índice); a ordem
  na tela, em arco-íris, é a de `ORDEM_PALETA`.

**A paleta é uma fileira só**, nos dois modos: rola com o dedo (swipe) e
tem setas nas pontas, que só aparecem do lado em que há mais cor escondida,
e a borda some num degradê. Deitado, vira uma coluna que rola para baixo. A
cor escolhida (inclusive a que o modo por números escolhe sozinho) rola
para a vista.
- **🔢 Por números**: a paleta é a do gabarito da página (de 6 a 15 cores),
  cada bolinha com o seu número, e cada área tem o número da cor certa
  escrito no meio. Só a cor certa pinta; a errada faz o som de "não". As
  áreas da cor escolhida ganham **um quadriculado cinza** (um tom claro da
  cor se confundia com o papel) e o número delas vem
  **numa bolinha da cor, maior, com contorno roxo**; os números das outras
  cores ficam menores e apagados. A cor que termina **sai da fileira** e a
  escolha passa sozinha para a próxima. O número fica do tamanho da área, nunca menor que
  ~11 px na tela; a área pequena demais fica sem número (o quadriculado
  mostra onde está) e ganha número quando o desenho é ampliado.
  **Toda área tem cor**, até as brancas: o `branco` do gabarito é um branco
  quase puro, com número. **As áreas miúdas** (o maior círculo de dentro
  menor que 0,65% da largura do desenho, que só se pintaria com uns 3× de
  zoom) **pintam-se sozinhas quando a criança termina a cor delas** —
  `automaticas()` e `completarMiudas()`; uma cor que só tem áreas miúdas já
  abre pronta. **15
  segundos sem acertar nenhuma área**, aparece uma mãozinha 👆 batendo em
  cima da maior área que ainda falta na cor escolhida (se ela estiver fora
  da vista ampliada, o zoom volta ao desenho inteiro); some no próximo
  acerto ou na troca de cor. **Página completa**: chuva de confete (a mesma
  do fim de fase, em `confete.js`), o "⭐ Pronto! Ficou lindo!" na tela e
  falado (se a voz estiver ligada), e a fileira de cores, já vazia, dá
  lugar ao botão **Escolher outro desenho**, que volta para a grade.

**Zoom só no desenho**, nos dois modos: pinça de dois dedos, um dedo
arrastando quando já está ampliado, rodinha ou duplo clique no computador
(até 6×). O resto da tela não mexe. Por isso a cor entra quando o dedo
**sobe** sem ter arrastado, e não quando encosta: senão o primeiro dedo de
uma pinça já pintava.

**Pintar por toque, não com pincel.** Para criança de 3 anos, o pincel
livre sai do contorno e borra tudo. Aqui ela escolhe a cor e toca numa área,
que se enche inteira. Um toque que cai em cima da linha vale a área mais
perto, porque dedo de criança é grosso.

**As páginas são desenhos contornados em PNG**, em `assets/pintar/`. A primeira tentativa
gerava o contorno a partir do modelo 3D, mas o resultado ficou fraco: linhas
facetadas, asa do lado de lá em "escadinha" e o corpo inteiro numa área só.

Como a página funciona:

1. O PNG é lido pixel a pixel: o que é escuro (luminância abaixo de 170) é
   **linha**, o resto é papel.
2. O papel é dividido em **áreas**, os pedaços cercados de linha, uma vez só,
   na abertura. O fundo em volta do desenho é uma área também. Pedacinhos
   com menos de 80 pixels (o brilho do olho) contam como linha.
3. Cada área **invade a linha em 4 pixels**, para a cor chegar até o meio do
   traço e não sobrar franja branca na borda suavizada.
4. A cor é desenhada embaixo e o PNG por cima, em **multiplicar**: o branco
   deixa a cor aparecer e a linha preta continua preta.

**Medido com o primeiro desenho (1312 × 1199, hoje `uni.png`):** 40 áreas para pintar,
preparadas em ~360 ms no computador. No celular deve passar de 1 s; se
incomodar, a divisão em áreas pode ser calculada antes e guardada junto do
desenho.

**Como os desenhos precisam ser:**

- **linhas fechadas**: uma brecha faz a cor vazar para a área vizinha;
- só contorno escuro sobre branco ou transparente, sem sombra, degradê ou
  textura;
- linhas firmes, de 6 a 10 px num desenho de ~2000 px;
- de 1500 a 2000 px no lado maior;
- direito de uso: para publicar na Play, os desenhos precisam ser nossos ou
  ter licença comercial.

**O que fica guardado.** A cor de cada área vai para o save a cada toque
(o índice na paleta, quase nada de espaço), e a pintura continua de onde
parou. O save guarda também quantas áreas o desenho tinha: se o PNG for
trocado e a divisão mudar, a página volta em branco em vez de sair com as
cores nos lugares errados. Por isso **a paleta só cresce no fim** — mudar a
ordem de `CORES` repinta o que já está guardado. Limpar também se desfaz,
para um toque sem querer não apagar a pintura inteira.

**Brechas se corrigem no PNG, não no jogo.** O jogo lê o desenho exatamente
como ele é. Tentamos fechar brechas sozinho, na hora de dividir as áreas, mas
adivinhar fechava também o que era aberto de propósito, como a espiral da
antena de uma borboleta. Então quem corrige é quem põe o desenho:

- procure as brechas que são erro, olhando onde duas áreas que deviam ser
  separadas pintam juntas; as mais comuns são o branco do olho aberto
  embaixo e a linha entre as pétalas que não chega no miolo da flor;
- feche cada uma desenhando um traço no PNG, da grossura da linha naquele
  ponto: fino na ponta de um arco, afinando como uma cunha entre pétalas;
- deixe abertas as linhas que só passam perto uma da outra.

Foi o que se fez nas páginas da Uni e do Sol: os olhos do Sol e as pétalas
das flores. Nos olhos da Uni, quem fechou foi o próprio desenho, refeito. E no
Polo Norte (`cena-polo`): o floco de neve do canto de cima, à direita, tinha
as duas pontas de baixo abertas (3 a 4 px) e o céu entrava no floco; dois
traços de 8 px fecharam.

**Pôr um desenho novo:**

1. Gere o desenho seguindo `docs/desenhos-personagens.md`: as regras de
   contorno, a ficha de cada unicórnio e duas cenas por personagem, com os
   prompts prontos (os retratos de referência ficam em
   `pintar/referencias/`, fora do git).
2. Salve em `assets/pintar/<id>-<cena>.png`, em tons de cinza (cabe em ~400 KB).
3. Acrescente a linha em `DESENHOS` (`pintura.js`). Com `personagem: '<id>'`
   a página só abre para quem já libertou aquele unicórnio; sem ele, é de
   todo mundo.
4. Monte o **gabarito** em `GABARITOS` (`pinturaNumeros.js`): gere o mapa
   com `node scripts/mapa-areas.mjs <id> > _mapa.svg`, abra no navegador
   e ponha cada número de área na cor dela. Toda área leva cor: o que é
   branco (o brilho e a parte branca do olho, as nuvens) vai em `branco`,
   que é a última cor da paleta; a pupila vai na cor do olho do personagem.
   Rode de novo: com o gabarito, o mapa sai
   pintado, para conferir de olho.
5. Acrescente o PNG na lista do `sw.js` e rode `npm run check`, que divide a
   página e confere se o gabarito tem toda área uma vez só.

**Mexeu no PNG, refaça o gabarito.** Os números das áreas seguem a ordem do
desenho: fechar uma brecha cria uma área nova e muda a numeração das que vêm
depois. O `npm run check` avisa (área sem cor, área que não existe). Foi o
que aconteceu no pomar do Sol: a copa da árvore vazava para o céu por duas
frestas (uma na beirada da imagem, outra encostada no chifre).

**Mais tarde:** salvar como imagem e imprimir no cantinho dos adultos; no
plano grátis e pago, as páginas seguem os personagens.

### Corrigir um gabarito (ferramenta, só no computador)

Com o `npm start` rodando, **http://localhost:5173/corrigir** abre a página
pintada com o gabarito de hoje. Clique numa área, que fica quadriculada de
rosa, e escolha a cor certa:

- uma das cores da página, com o mesmo número que aparece no jogo;
- outra tinta do jogo (`TINTAS`);
- ou uma cor nova em hexadecimal. Se o hex for igual a uma tinta que já
  existe, ele vira o nome dela.

Dá para deixar uma nota ("é a pata, não o fundo"). As áreas corrigidas
aparecem com ✎ e o número; "números das áreas" mostra o número de todas, e o
zoom ajuda nas pequenas. "Voltar ao gabarito" ou o ✕ da lista desfazem.

Tudo é gravado em **`pintar/correcoes.json`**, pelo `server.js` (rota
`/__correcoes`, que só aceita pedido do próprio computador):

```json
{ "lua-sonhos": { "areas": 69, "correcoes": {
    "54": { "cor": "lilasClaro", "antes": "branco", "nota": "…", "quando": "…" },
    "12": { "hex": "#aabbcc", "antes": "rosa", "quando": "…" } } } }
```

`areas` confere o PNG: se o desenho for trocado e a divisão mudar, as
correções antigas daquela página são descartadas na próxima gravação.

Para aplicar, `node scripts/aplicar-correcoes.mjs [id …]`: move cada área
para a tinta pedida no bloco da página em `pinturaNumeros.js` (a tinta que
fica vazia sai, a nova vai para o fim) e tira a página do `correcoes.json`.
Um hex que não é de nenhuma tinta trava a página: antes, acrescente a tinta
em `TINTAS`, com nome. Correção marcada sobre uma cor que o gabarito já
não tem é pulada, com aviso. Depois, a conferência de "Desenho novo de
pintar".

Na Vercel a página não grava nada e avisa que só funciona no computador. O
`.vercelignore` nem a publica, e o service worker não guarda nada dela em
cache.

## Grátis e pago (proposta, ainda não implementada)

Plano combinado em nov/2026 para publicar na Play Store: **grátis com uma
compra única** que libera o resto, sem anúncios e sem compras avulsas.

**A compra abre o reino, não pula a progressão.** Pistas e unicórnios
continuam custando chaves, e os enfeites continuam custando corações, como
hoje. O pacote só deixa a criança *alcançar* o que estava fora. Assim o
jogo continua sendo jogo depois da compra.

### Grátis: um jogo completo, menor

| O quê | Grátis |
| --- | --- |
| Pistas | 5: Campo, Doces, Vilarejo, Céu e Frutas (as mais baratas, até 10 🔑) |
| Fases | as 12 de cada uma: **60 fases** |
| Unicórnios | 8: Uni, Sol, Lua, Estrela, Lulu, Brasa, Chiclete e Musgo (até 23 🔑) |
| Modos | todos: Fases, Livre, Desafio e Aprender |
| Missão do dia e baú arco-íris | completos |
| Enfeites | uns 20 clássicos (laço, coroa, óculos, colares, flores, polainas, chifres simples) |
| Álbum | as 5 páginas das pistas grátis |
| História | os capítulos das pistas grátis |

Quem joga só a parte grátis termina pistas inteiras, ganha troféu e baú.
É um jogo inteiro, não uma demonstração.

### Pago: o pacote "🌈 Reino inteiro"

| O quê | No pacote |
| --- | --- |
| Pistas | as outras 13: Praia, Oceano, Noite, Geada, Vulcão, Parque, Espaço, Tempestade, Bruma, Caverna, Outono, Selva e Polo Norte (**156 fases**) |
| Unicórnios | os outros 14 (Onda a Pérola) e o Eco |
| Enfeites | os outros ~34: todas as asas, as caudas que trocam o rabo, os sapatos e os de Natal |
| Álbum | as outras 13 páginas |
| História | o final |

- **Preço:** compra única, de R$ 19,90 a R$ 24,90.
- **Vale para o aparelho:** todos os perfis do aparelho ficam liberados.
- **Restaurável:** a compra volta ao reinstalar, pela conta Google.

### Como o bloqueio aparece

- O que é do pacote **aparece nas grades**, com um 👑 pequeno no lugar do
  cadeado de chaves. A criança sabe que existe, mas **nunca vê preço nem
  botão de comprar**.
- Tocar num item com 👑 mostra uma frase amiga ("Essa pista é do Reino
  inteiro, peça para um adulto 👑"), sem insistir.
- A compra mora só no **cantinho dos adultos** (segurar o dedo no 👑). Lá
  ficam o preço, o botão de comprar e o "Restaurar compra".

### Regras que acompanham

- **Baú arco-íris:** sem o pacote, o baú só sorteia enfeites grátis.
- **Missões:** todas continuam possíveis só com o conteúdo grátis.
- **Quem já joga:** o que já foi comprado com chaves antes da divisão
  continua liberado. Ninguém perde nada na atualização.
- **Sem anúncios, sem compras avulsas, sem vender o baú.** Baú pago com
  prêmio sorteado é *loot box*, proibida para crianças no Brasil pelo ECA
  Digital (Lei 15.211/2025). Confirme a lei antes de publicar.

### O que falta para existir

1. Uma lista do que é do pacote, num lugar só.
2. O 👑 nas grades (pistas, unicórnios, enfeites e álbum) e a frase ao
   tocar.
3. A tela do pacote no cantinho dos adultos.
4. O filtro do baú.
5. A compra de verdade, pela Google Play Billing, depois de empacotar com o
   Capacitor (ver *Virar app Android*).
6. Decidir se a versão web fica toda grátis, como vitrine, ou segue a mesma
   divisão.

## Ícones

Os ícones do jogo **não são emoji do sistema**. Emoji é desenhado pela fonte
do aparelho: o mesmo 🔑 tem uma cara no Android, outra no iPhone e outra no
Windows — e os mais recentes (o 🫧 é de 2021) viram um quadradinho em aparelho
velho. Como o jogo é feito para instalar no celular, cada criança acabava
vendo um jogo um pouco diferente.

Em vez disso, o jogo carrega **ícones próprios, desenhados para ele**: 100
SVG em `assets/icones/` (~120 KB no total), todos no mesmo estilo do lobby —
formas gordinhas, contorno roxo-escuro arredondado, gradiente de cima para
baixo e um reflexo branco de bala de goma. Os botões (setas, play, pause,
✅, ➕, ℹ️…) são quadradinhos coloridos com o desenho em branco.

Os ícones são **desenhados por código**, em `scripts/icones/`: `base.mjs`
tem o kit (cores, contorno, reflexo, coração, estrela, espiral, lua
crescente…), e os desenhos ficam em `interface.mjs`, `natureza.mjs`,
`objetos.mjs` e `enfeites.mjs` (os enfeites e o álbum). Para mudar um ícone ou criar um novo, mexa lá e rode:

```bash
node scripts/icones/gerar.mjs                 # regrava assets/icones/*.svg
node scripts/icones/gerar.mjs folha.html      # e uma folha de prova com todos
```

A folha de prova mostra cada ícone grande e, no fim, todos no tamanho do jogo
sobre o cartão claro e sobre o roxo — é onde se vê se um desenho ainda lê em
28px. (Foi nela que o 👆 da primeira versão, com o dedo no meio de um punho
liso, apareceu lendo como outro gesto; agora o indicador fica na beirada da
mão, com as juntas dos outros dedos à vista.)

Antes eles eram o Fluent Emoji 3D da Microsoft em PNG; trocar por desenhos
próprios deu ao jogo uma cara só dele e cobriu os 16 emojis que ainda
dependiam da fonte do aparelho (🔄 🔀 ✏️ 🗑️ 🗣️ 👋 🎁 🌍 🍂 🦜 🪶 ℹ️ ❓ ➕ e as
bandeiras 🇧🇷 🇺🇸).

O código continua escrito com emoji de verdade: quem lê o fonte vê
`🔑 ${preco}`, e a troca acontece na hora de desenhar. Quem faz isso é o
`withIcons()` do `src/game/icons.js`, ligado nos poucos pontos por onde toda
a tela passa — o título, o texto, o bloco livre e os botões do
`ui.showOverlay`, mais o toast, as vidas, a carteira e os power-ups. Para
usar um emoji novo: desenhe o ícone em `scripts/icones/`, gere os SVG e
acrescente uma linha na tabela `ARQUIVOS` — o `sw.js` precisa da linha do
arquivo novo também, senão o jogo instalado abre offline sem ele.

O `npm run check` cobra isso: um emoji sem ícone em qualquer texto que vai
para a tela (o HTML, o `Game.js`, os dados de personagem, pista, power-up,
enfeite e figurinha) faz o teste falhar, dizendo o arquivo e a linha.

O `alt` de cada imagem é o próprio emoji: se um arquivo faltar, a tela volta
a mostrar o emoji do sistema em vez de deixar um buraco.

## Ícone do app

O logo é o `assets/logo.png` — a cabeça da unicórnia branca com o chifre
dourado e a crina em rosa, amarelo e azul. Ele aparece ao lado do nome nas
telas de escolha e no cartão *Sobre*.

O ícone do app (o que vai para a tela inicial do aparelho) é outra arte: a
Uni de rosto grande na frente de um arco-íris, sobre fundo roxo liso
(`#cb84fc`), pensada para continuar legível a 32 px. Os arquivos ficam em
`assets/icons/`: 64 para o favicon, 180 para o iOS, 192 e 512 para
instalar, e uma versão *maskable* com a arte a 78% sobre o mesmo roxo, para
o recorte redondo do Android não cortar o chifre. Para trocar, reduza a
arte quadrada para cada tamanho e monte a *maskable* com a mesma folga.

## Como jogar

```bash
npm install      # só na primeira vez
npm start        # abre http://localhost:5173
```

| Ação | Teclado | Celular / tablet |
| --- | --- | --- |
| Mudar de pista | ← → ou A / D | arrastar para o lado |
| Pular (e **pular duplo**) | Espaço, ↑ ou W — de novo no ar | tocar na tela, de novo no ar |
| Correr mais rápido (só na pista do unicórnio) | — | botão ⚡ abaixo do pause |
| Começar / recomeçar | Enter ou Espaço | botão na tela |
| Escolher (nas telas de escolha) | ← → · Enter continua | setas na tela ou tocar na opção |
| Ligar/desligar a música | — | botão 🔊 no HUD |
| Pausar | Esc ou P | botão ⏸️ no HUD |

No canto de cima à direita, embaixo do pause e do ⚡, fica o **velocímetro**:
o número que está passando e uma barrinha que enche conforme a corrida
acelera. Ela conta o empurrão do ⚡ no teto — senão grudaria no fim assim que
a velocidade máxima chegasse — e fica quente (amarelo → vermelho) perto do
limite. Aparece só durante a corrida.

Todo item que dá para pegar — coração, estrela, chave e power-up — tem um
**brilho** em volta, na cor dele, que respira devagar: de longe é o que a
criança enxerga primeiro. Os itens são espalhados (menos de um por linha da
pista), então vale a pena mudar de faixa para pegá-los.

O brilho ignora a névoa da pista de propósito (`fog: false`, em
`createGlow`) — é o que garante que ele apareça de longe em qualquer pista.
O corpo do item (o coração, a estrela, a chave, o desenho de cada power-up)
precisa da mesma isenção: sem ela, numa pista de névoa fechada como a Bruma
— que engole tudo aos 34, contra os 90 onde os itens nascem — o brilho já
aparecia lá longe, mas o desenho de dentro só surgia em cima da criança, e
sobrava uma bolinha de luz sem nada dentro até então. A névoa continua
escondendo o **obstáculo**, que é a mecânica da pista; o prêmio não tem
por quê.

Regras: cada 💗 vale 10 pontos, cada ⭐ vale 5 corações e 50 pontos.
Completar uma fase toca uma **fanfarra** — dó–mi–sol–dó subindo, com a última
nota segurada e um brilhinho por cima. É o som mais comprido do jogo de
propósito: é o único momento em que a criança ganhou alguma coisa.

No modo Desafio são 3 vidas — bater num obstáculo custa uma vida e dá alguns
segundos de invencibilidade. E a batida é bem sentida: **clarão vermelho** na
tela, **tremida** da câmera, **poeira** na cor do que foi atingido, o
**obstáculo sai voando girando** para trás e ficam **estrelinhas rodando** em
volta da cabeça do unicórnio enquanto ele pisca (o corpinho pisca, as
estrelinhas não). O recorde fica salvo no
navegador, um para cada modo.

A escolha de personagem, de pista e de modo fica salva no navegador para a
próxima vez (veja *O que o jogo lembra*).

O jogo é responsivo: no celular em pé a câmera abre o campo de visão e afasta
para as três pistas caberem na tela, o HUD encolhe, os botões de toque
aparecem sozinhos (embaixo no retrato, nos cantos no modo deitado) e o
desenho usa menos pixels e sombra menor para não engasgar.

No celular deitado a tela é baixa, e a pista passa a ocupar quase a altura
inteira — sobra pouco "céu" acima do horizonte. O toast de pegar um
power-up e os cartões de quem está ligado caíam bem em cima de onde os
obstáculos aparecem. Só nesse formato (`@media (orientation: landscape)
and (max-height: 620px)`, em `style.css`) o toast sobe para a faixa de céu
logo abaixo do HUD, e os cartões de power-up saem do centro e descem pela
beira esquerda da tela, embaixo de Pontos e Distância — ali é grama, não
pista.

**O toast em pé tinha o mesmo problema, só que escondido.** `top: 38%` da
altura da tela parecia ficar "à meia altura, sem incomodar ninguém" — e
até ficava, numa tela baixa. Numa tela alta (a maioria dos celulares em
pé), 38% caem bem no meio do corredor da pista, onde a criança olha para
ver o que vem, e o aviso tapava a visão bem na hora de decidir a faixa.
`#lesson-box` (a faixa da lição do Aprender) já não tinha esse problema
porque nunca usou porcentagem de altura — fica perto do HUD
(`top: clamp(178px, 45vw, 224px)`), que é uma distância parecida em
qualquer tamanho de tela. O toast passou a seguir o mesmo endereço
(`top: clamp(150px, 38vw, 200px)`, e um pouco mais abaixo quando a faixa
da lição também está na tela), então agora ele sobe para o céu tanto em pé
quanto deitado.

Nas telas de escolha o cartão nunca cobre a tela inteira: em pé ele ocupa no
máximo dois terços, as fichas ficam sempre numa linha só e a câmera da
pré-visualização se afasta um pouco — assim a criança vê a pista e o
personagem girando enquanto escolhe. Nas telas com muito conteúdo (fases,
estatísticas) o miolo do cartão rola por dentro e os botões continuam à
vista.

## Estrutura

```
index.html            página + HUD
style.css             visual do HUD e das telas
manifest.webmanifest  dados do app instalável (nome, ícones, cores)
sw.js                 service worker: guarda o jogo para rodar offline
assets/logo.png       logo do jogo (dele saem todos os ícones)
docs/prints/          capturas das pistas usadas aqui no README
docs/prompts-historia.md  prompts para gerar as figuras da história no ChatGPT
assets/icons/         PNGs do ícone para instalar no aparelho
assets/icones/        os ícones do jogo, em SVG (gerados por scripts/icones/)
assets/story/         as nove ilustrações do livro da história (WebP)
assets/loading/       a Uni galopando na tela de carregamento (WebP animado)
fonts.css             fonte Fredoka hospedada localmente
assets/fonts/         arquivos .woff2 da Fredoka (SIL Open Font License 1.1)
server.js             servidor estático mínimo (sem dependências)
vendor/               cópia do three.js (para rodar sem build)
src/
  main.js             inicialização
  game/
    config.js         todos os números ajustáveis (velocidade, pulo, cores…)
    levels.js         a tabela das 12 fases (uma curva, progresso por pista)
    tracks.js         as quatro pistas (céu, luz, chão, enfeites, obstáculos)
    music.js          as músicas tema, uma por pista
    storage.js        o save: escolhas, nível, recordes e estatísticas
    Game.js           cena, câmera, estado do jogador, laço principal
    telas/            telas que vivem sozinhas, tiradas do Game.js (métodos
                      do Game, acoplados com Object.assign(Game.prototype…))
      album.js        álbum de figurinhas, figurinha aberta, cartão na pista
      enfeites.js     enfeitar o unicórnio, provador e compra
      bau.js          missão do dia e baú arco-íris
      loja.js         loja de poderes e compra com chaves
      pintar.js       escolha do modo e grade de desenhos de pintar
      tempo.js        limite de tempo por dia: aviso, Uni da bola, portão
      copia.js        guardar e restaurar a cópia de segurança
      trilha.js       a trilha das fases de cada pista
      historia.js     o livro da história
      boasvindas.js   primeira vez: idioma, convite da voz e do Aprender
      perfis.js       criar, trocar e apagar perfil
      adultos.js      cantinho dos adultos, sobre, estatísticas, versão nova
      escolhas.js     modo, grade e ficha de unicórnios e pistas, revelação
      licao.js        o modo Aprender (as aulas)
    tempo.js          o relógio do tempo de jogo (só com o jogo à vista)
    world.js          pista rolando, spawn de itens e obstáculos, partículas
    input.js          teclado, arrastar e botões de toque
    install.js        o convite de instalar o PWA (e o passo a passo no iPhone)
    audio.js          efeitos sonoros gerados na hora (WebAudio)
    haptics.js        vibra o aparelho ao bater ou pegar power-up (Android só)
    icons.js          troca os emoji do código pelos ícones de assets/icones/
    speech.js         lê em voz alta, com a voz do aparelho
    falas.js          monta as frases que a voz diz
    story.js          a história em nove páginas (texto, imagem e o SVG reserva)
    ui.js             ponte com o HUD e com as telas de escolha
  models/
    characters.js     os quatro personagens (cores, asas, marca, rastro, história)
    unicorn.js        monta o modelo 3D a partir de um personagem + galope
    portraits.js      retratos de perfil dos personagens, tirados dos modelos,
                      e a fila de fotos (enfeites, figurinhas)
    fotosGuardadas.js as fotos tiradas, guardadas no aparelho por versão
    trackPortraits.js miniatura de cada pista, montada com o cenário dela
    powerups.js       escudo, ímã, turbo e vida extra (modelo + efeito)
    auras.js          o efeito visual de cada power-up no personagem
    rainbowTrail.js   rastro de arco-íris que segue o caminho percorrido
    collectibles.js   coração, estrela e chave mágica
    accessories.js    os enfeites (laço, coroa, óculos…) e como vestir
    stickers.js       as figurinhas do álbum e os cartões da pista (dourado,
                      prateado e arco-íris), e a cena das arco-íris
    figurinhasNovas.js os dados das prateadas e das histórias arco-íris
    poses.js          as poses paradas do unicórnio (figurinhas prateadas)
    scenery.js        enfeites (árvore, flor, cogumelo, cristal, pirulito,
                      cupcake, bengala, pinheiro…), obstáculos, nuvens,
                      arco-íris, lua, estrelas, montanhas, o chão, as placas
                      de distância e a faixa do recorde
scripts/smoke-test.js monta tudo fora do navegador (npm run check)
scripts/conferir-telas.mjs abre cada tela num Chrome sem janela (npm run check:telas)
tests/               testes do node:test: storage, relógio do tempo, texto (npm test)
scripts/gravar-uni.html  o modelo 3D da Uni galopando, quadro a quadro
scripts/gravar-uni.js    grava esses quadros no WebP do carregamento
scripts/anuncio.html     os 22 unicórnios posando atrás do letreiro
scripts/anuncio.js       exporta essa cena no PNG de divulgação
scripts/video.js         o vídeo de anúncio: grava o jogo e monta (npm run video)
scripts/video-piloto.js  quem joga as corridas do vídeo
scripts/video-musica.html a trilha do vídeo, um medley dos temas do jogo
scripts/video-cartelas.html os textos e o letreiro do fim
```

Todos os modelos 3D são gerados por código a partir de formas simples
(esferas, cones, cápsulas) e de curvas 2D extrudadas — por isso o jogo
carrega instantaneamente e é fácil de ajustar. Os **ícones** também são
desenhados por código (ver *Ícones*). A única exceção é a fonte **Fredoka**
(Google Fonts, SIL Open Font License 1.1), guardada dentro do repositório
para o jogo funcionar sem internet.

## Versão

A versão aparece no cartão *Sobre*, dentro do jogo, e no pé da tela de
carregamento — é assim que se sabe o que está instalado no aparelho de uma
criança quando algo não bate.

Ela vive em quatro lugares, e **um script mantém todos em sincronia**:

```bash
npm run bump              # 0.3.0 → 0.3.1   (correção, ajuste pequeno)
npm run bump -- minor     # 0.3.1 → 0.4.0   (personagem, pista, mecânica nova)
npm run bump -- major     # 0.4.0 → 1.0.0   (mudança grande de como se joga)
npm run bump -- 1.4.2     # exatamente essa
```

| Arquivo | Para quê |
| --- | --- |
| `src/game/version.js` | o número que o cartão *Sobre* mostra |
| `package.json` | a versão do pacote |
| `sw.js` | o nome do cache offline |
| `index.html` | o número no pé da tela de carregamento (escrito no HTML para aparecer antes do JavaScript) |

O `sw.js` é o mais importante: **o nome do cache carrega a versão**, e é a
troca dele que faz o aparelho de quem já jogou descartar os arquivos antigos.
Sem subir a versão, quem já abriu o jogo continua com o código velho mesmo
depois de um deploy novo.

### O botão "Atualizar"

Quando existe versão nova publicada, o worker novo **instala e espera** — o
`sw.js` não chama `skipWaiting()` no install de propósito. A página aberta
segue inteira no cache velho, consistente, e aparece um **🔄 Atualizar**: um
botão miúdo ao lado de *Estatísticas* e *Sobre* no hub, e um botão grande no
cartão *Sobre*, ao lado da versão. Tocar nele manda o worker assumir e o jogo
recarrega **uma vez** — antes disto era preciso recarregar duas.

A checagem não depende de navegar: o `src/game/update.js` chama
`registration.update()` quando o app volta do fundo e a cada quinze minutos,
porque num app instalado a sessão dura horas. O `vercel.json` já serve o
`sw.js` com `max-age=0, must-revalidate`, que é o pré-requisito para isso
funcionar.

Na primeira visita nada aparece: o worker que entra não é atualização, é a
instalação.

O script confere os três antes de escrever qualquer um e recusa se estiverem
em versões diferentes — melhor falhar do que deixar um para trás. **Todo
commit que muda o jogo deve subir a versão**; a regra também está no
`CLAUDE.md`, para quem mexer no projeto depois.

## Testes

| Comando | O que faz | Precisa de |
| --- | --- | --- |
| `npm run check` | o teste de fumaça (`scripts/smoke-test.js`) e depois os testes de `tests/` | só o Node |
| `npm test` | só os testes de `tests/` (rápidos, menos de 1 s) | só o Node |
| `npm run check:telas` | abre cada tela do jogo num Chrome sem janela, nos dois idiomas, e falha se alguma der erro | o Google Chrome |
| `npm run cobertura` | roda o check e os testes medindo quanto do código cada um passa | só o Node |

- **O teste de fumaça** monta todos os modelos, simula as fases, a missão
  do dia e a pintura, e confere tradução e ícones (ver "O que o `npm run
  check` cobre").
- **Os testes de `tests/`** usam o `node:test`, que já vem no Node (nada a
  instalar). Cobrem o que o jogo guarda no aparelho (`storage.js`: perfis,
  cópia de segurança, tempo por dia), o relógio do tempo de jogo
  (`tempo.js`) e os ajudantes de texto (`texto.js`). O
  `tests/aparelho.js` faz um `localStorage` de mentira e reabre o
  `storage.js` do zero, como o jogo abrindo num aparelho; o relógio usa o
  `mock.timers` do Node para virar o dia e o tempo passar.
- **O `check:telas`** (`scripts/conferir-telas.mjs`) sobe um servidor e um
  perfil de Chrome só dele: não mexe no jogo de ninguém. Tela nova entra na
  lista `PASSOS`. Leva cerca de um minuto e meio.

Regra nova que mexe com o progresso (o que fica guardado, o que se perde)
ganha teste em `tests/`.

## Atalhos de teste

No console do navegador (o jogo expõe `window.game` e mais quatro atalhos),
para experimentar a loja sem ter de jogar tudo antes:

```js
chaves(500)   // guarda 500 chaves mágicas (e salva)
destravar()   // libera todos os unicórnios e todas as pistas
zerar()       // devolve o save ao começo: uma Uni, um Campo, zero chaves
musicaLeve()  // liga o modo leve da música (com false, desliga)
game          // o jogo inteiro, para bisbilhotar
```

Não existe tela para isso de propósito — são para quem está mexendo no
código, não para quem está jogando.

## Modo teste

Nas **Estatísticas** há um botão **🧪 Modo teste**. Ligado, ele:

- **libera todos os unicórnios e todas as pistas**, sem escrever nada na loja
  — então desligar devolve as compras de verdade;
- **não guarda nada**: chaves, fases, recordes, contagens, compras. O save da
  sessão continua mudando (a corrida funciona igual, as chaves entram, as
  fases abrem), mas nada disso vai para o aparelho.

Ligar e desligar **recarrega o jogo**, de propósito: ao ligar para a sessão
começar limpa, e ao desligar para jogar fora tudo o que aconteceu durante o
teste, que só existia na memória.

A implementação é uma linha no `update()` do `storage.js` — no modo teste ele
muda o save da sessão e **não persiste**. A única coisa que o modo grava é a
própria chave `testMode`, e ela é escrita direto no que está guardado, sem
passar pelo save da sessão, que está sujo de propósito.

Enquanto está ligado, um selo **🧪 teste** fica ao lado do nome do jogo:
esquecer que o modo está ligado é achar que o progresso sumiu.

## Ajustes rápidos

Quase tudo que muda a sensação do jogo está em `src/game/config.js`:
velocidade inicial e máxima, força do pulo, gravidade, distância entre as
linhas de itens, número de vidas e a paleta de cores.

```bash
npm run check        # testa a montagem dos modelos e 10s de mundo, sem navegador
npm run sync-three   # recopia o three.js para vendor/ após atualizar a dependência
```

## Próximos passos possíveis

**Power-ups novos** (ideias que ficaram de fora quando o 🐢 Desacelerador
deu lugar ao ✖️ Dobro):

- 🍬 **Mágica Doce**: por 8 s, os obstáculos que o unicórnio toca viram
  corações em vez de causar dano (proteção como o Escudo, mas com recompensa).
- 🍀 **Trevo da Sorte**: por 8 s, as chaves aparecem muito mais na pista
  (já existe o `keyLuck` da Pérola). Mexe na economia das chaves.


Ideias levantadas avaliando o jogo (nov/2026), do que traz a criança de volta
ao que deixa a corrida mais viva:

- [x] 🎀 **Acessórios** para os unicórnios (chapéu, laço, coroa, óculos),
  comprados com **corações** — a segunda moeda, já que hoje eles só viram
  pontuação.
- [x] 📒 **Álbum de figurinhas**: um bicho ou objeto raro na beira da pista
  (papagaio, disco voador, formiga) vale figurinha ao passar perto; uma
  página por pista.
- [x] 🎯 **Missão do dia**: uma meta por dia, com ícones e lida em voz alta;
  7 dias seguidos valem um baú arco-íris.
- [ ] 🌈 **Trechos especiais**: alguns segundos em que a pista vira outra
  coisa (ponte de arco-íris só com estrelas, túnel escuro, trecho voando).
  Feita a **Ponte de Arco-Íris** (`TRECHO` em `world.js`): em metade das
  corridas, uma vez só, umas 24 linhas (~15 s) com chão de faixas coloridas, arcos por cima,
  nenhum obstáculo e estrelas serpenteando. No meio dela a estrada **alarga
  para cinco faixas** (`LANES_PONTE`; o Game lê `world.ponteLarga` em
  `faixas()`), com duas trilhas de estrelas espelhadas que se cruzam, e a
  câmera acompanha mais de perto o lado. Entrando, a faixa do unicórnio é
  renumerada (o meio continua o meio); saindo de uma ponta, ele escorrega
  para a faixa de fora das três. Em metade das pontes (`TRECHO.bau`) vem um
  **baú arco-íris** brilhando numa faixa livre do miolo: pegar soma um baú
  em `save.baus`, o mesmo da missão, que abre na bolha 🎯 (`collectBau`); o nome aparece na
  tela ao entrar. Quando o chão da ponte chega ao unicórnio, a **terra
  afunda** (o chão, a serra, o cenário, os bichinhos e as placas ficam no
  grupo `world.terra`) e sobe um **mar de nuvens** em volta: ele corre pela
  ponte flutuando no céu, ao som do tema `ponte` (`music.js`, Mi maior, com
  harpinha). No fim da ponte a terra volta e o tema da pista também. O cenário do trecho fica em `world.paisagem`, fora de
  `entities` (não é coletado, nem puxado pelo ímã, nem bate). Os outros
  tipos entram no mesmo `spawnTrechoRow`.
- [ ] 🎶 **Fileiras que tocam música**: cada coração de uma fileira toca uma
  nota da música da pista; a fileira inteira fecha uma frase.
- [ ] 🐦 **Cenário que reage**: o papagaio levanta voo, a formiga corre, o
  balão sobe quando o unicórnio passa.
- [ ] 🦄 **Amigo que corre junto**: um unicórnio já resgatado acompanha a
  corrida e às vezes ajuda.
- [ ] 👻 **Correr contra o próprio recorde**: um fantasma refaz a melhor
  corrida daquela pista.
- [ ] mais modos na mesma estrutura de `MODES` (ex.: "corrida contra o relógio")
- [x] 🎨 **Área de pintar**: páginas de colorir em PNG, pintadas por toque
  (ver *Pintar*). Falta desenhar as páginas dos outros personagens.
- [ ] 🌈 **Grátis e pago**: 5 pistas grátis e o pacote "Reino inteiro" numa
  compra única (ver *Grátis e pago*).
