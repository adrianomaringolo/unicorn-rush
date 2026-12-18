// Os unicórnios jogáveis.
//
// Cada personagem descreve as cores do corpo, o estilo do chifre, das asas e
// da marca na anca, as cores da crina, o rastro que ele deixa na pista e a
// `aura` — o que fica voando em volta dele enquanto corre (raios no
// Relâmpago, folhinhas no Musgo, gelo no Floco; ver characterAura.js).
// O modelo 3D é o mesmo código (src/models/unicorn.js) montado com estes
// valores — por isso dá para inventar um personagem novo só acrescentando
// uma entrada aqui.
//
// Só a **Uni** vem liberada. Todo o resto tem `price` e é trocado por chaves
// mágicas 🔑 (as chaves ficam guardadas para sempre; ver Game.buyItem).
//
// O elenco planejado é de CHARACTER_SLOTS unicórnios: os que ainda não
// existem aparecem na grade como espaço vazio, para a criança ver que tem
// mais coisa vindo.

export const CHARACTERS = {
  uni: {
    id: 'uni',
    name: 'Uni',
    emoji: '🌈',
    menina: true,
    eye: 0x2f6fd4,   // azul, como na ilustração do livro
    // Um tico mais infantil que os adultos: cabeça e olho maiores, perna
    // mais curta. Não chega perto da Lulu, que é o bebê de verdade.
    proportions: { head: 1.12, legs: 0.9, eye: 1.15 },
    title: 'a unicórnia arco-íris',
    story: 'Uni nasceu na ponta de um arco-íris, num dia de sol com chuva. '
      + 'Onde ela pisa fica colorido, e ela adora dividir corações com quem encontra pelo caminho.',
    body: 0xfffaff,
    hoof: 0xffc9de,
    muzzle: 0xff9dc0,
    horn: { color: 0xffd166, length: 0.62, radius: 0.09 },
    hair: [0xff8fb1, 0xffd166, 0x8ce99a, 0x74c0fc, 0xb197fc],
    wing: { style: 'feather', colors: [0xfdf3ff, 0xf3e6ff, 0xe9dcff, 0xf0d9fb, 0xffd8ef, 0xffc9e6, 0xffbfe0] },
    mark: { shape: 'rainbow', color: 0xff8fb1 },
    // o arco-íris do Campo é dela
    fast: ['campo'],
    aura: { kind: 'faisca', color: [0xff7b9d, 0xffe36b, 0x8ce99a, 0x74c0fc, 0xc09cff], count: 10 },
    trail: { colors: [0xff7b9d, 0xffb26b, 0xffe36b, 0x8ce99a, 0x74c0fc, 0xc09cff], width: 0.8 },
  },

  sol: {
    id: 'sol',
    name: 'Sol',
    emoji: '☀️',
    title: 'o unicórnio do amanhecer',
    story: 'Sol acorda antes de todo mundo para acender o dia. '
      + 'Quando ele galopa, deixa um rastro morninho de laranja e dourado que faz as flores abrirem.',
    price: 3,
    body: 0xfff1d6,
    hoof: 0xffb570,
    muzzle: 0xffa96b,
    horn: { color: 0xffab1f, length: 0.55, radius: 0.11, glow: true },
    hair: [0xffb02e, 0xffd75e, 0xff7a3c, 0xffe9a3, 0xff9433],
    wing: { style: 'ray', colors: [0xfff3c4, 0xffe38a, 0xffcf5c, 0xffb92e, 0xffa11f] },
    mark: { shape: 'sun', color: 0xffab1f },
    // o sol mora no Céu, amadurece as Frutas, e o rastro dele — "laranja e
    // dourado" — é a mesma cor do tapete de folhas do Outono
    fast: ['ceu', 'frutas', 'outono'],
    // O dia dele é mais longo: os power-ups duram metade a mais.
    powerTime: 1.5,
    power: 'os power-ups duram mais tempo com ele',
    aura: { kind: 'faisca', color: [0xffd75e, 0xffb02e, 0xfff3c4], count: 9 },
    trail: { colors: [0xfff0b0, 0xffd75e, 0xffb02e, 0xff9433, 0xff7a3c, 0xffc46b], width: 0.8 },
  },

  lua: {
    id: 'lua',
    name: 'Lua',
    emoji: '🌙',
    menina: true,
    title: 'a unicórnia da noite',
    story: 'Lua só sai quando o céu escurece, para cuidar dos sonhos de quem dorme. '
      + 'Seu rastro é um pedacinho de céu estrelado, e ela conhece todos os atalhos da noite.',
    price: 5,
    body: 0xe9e6ff,
    hoof: 0xb0a6f0,
    muzzle: 0xb9aef5,
    horn: { color: 0xd7dcff, length: 0.66, radius: 0.085, glow: true },
    hair: [0x6d7fe0, 0x9a7ae0, 0x5b6bd6, 0xbcaef5, 0x7a5cc4],
    wing: { style: 'veil', colors: [0xdfe4ff, 0xc9d0ff, 0xb4b9ff] },
    mark: { shape: 'moon', color: 0xbcaef5 },
    // a Noite é a hora dela, e a Geada tem o mesmo silêncio
    fast: ['noite', 'geada'],
    // Na pista Noite ela brilha mais que o padrão de lá (0,34): é a própria
    // unicórnia da noite, não só mais uma pegando o brilho da pista.
    nightGlow: 0.62,
    // Conhece os atalhos: o item mais perto de cada faixa vem até ela,
    // sempre — nas três ao mesmo tempo, além do que ela pega no caminho.
    laneMagnet: 7,
    power: 'ela puxa até um item de cada faixa para perto',
    aura: { kind: 'faisca', color: [0xe3dcff, 0xbcaef5, 0xfff6bf], count: 8 },
    trail: { colors: [0xe3dcff, 0xbcaef5, 0x9a7ae0, 0x6d7fe0, 0x5b6bd6, 0x8ea3ff], width: 0.75 },
  },

  brasa: {
    id: 'brasa',
    name: 'Brasa',
    emoji: '🔥',
    eye: 0xffd166,   // âmbar de brasa
    title: 'o unicórnio de fogo',
    story: 'Brasa é o maior da turma e corre tão rápido que a crina dele pega fogo. '
      + 'Onde ele passa fica um caminho de brasas quentinhas que some devagar.',
    price: 14,
    body: 0x3a2f3f,
    hoof: 0xff8a3c,
    muzzle: 0xff6b3c,
    horn: { color: 0xffb02e, length: 0.78, radius: 0.1 },
    hair: [0xffd166, 0xff8a1f, 0xff4d1f, 0xffb02e, 0xff6b0f],
    // Asa bem grande: o maior da turma tem a envergadura para combinar.
    wing: { style: 'ray', colors: [0xff4d1f, 0xff7a1f, 0xffab1f, 0xffd166, 0xfff0a8], scale: 1.6 },
    mark: { shape: 'flame', color: 0xff8a1f },
    // Macho grandão: maior que os outros e de pernas compridas.
    scale: 1.18,
    proportions: { head: 0.95, legs: 1.1, eye: 0.9 },
    fiery: true,          // crina e rabo com labaredas (ver unicorn.js)
    voice: 0.8,           // voz mais grave que a dos outros
    // o Vulcão é a casa dele, e as brasas iluminam a Noite
    fast: ['vulcao', 'noite'],
    // Corre tão rápido que a crina pega fogo: a velocidade sobe 60% mais
    // depressa. Mais ponto por segundo, e mais obstáculo também.
    speedRamp: 1.6,
    power: 'ele ganha velocidade muito mais rápido',
    aura: { kind: 'faisca', color: [0xff7a3c, 0xffb02e, 0xff4d2e], count: 10, scale: 0.9 },
    trail: { colors: [0xfff3c4, 0xffd166, 0xffab1f, 0xff7a1f, 0xff4d1f, 0xff2f0f], width: 1.05 },
  },

  lulu: {
    id: 'lulu',
    name: 'Lulu',
    emoji: '🤍',
    menina: true,
    title: 'a unicórnia bebê',
    story: 'Lulu é a menorzinha do grupo e ainda está aprendendo a voar. '
      + 'Ela é branquinha como nuvem e deixa um fiozinho de brilho por onde passa.',
    price: 10,
    body: 0xffffff,
    hoof: 0xffd9e8,
    muzzle: 0xffc2dc,
    horn: { color: 0xfff0c9, length: 0.34, radius: 0.085 },
    hair: [0xffcfe4, 0xcfe6ff, 0xffeec2, 0xe3cfff, 0xffdcec],
    // Asa bem pequena: ela ainda está aprendendo a voar (ver a história).
    wing: { style: 'feather', colors: [0xffffff, 0xfff6fb, 0xffe9f4, 0xf2f6ff, 0xffeef8], scale: 0.5 },
    mark: { shape: 'heart', color: 0xffb3d1 },
    // Bebê: pequenina, cabeçuda e de perninhas curtas.
    scale: 0.78,
    proportions: { head: 1.35, legs: 0.72, eye: 1.35 },
    voice: 1.5,          // voz de bebê: sons de coleta bem mais agudos
    // É a bebê: todo mundo cuida dela, então corre com uma vida a mais.
    extraLives: 1,
    power: 'ela corre com uma vidinha extra',
    // branquinha como as nuvens do Céu
    fast: ['ceu'],
    aura: { kind: 'bolha', color: [0xffe3f4, 0xffffff], count: 7, opacity: 0.55 },
    trail: { colors: [0xffffff, 0xfff2f8, 0xffe4f1, 0xeaf3ff, 0xfff8e6, 0xfdefff], width: 0.3 },
  },

  estrela: {
    id: 'estrela',
    name: 'Estrela',
    emoji: '⭐',
    menina: true,
    title: 'a unicórnia que caiu do céu',
    story: 'Estrela caiu do céu numa noite de agosto e resolveu ficar para brincar. '
      + 'Ela brilha tanto que as estrelinhas da pista aparecem só para correr junto.',
    price: 8,
    body: 0xfff8e6,
    hoof: 0xffe08a,
    muzzle: 0xffd9a8,
    horn: { color: 0xffe066, length: 0.7, radius: 0.085 },
    hair: [0xffe066, 0xfff0f6, 0xbfe3ff, 0xffd9ef, 0xfff3b0],
    wing: { style: 'feather', colors: [0xffffff, 0xfff8dd, 0xfff0b0, 0xffe9a3, 0xffe066, 0xfff0f6, 0xffd9ef] },
    mark: { shape: 'star', color: 0xffd166 },
    // ela caiu de lá: no Espaço está em casa
    fast: ['espaco', 'noite'],
    // As estrelinhas da pista são parentes dela: valem o dobro.
    starValue: 2,
    power: 'as estrelas ⭐ valem o dobro para ela',
    aura: { kind: 'faisca', color: [0xfff3c4, 0xffe066, 0xffffff], count: 11, scale: 1.15 },
    trail: { colors: [0xffffff, 0xfff8dd, 0xfff3b0, 0xffe066, 0xffd166, 0xfff0f6], width: 0.7 },
  },

  // --- Os três de chiclete, mato e mar -------------------------------------

  chiclete: {
    id: 'chiclete',
    name: 'Chiclete',
    emoji: '🫧',
    menina: true,
    title: 'a unicórnia de chiclete',
    story: 'Chiclete faz bolhas do tamanho da cabeça dela e sai quicando pela pista. '
      + 'Quando a bolha estoura, ela ri tanto que precisa parar para respirar.',
    price: 18,
    body: 0xffb3d9,
    hoof: 0xff7ab8,
    muzzle: 0xff8ac4,
    horn: { color: 0xfff0f6, length: 0.5, radius: 0.1 },
    hair: [0xff5d8f, 0xff9ecb, 0xfff0a8, 0xff7ab8, 0xffd9ef],
    wing: { style: 'feather', colors: [0xffd9ef, 0xffc2e4, 0xffabd9, 0xff9ecb, 0xffb3d1] },
    mark: { shape: 'bubble', color: 0xff2d7a },
    // Quica: pequenina, cabeçuda e de olho grande.
    scale: 0.92,
    proportions: { head: 1.1, legs: 0.95, eye: 1.15 },
    voice: 1.2,
    // os Doces são a casa dela
    fast: ['doces'],
    // A bolha de chiclete protege: ela começa cada corrida de escudo.
    startShield: 20,
    power: 'começa cada corrida dentro de uma bolha',
    aura: { kind: 'bolha', color: [0xffb3d9, 0xff8fc4, 0xffe3f4], count: 8, opacity: 0.6 },
    trail: { colors: [0xfff0f6, 0xffd9ef, 0xffabd9, 0xff5d8f, 0xff9ecb, 0xffc2e4], width: 0.65 },
  },

  musgo: {
    id: 'musgo',
    name: 'Musgo',
    emoji: '🍃',
    title: 'o unicórnio da floresta',
    story: 'Musgo é o mais calmo da turma e conhece cada árvore pelo nome. '
      + 'Onde ele cochila de tarde, no dia seguinte nasce uma flor.',
    price: 23,
    body: 0xdff0d2,
    hoof: 0x7fae62,
    muzzle: 0x9cc47f,
    horn: { color: 0xb98a4f, length: 0.6, radius: 0.115 },   // chifre de madeira
    hair: [0x4f9d3a, 0x7fc45a, 0x2f7a26, 0xa8d98a, 0x5faf46],
    wing: { style: 'feather', colors: [0xd9f0c4, 0xbfe3a8, 0xa8d98a, 0x8ecb6b, 0x7fc45a] },
    mark: { shape: 'leaf', color: 0x4f9d3a },
    // Atarracado: perna curta e corpo largo, de quem anda sem pressa.
    scale: 1.06,
    proportions: { head: 1.05, legs: 0.92, eye: 1.05 },
    voice: 0.92,
    // o campo e a mata fechada são o quintal dele — trocou o pomar da
    // Frutas pela Selva, que combina mais com "conhece cada árvore pelo
    // nome".
    fast: ['campo', 'selva'],
    // O mais calmo: a velocidade sobe bem devagar. É o mais fácil de guiar.
    speedRamp: 0.55,
    power: 'a corrida dele acelera bem devagarinho',
    aura: { kind: 'folha', color: [0x6fcf7f, 0x8ce99a, 0x4fa862], count: 9 },
    trail: { colors: [0xe6f7d9, 0xc4ebaa, 0xa8d98a, 0x7fc45a, 0x4f9d3a, 0xd9f0c4], width: 0.85 },
  },

  onda: {
    id: 'onda',
    name: 'Onda',
    emoji: '🌊',
    menina: true,
    title: 'a unicórnia do mar',
    story: 'Onda nasceu numa espuma de onda grande e nunca aprendeu a andar devagar. '
      + 'Debaixo d\'água ela é a mais rápida de todas, e adora aparecer de surpresa.',
    price: 28,
    // Turquesa de água funda, não o azul claro do gelo — e o chifre e uma
    // mecha de coral, para ela ter um acento quente que o Floco não tem.
    body: 0x5fc9c4,
    hoof: 0x2f8ea1,
    muzzle: 0x9ae5dd,
    horn: { color: 0xffa8b8, length: 0.72, radius: 0.08 },
    hair: [0x0077b6, 0x00b4d8, 0xff8fb8, 0x23a6c9, 0x0a5c8f],
    // Asa de véu, que aqui lê como nadadeira.
    wing: { style: 'veil', colors: [0x9ae5dd, 0x6fd0c9, 0x4bb8b2] },
    mark: { shape: 'wave', color: 0x004e73 },
    // Esguia e de perna comprida: a mais rápida de se olhar.
    scale: 0.95,
    proportions: { head: 0.94, legs: 1.1, eye: 1.0 },
    voice: 1.12,
    // nasceu na espuma: o Oceano e a Praia são dela
    fast: ['oceano', 'praia'],
    // A mais rápida de todas: ela passa do teto de velocidade da pista.
    topSpeed: 1.14,
    power: 'ela corre mais rápido do que a pista deixa',
    aura: { kind: 'bolha', color: [0x74c0fc, 0xa5daff, 0xdff6ff], count: 9, opacity: 0.65 },
    trail: { colors: [0xffffff, 0xcaf0f8, 0x90e0ef, 0x48cae4, 0x00b4d8, 0x0077b6], width: 0.7 },
  },

  // --- Os três das pistas novas --------------------------------------------

  floco: {
    id: 'floco',
    name: 'Floco',
    emoji: '🧊',
    title: 'o unicórnio de gelo',
    story: 'Floco dorme o verão inteiro e acorda no primeiro dia frio. '
      + 'Ele sopra baixinho e o ar vira purpurina de gelo atrás dele.',
    price: 30,
    // Azul-gelo de verdade, não branco: o elenco já tem três claros (Uni,
    // Lulu e Estrela) e um quarto se perderia no meio deles. Contra a Onda,
    // que é turquesa (puxa para o verde), este puxa para o azul.
    body: 0xa8cdf0,
    hoof: 0x6b8fc4,
    muzzle: 0xc9dcf5,
    horn: { color: 0xe4ecff, length: 0.68, radius: 0.095 },
    hair: [0x3d5cb8, 0x8ea3ff, 0xdfe4ff, 0x5b76d6, 0xc9d0ff],
    // Asa de pena, não de véu: mais uma coisa que os separa de longe.
    wing: { style: 'feather', colors: [0xffffff, 0xe4ecff, 0xc9dcf5, 0xa8cdf0, 0xdfe4ff] },
    mark: { shape: 'snowflake', color: 0x6b7fe0 },
    // Mais parrudo e de perna curta, de quem dorme o verão inteiro — o
    // oposto da Onda, que é esguia.
    scale: 1.03,
    proportions: { head: 1.06, legs: 0.96, eye: 1.05 },
    voice: 1.08,
    // a Geada é dele, a Noite gela do mesmo jeito, e o Polo Norte é neve de novo
    fast: ['geada', 'polo', 'noite'],
    // Ele é do gelo: chão escorregadio não o atrapalha (ignora o `laneGrip`
    // da pista).
    steady: true,
    power: 'não escorrega no gelo da Geada',
    aura: { kind: 'floco', color: [0xdff6ff, 0xffffff, 0xa5daff], count: 9 },
    trail: { colors: [0xffffff, 0xdff4ff, 0xbfe9ff, 0x9ed8f5, 0x5fc4f0, 0x2f9bff], width: 0.7 },
  },

  coco: {
    id: 'coco',
    name: 'Coco',
    emoji: '🥥',
    title: 'o unicórnio da praia',
    story: 'Coco passou tanto tempo dormindo debaixo do coqueiro que ficou da cor da casca. '
      + 'Ele conhece o lugar exato onde a onda faz mais espuma.',
    price: 34,
    // O único marrom do elenco.
    body: 0xb5875a,
    hoof: 0x7d5a38,
    muzzle: 0xd9ab7d,
    horn: { color: 0xfff0c9, length: 0.56, radius: 0.11 },
    hair: [0x5faf46, 0x7fc45a, 0x3f7d3a, 0xa8d98a, 0x6bbf52],
    wing: { style: 'feather', colors: [0xd9f0c4, 0xa8d98a, 0x7fc45a, 0xfff0c9, 0xffe3a8] },
    mark: { shape: 'shell', color: 0xffd9ef },
    // Redondinho e de perna curta, de quem vive deitado na areia.
    scale: 0.98,
    proportions: { head: 1.08, legs: 0.94, eye: 1.08 },
    voice: 1.05,
    // a Praia é dele, no pomar ele também se dá bem, e é o único marrom do
    // elenco — a cor certa para o tapete de folhas e troncos do Outono
    fast: ['praia', 'frutas', 'outono'],
    // Casca dura: a primeira batida de cada corrida não custa vida.
    firstHitFree: true,
    power: 'a primeira batida não machuca ele',
    aura: { kind: 'folha', color: [0x8ce99a, 0xffe3a8, 0xb0855e], count: 8 },
    trail: { colors: [0xfff0c9, 0xffe3a8, 0xd9f0c4, 0xa8d98a, 0x7fc45a, 0xffd9ef], width: 0.8 },
  },

  cometa: {
    id: 'cometa',
    name: 'Cometa',
    emoji: '☄️',
    eye: 0x8ce9ff,   // gelo de cometa
    title: 'o unicórnio do espaço',
    story: 'Cometa não sabe parar: desde que nasceu está atravessando o céu. '
      + 'Dizem que quem consegue acompanhá-lo ganha um pedido.',
    price: 37,
    // Índigo — precisa ler como roxo, não como preto: no tamanho da grade um
    // corpo escuro demais se confunde com o do Brasa.
    body: 0x4a3f96,
    hoof: 0x8ce9ff,
    muzzle: 0x6b5fc4,
    horn: { color: 0x8ce9ff, length: 0.8, radius: 0.085 },
    hair: [0x8ce9ff, 0xff8fd8, 0xc9a6ff, 0x5fc4f0, 0xffd166],
    // Asa em raios: lê como a cauda de um cometa.
    wing: { style: 'ray', colors: [0xfff0c9, 0x8ce9ff, 0xc9a6ff, 0xff8fd8, 0x5fc4f0] },
    mark: { shape: 'comet', color: 0x8ce9ff },
    // Perna comprida e cabeça pequena: o mais rápido de se olhar.
    scale: 1.04,
    proportions: { head: 0.9, legs: 1.14, eye: 0.95 },
    voice: 0.95,
    // ele é de lá
    fast: ['espaco'],
    // Não sabe parar: pula uma terceira vez no ar.
    extraJump: 1,
    power: 'ele pula três vezes no ar',
    aura: { kind: 'faisca', color: [0xc09cff, 0xffffff, 0x74c0fc], count: 11, scale: 1.1 },
    trail: { colors: [0xffffff, 0x8ce9ff, 0xc9a6ff, 0xff8fd8, 0x5fc4f0, 0xffd166], width: 0.95 },
  },

  // --- Os sete com jeito próprio de correr -----------------------------------
  //
  // Estes não mudam só de cor: cada um tem um campo que mexe em como se
  // joga (`laneGrip`, `jumpBoost`, `airGlide`, `glow`, `translucent`,
  // `windproof`), lido no Game.updatePlayer do mesmo jeito que as mecânicas
  // de pista.

  cereja: {
    id: 'cereja',
    name: 'Cereja',
    emoji: '🍒',
    menina: true,
    eye: 0xffe9a8,   // creme quente no vermelho
    title: 'a unicórnia mais ligeira',
    story: 'Cereja não anda: ela desvia. Dizem que consegue trocar de pista '
      + 'duas vezes antes de a poeira do primeiro desvio assentar.',
    price: 39,
    // O vermelho que faltava no elenco.
    body: 0xe03050,
    hoof: 0x8f1a30,
    muzzle: 0xf06a80,
    horn: { color: 0xfff0c9, length: 0.58, radius: 0.09 },
    hair: [0x2f7a26, 0x5faf46, 0xa8d98a, 0x3f8f2f, 0x7fc45a],
    wing: { style: 'ray', colors: [0xffd9e0, 0xff9eb0, 0xe03050, 0xff7a90, 0xffc2cc] },
    // Círculo com brilho, em vermelho: lê como cereja.
    mark: { shape: 'bubble', color: 0x8f1a30 },
    scale: 0.93,
    proportions: { head: 1, legs: 1.04, eye: 1.1 },
    voice: 1.15,
    // Troca de faixa quase 50% mais rápido — é o jeitão dela.
    laneGrip: 1.5,
    fast: ['parque', 'doces'],
    power: 'ela desvia de pista muito mais rápido',
    aura: { kind: 'folha', color: [0xff8fb1, 0xffc9de, 0xff5d8f], count: 9 },
    trail: { colors: [0xffd9e0, 0xff9eb0, 0xe03050, 0x5faf46, 0x2f7a26, 0xff7a90], width: 0.6 },
  },

  limao: {
    id: 'limao',
    name: 'Limão',
    emoji: '🍋',
    title: 'o unicórnio elétrico',
    story: 'Limão é o menor depois da Lulu e não para quieto um segundo. '
      + 'Quando ele pula, dá até para ouvir um estalinho no ar.',
    price: 43,
    // Amarelo-limão: o elenco tinha dourado (Sol), mas não amarelo.
    body: 0xf2e33a,
    hoof: 0xb8a800,
    muzzle: 0xf7ee8a,
    horn: { color: 0xfffbc9, length: 0.5, radius: 0.095 },
    hair: [0xc4e832, 0xf2e33a, 0xffffff, 0x8fd420, 0xfff08a],
    // Asa bem pequena: miudinho, espetado, mais de pular do que de voar.
    wing: { style: 'ray', colors: [0xfffbc9, 0xf7ee8a, 0xf2e33a, 0xc4e832, 0x8fd420], scale: 0.55 },
    mark: { shape: 'bolt', color: 0x6b8f00 },
    // Miudinho e espetado.
    scale: 0.88,
    proportions: { head: 1.12, legs: 0.98, eye: 1.2 },
    voice: 1.35,
    // Pula mais alto. A altura vai com o quadrado da velocidade, então este
    // 1,12 vira ×1,25 de altura — o suficiente para a criança notar sem
    // desequilibrar a corrida.
    jumpBoost: 1.12,
    fast: ['tempestade', 'frutas', 'selva'],
    power: 'ele pula mais alto que os outros',
    aura: { kind: 'raio', color: [0xfff44f, 0xffe066], count: 7 },
    trail: { colors: [0xffffff, 0xfffbc9, 0xf2e33a, 0xc4e832, 0x8fd420, 0xfff08a], width: 0.55 },
  },

  violeta: {
    id: 'violeta',
    name: 'Violeta',
    emoji: '🔮',
    menina: true,
    eye: 0xffe0ff,   // quase branco, na fumaça roxa
    title: 'a unicórnia de fumaça',
    story: 'Violeta é meio feita de fumaça: quando salta, demora para descer, '
      + 'como se o ar segurasse ela um pouquinho.',
    price: 48,
    // Roxo saturado — a Lua é lilás pálido e o Cometa é índigo escuro.
    body: 0x8b3fd6,
    hoof: 0x5a1f96,
    muzzle: 0xa96ee8,
    horn: { color: 0xe6c9ff, length: 0.7, radius: 0.085 },
    hair: [0xd9a6ff, 0x8b3fd6, 0xf0d9ff, 0xa96ee8, 0x6b28b0],
    wing: { style: 'veil', colors: [0xf0d9ff, 0xd9a6ff, 0xb87ae8] },
    mark: { shape: 'star', color: 0xf0d9ff },
    scale: 1.0,
    proportions: { head: 0.98, legs: 1.05, eye: 1.15 },
    voice: 1.1,
    // Cai mais devagar: o pulo dela flutua.
    airGlide: 0.78,
    fast: ['bruma', 'noite'],
    power: 'ela demora para descer do pulo',
    aura: { kind: 'anel', color: [0xe3dcff, 0xc09cff, 0xbca6ff], count: 8, opacity: 0.7 },
    trail: { colors: [0xf0d9ff, 0xd9a6ff, 0xb87ae8, 0x8b3fd6, 0x6b28b0, 0xe6c9ff], width: 0.85 },
  },

  cristal: {
    id: 'cristal',
    name: 'Cristal',
    emoji: '💎',
    menina: true,
    title: 'a unicórnia de vidro',
    story: 'Cristal é transparente como uma janela de gelo, e dá para ver o '
      + 'arco-íris passar por dentro dela quando o sol bate de lado.',
    price: 54,
    body: 0xdff4ff,
    hoof: 0x8fd0e8,
    muzzle: 0xeaf9ff,
    horn: { color: 0xffffff, length: 0.78, radius: 0.08 },
    hair: [0x8ce9ff, 0xd9f4ff, 0xffffff, 0x5fd0f0, 0xbfe9ff],
    wing: { style: 'veil', colors: [0xffffff, 0xeaf9ff, 0xd9f4ff] },
    mark: { shape: 'diamond', color: 0x2f9bff },
    // O corpo é de vidro: 72% de opacidade (ver createUnicorn).
    translucent: 0.72,
    scale: 1.02,
    proportions: { head: 0.95, legs: 1.1, eye: 1 },
    voice: 1.2,
    fast: ['caverna', 'geada'],
    power: 'ela é de vidro: dá para ver através dela',
    aura: { kind: 'faisca', color: [0xffffff, 0xdff6ff, 0xbfe9ff], count: 10 },
    trail: { colors: [0xffffff, 0xeaf9ff, 0x8ce9ff, 0x5fd0f0, 0xbfe9ff, 0xd9f4ff], width: 0.7 },
  },

  vovo: {
    id: 'vovo',
    name: 'Vovô',
    emoji: '🎩',
    title: 'o unicórnio mais antigo',
    story: 'Vovô já correu em todas as pistas, algumas antes de elas terem nome. '
      + 'Ele não é rápido para desviar, mas o rastro dele cobre a pista inteira.',
    price: 59,
    // O cinza/prata que faltava.
    body: 0x9aa0ad,
    hoof: 0x5c6270,
    muzzle: 0xc4c9d4,
    horn: { color: 0xe8ebf2, length: 0.66, radius: 0.115 },
    hair: [0xffffff, 0xe8ebf2, 0xd0d5e0, 0xf7f9ff, 0xc4c9d4],
    // A barbicha branca de avô, pendendo do queixo.
    beard: { color: 0xffffff },
    // Asa bem grande: o mais antigo já correu tudo, e tem a envergadura de
    // quem correu mesmo.
    wing: { style: 'feather', colors: [0xffffff, 0xf7f9ff, 0xe8ebf2, 0xd0d5e0, 0xc4c9d4], scale: 1.55 },
    mark: { shape: 'comet', color: 0x5c6270 },
    // Grande e de pernas firmes, sem pressa.
    scale: 1.12,
    proportions: { head: 1.02, legs: 1, eye: 0.9 },
    voice: 0.78,
    // Vira devagar — e em troca deixa o rastro mais largo do jogo.
    laneGrip: 0.6,
    fast: ['vilarejo', 'campo'],
    power: 'vira devagar, mas deixa o rastro mais largo',
    aura: { kind: 'anel', color: [0xffe9a8, 0xf2e6c8, 0xffffff], count: 7, opacity: 0.6 },
    trail: { colors: [0xffffff, 0xf7f9ff, 0xe8ebf2, 0xd0d5e0, 0xc4c9d4, 0x9aa0ad], width: 1.5 },
  },

  sombra: {
    id: 'sombra',
    name: 'Sombra',
    emoji: '🦇',
    eye: 0xb9a6ff,   // lilás que acende no preto
    title: 'o unicórnio da meia-noite',
    story: 'Sombra é preto de verdade, sem um fiozinho de cor. '
      + 'Ele brilha por conta própria, então nunca corre no escuro.',
    price: 64,
    // Preto fosco, sem o laranja do Brasa.
    body: 0x22202b,
    hoof: 0x3d3a4a,
    muzzle: 0x35323f,
    horn: { color: 0xc9a6ff, length: 0.74, radius: 0.09 },
    hair: [0x6b5fa8, 0x4a3f7a, 0x8c7ac9, 0x2f2a4a, 0x5a4f96 ],
    // Asa de morcego: membrana em festões, nada de pena.
    // Membranas mais claras que o corpo, senão a asa virava uma mancha só.
    wing: { style: 'bat', colors: [0x6b6480, 0x554f68, 0x7d7594] },
    mark: { shape: 'moon', color: 0xc9a6ff },
    // Acende sozinho em qualquer pista, não só nas que têm `glow`.
    glow: { intensity: 0.3, halo: 0xc9a6ff },
    scale: 1.05,
    proportions: { head: 0.96, legs: 1.06, eye: 1.05 },
    voice: 0.85,
    fast: ['caverna', 'vulcao'],
    power: 'ele acende sozinho em qualquer pista',
    aura: { kind: 'morcego', color: [0x4a3d6b, 0x2c1c50, 0x6d5a9c], count: 7, opacity: 0.85 },
    trail: { colors: [0xc9a6ff, 0x8c7ac9, 0x6b5fa8, 0x4a3f7a, 0x2f2a4a, 0xa98ee0], width: 0.8 },
  },

  relampago: {
    id: 'relampago',
    name: 'Relâmpago',
    emoji: '⚡',
    eye: 0xfff44f,   // o amarelo do raio
    title: 'o unicórnio da tempestade',
    story: 'Relâmpago nasceu no talho de um raio, numa noite de tempestade. '
      + 'O vento que desgoverna todo mundo não desvia ele nem um pouco: corta a Tempestade em linha reta.',
    price: 70,
    // Azul-tempestade escuro, para não se confundir com o cinza do Vovô nem
    // o índigo do Cometa — e crina de eletricidade, amarelo elétrico e branco.
    body: 0x3d4a66,
    hoof: 0x232c42,
    muzzle: 0x5a6b94,
    horn: { color: 0xfff44f, length: 0.7, radius: 0.09 },
    hair: [0xfff44f, 0xffffff, 0xffe066, 0x8ecfff, 0xfff9c4],
    // Asa em raios, que aqui lê como um relâmpago abrindo no céu.
    wing: { style: 'ray', colors: [0xfff44f, 0xffe066, 0x8ecfff, 0x5a6b94, 0xffffff] },
    mark: { shape: 'bolt', color: 0xfff44f },
    voice: 1.05,
    // nasceu no raio da Tempestade, e mora nas nuvens do Céu
    fast: ['tempestade', 'ceu'],
    // O vento lateral da Tempestade (`track.sideWind`) não mexe nele: ver o
    // `if (this.track.sideWind && !this.character.windproof)` em
    // Game.updatePlayer.
    windproof: true,
    power: 'o vento da Tempestade não desvia ele nem um pouco',
    aura: { kind: 'raio', color: [0xfff44f, 0xffffff, 0x8ecfff], count: 9 },
    trail: { colors: [0xfff44f, 0xffe066, 0xffffff, 0x8ecfff, 0x5a6b94, 0xfff9c4], width: 0.75 },
  },

  pipoca: {
    id: 'pipoca',
    name: 'Pipoca',
    emoji: '🍿',
    title: 'o unicórnio do parque',
    story: 'Pipoca mora onde a música nunca para: entre o carrossel do Parque e '
      + 'as ruas de pedra do Vilarejo. Onde ele passa cheira a manteiga, e todo '
      + 'coração que ele encontra vale por dois.',
    price: 75,
    // Creme de pipoca com o vermelho da caixa listrada; a crina é o milho
    // estourando — branco, manteiga e um toque de caramelo.
    body: 0xfff4d6,
    hoof: 0xe0503f,
    muzzle: 0xffd9a8,
    horn: { color: 0xe0503f, length: 0.58, radius: 0.1 },
    hair: [0xffffff, 0xffe9a8, 0xffd166, 0xe0503f, 0xfff4d6],
    // Asa de pena, fofa como um punhado de pipoca.
    wing: { style: 'feather', colors: [0xffffff, 0xfff4d6, 0xffe9a8, 0xffd9a8, 0xffe0b0] },
    mark: { shape: 'star', color: 0xe0503f },
    voice: 1.08,
    // as duas pistas de gente: o Parque e o Vilarejo
    fast: ['parque', 'vilarejo'],
    // O par que faltava para a Estrela, que dobra as ⭐ e deixava os 💗 em 1.
    // Lido no Game.collect, do mesmo jeito que o `starValue`.
    heartValue: 2,
    power: 'cada coração vale 2 com ele',
    aura: { kind: 'bolha', color: [0xffffff, 0xfff4d6, 0xffe9a8], count: 9, opacity: 0.85 },
    trail: { colors: [0xffffff, 0xfff4d6, 0xffe9a8, 0xffd166, 0xe0503f, 0xffd9a8], width: 0.82 },
  },

  perola: {
    id: 'perola',
    name: 'Pérola',
    emoji: '🐚',
    menina: true,
    title: 'a unicórnia do fundo do mar',
    story: 'Pérola cresceu dentro de uma concha, no escuro do fundo do mar. '
      + 'Enxerga onde ninguém enxerga — no Oceano e na Bruma — e por isso acha '
      + 'chaves mágicas que passariam despercebidas por qualquer outro.',
    price: 81,
    // Branco-perolado com reflexo de madrepérola: rosa e azul no mesmo corpo.
    body: 0xfdf0f6,
    hoof: 0xe8c9de,
    muzzle: 0xf3cede,
    horn: { color: 0xffeef7, length: 0.68, radius: 0.085 },
    hair: [0xffd9ec, 0xd9e8ff, 0xffffff, 0xe6d4ff, 0xcfeff0],
    // Véu, que é o que mais parece o brilho de dentro de uma concha.
    wing: { style: 'veil', colors: [0xffeef7, 0xe3f0ff, 0xf7e3ff] },
    mark: { shape: 'shell', color: 0xffb3d9 },
    voice: 1.02,
    // as duas pistas de pouca visibilidade: o Oceano e a Bruma
    fast: ['oceano', 'bruma'],
    // Multiplica a chance de a chave nascer numa linha (ver World.rollKeyLane).
    // É o poder que ajuda a comprar todos os outros.
    keyLuck: 1.8,
    power: 'as chaves mágicas aparecem mais com ela',
    aura: { kind: 'bolha', color: [0xffeef7, 0xd9e8ff, 0xffd9ec], count: 9, opacity: 0.7 },
    trail: { colors: [0xffd9ec, 0xe3f0ff, 0xffffff, 0xe6d4ff, 0xcfeff0, 0xffeef7], width: 0.78 },
  },
  // O 22º, e o único que **não tem preço**: ele não é comprado, é
  // encontrado. Aparece quando os outros 21 estiverem livres — que é o
  // exato momento da história em que ele deixa de ser invisível
  // (ver Game.storyEndUnlocked e as duas últimas páginas do livro).
  eco: {
    id: 'eco',
    name: 'Eco',
    emoji: '💫',
    title: 'o unicórnio que ninguém via',
    story: 'Eco era invisível, e só a alegria podia deixá-lo visível. De tanto '
      + 'esperar sozinho na torre, achou que prendendo todo mundo teria amigos '
      + '— e ficou mais triste ainda. Foi a Uni quem o encontrou. Agora ele '
      + 'nunca mais corre sozinho: o eco dele corre ao lado.',
    // Sem `price`: `earned` diz que ele se conquista (ver Game.isOwned).
    earned: true,
    // Branco-lilás de neblina, as cores que ele ganhou ao ficar visível —
    // as mesmas da última página do livro.
    body: 0xf3eeff,
    hoof: 0xc9bce8,
    muzzle: 0xd8ccf0,
    horn: { color: 0xe3dcff, length: 0.66, radius: 0.088 },
    hair: [0xc09cff, 0xffffff, 0xbcaef5, 0xe3dcff, 0xd8cff5],
    // Véu: o que sobrou da neblina em que ele viveu.
    wing: { style: 'veil', colors: [0xf3eeff, 0xe3dcff, 0xd8cff5] },
    mark: { shape: 'heart', color: 0xc09cff },
    voice: 1.0,
    // Os dois lugares onde um eco existe: a Bruma, onde ninguém enxerga, e a
    // Caverna, onde cada passo volta duas vezes.
    fast: ['bruma', 'caverna'],
    // Nunca mais sozinho: o eco dele corre na faixa ao lado e pega o que
    // tem lá também (ver Game.checkCollisions).
    reach: 3.4,
    power: 'o eco dele pega os itens da faixa ao lado',
    aura: { kind: 'anel', color: [0xffffff, 0xe3dcff, 0xc09cff], count: 9, opacity: 0.75 },
    trail: { colors: [0xc09cff, 0xe3dcff, 0xffffff, 0xbcaef5, 0xd8cff5, 0xf3eeff], width: 0.8 },
  },

  // --- Os extras ------------------------------------------------------------
  //
  // `extra: true`: unicórnio de bônus. Faz parte do pacote pago (capítulo 2,
  // ver capitulos.js) e se compra com chaves como os outros, mas **não conta**
  // para o fim da história — dá para libertar todos os amigos, ver o Eco e
  // fechar o livro sem nunca tocar neles. Aparecem na seção "Extras" da grade
  // (ver gridHtml em telas/escolhas.js), depois dos vagos do elenco principal.

  elfo: {
    id: 'elfo',
    name: 'Elfo',
    emoji: '🎄',
    extra: true,
    title: 'o unicórnio que aprendeu a voar com as renas',
    story: 'Elfo passou tanto tempo morando entre as renas do Papai Noel que '
      + 'aprendeu a voar como elas. No reino mágico ele ainda não voa longe, '
      + 'mas no segundo pulo fica boiando no ar — e, quanto mais rápido corre, '
      + 'mais tempo consegue ficar lá em cima.',
    price: 99,
    // Creme de gengibre com o vermelho do gorro; a crina é vermelha, verde
    // e branca, como um enfeite de Natal.
    body: 0xfff1de,
    hoof: 0xc92d3a,
    muzzle: 0xf5cfa8,
    horn: { color: 0xd62839, length: 0.62, radius: 0.092 },
    hair: [0xd62839, 0x2f9e5b, 0xffffff, 0xd62839, 0x58c47f],
    // Asa de pena, em branco e verde de pinheiro.
    wing: { style: 'feather', colors: [0xffffff, 0xf3fff6, 0xd4f5de, 0xa8e6bd, 0x7fd19c] },
    mark: { shape: 'bell', color: 0xffd23f },
    // Pernas bem compridas, de quem vive entre as renas.
    proportions: { head: 0.95, legs: 1.3, eye: 1 },
    voice: 1.1,
    // as pistas de Natal: o Polo Norte (a casa dele), a geada e a noite
    fast: ['polo', 'geada', 'noite'],
    // No segundo pulo paira no ar (ver Game.updatePlayer e `hoverTime`).
    hover: { min: 1, max: 1.5 },
    power: 'no segundo pulo ele paira no ar — quanto mais rápido, mais tempo',
    aura: { kind: 'faisca', color: [0xffd23f, 0xff6b6b, 0xffffff, 0x7fd19c], count: 10, scale: 1.05 },
    trail: { colors: [0xd62839, 0xffffff, 0x2f9e5b, 0xffd23f, 0xff8a8a, 0x7fd19c], width: 0.74 },
  },

};

export const CHARACTER_LIST = Object.values(CHARACTERS);
export const DEFAULT_CHARACTER = 'uni';

// Preço em chaves mágicas; 0 para quem já vem liberado (só a Uni, hoje).
export const characterPrice = (character) => character?.price || 0;

// O tamanho final do elenco **principal** (os que a história prende). A grade
// desenha um espaço vazio para cada um que ainda falta criar. Os `extra`
// ficam fora desta conta: têm a seção deles.
export const CHARACTER_SLOTS = 22;

// Unicórnio de bônus: pacote pago, fora da história (ver `elfo`).
export const isExtra = (character) => !!character?.extra;

// Quanto tempo (s) o unicórnio paira no ar depois do segundo pulo.
// `progresso` vai de 0 (começo da corrida, lento) a 1 (na velocidade máxima).
export const hoverTime = (character, progresso) => {
  const h = character?.hover;
  if (!h) return 0;
  const k = Math.min(1, Math.max(0, progresso || 0));
  return h.min + (h.max - h.min) * k;
};

// Esse unicórnio corre mais rápido nesta pista?
export const isFastOn = (character, trackId) =>
  !!character?.fast?.includes(trackId);
