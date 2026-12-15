// O álbum de figurinhas.
//
// Cada pista tem uma página de quatro figurinhas, e cada figurinha é um dos
// modelos daquela pista — o papagaio da Selva, o disco voador do Espaço, o
// boneco de neve da Geada. São os mesmos modelos do cenário (`createModelo`,
// em scenery.js), então a figurinha é sempre a cara do que a criança vê
// passar na beira da pista.
//
// Na corrida, de vez em quando, nasce numa faixa um **cartão dourado**
// girando com o modelo dentro (ver World.rollSticker). Passar por ele cola
// a figurinha no álbum. Só nasce figurinha que ainda falta naquela pista,
// então a página sempre anda — e quando ela fecha, vem um prêmio em chaves
// (ver Game.collectSticker).
//
// O que já foi colado fica em `save.figurinhas` ({ id: quantas vezes }).
import * as THREE from 'three';
import { createModelo } from './scenery.js';
import { createGlow } from './collectibles.js';
import { createUnicorn } from './unicorn.js';
import { CHARACTERS } from './characters.js';
import { TRACKS } from '../game/tracks.js';
import { posar } from './poses.js';
import { PRATEADAS, HISTORIAS } from './figurinhasNovas.js';

// As quatro de cada pista, na ordem da página. `modelo` é o nome em
// `createModelo`; a escolha foi o que cada pista tem de mais seu — nada de
// pedra, que existe em quase todas, e nada que seja só um brilho (o
// vaga-lume sozinho vira uma mancha amarela na foto).
// Cada uma: [modelo, nome, história]. A história é curtinha, uma ou duas
// frases, e aparece quando a criança toca na figurinha no álbum.
const PAGINAS = {
  campo: [
    ['flower', 'Flor', 'Toda manhã ela abre as pétalas para dar bom-dia aos unicórnios que passam.'],
    ['mushroom', 'Cogumelo', 'Quando chove, as formiguinhas usam ele de guarda-chuva.'],
    ['butterfly', 'Borboleta', 'Ela voa de flor em flor contando segredos que só o vento sabe.'],
    ['bee', 'Abelha', 'Zum, zum! Ela faz o mel mais doce do Campo e divide com quem pede com jeitinho.'],
  ],
  doces: [
    ['lollipop', 'Pirulito', 'Quanto mais você lambe, mais cores aparecem no redemoinho.'],
    ['cupcake', 'Cupcake', 'Ele nasceu numa forminha e ganhou a cobertura mais fofa do reino.'],
    ['donut', 'Rosquinha', 'Os unicórnios dizem que o buraquinho do meio é para fazer um pedido.'],
    ['ant', 'Formiga', 'Ela carrega um grão de açúcar maior do que ela mesma, sem reclamar.'],
  ],
  vilarejo: [
    ['cottage', 'Casinha', 'A chaminé solta fumacinha em forma de coração quando tem bolo no forno.'],
    ['well', 'Poço', 'Jogue uma moedinha e diga um desejo bem baixinho: ele escuta.'],
    ['lamppost', 'Poste de luz', 'Ele acende sozinho quando escurece, para ninguém se perder no caminho de casa.'],
    ['bird', 'Passarinho', 'Ele acorda o vilarejo inteiro cantando, sempre na mesma nota.'],
  ],
  ceu: [
    ['balloon', 'Balão', 'Ele leva quem tiver coragem para dar uma volta acima das nuvens.'],
    ['kite', 'Pipa', 'Ela dança no vento e nunca enrosca a linha.'],
    ['rainbowArch', 'Arco-íris', 'Quem passa por baixo dele ganha um pouquinho de cada cor.'],
    ['stormCloud', 'Nuvem de chuva', 'Ela parece brava, mas só chove para regar as flores lá de baixo.'],
  ],
  frutas: [
    ['strawberry', 'Morango', 'O morango mais vermelho do pomar, cheio de pintinhas que brilham ao sol.'],
    ['pineapple', 'Abacaxi', 'Ele usa a coroa de folhas como se fosse o rei das frutas.'],
    ['watermelon', 'Melancia', 'Por fora é verde e listrada; por dentro, uma festa vermelha.'],
    ['cherries', 'Cerejas', 'São gêmeas e fazem tudo juntas, até balançar no galho.'],
  ],
  praia: [
    ['sandcastle', 'Castelo de areia', 'Foi construído com baldinho e pazinha, e tem uma bandeira no alto da torre.'],
    ['parasol', 'Guarda-sol', 'Debaixo dele sempre tem uma sombrinha fresca para descansar.'],
    ['starfish', 'Estrela-do-mar', 'Ela caiu do céu numa noite e decidiu morar na areia.'],
    ['seagull', 'Gaivota', 'Ela voa alto procurando o peixinho mais brilhante do mar.'],
  ],
  oceano: [
    ['coral', 'Coral', 'É a casa colorida de muitos peixinhos e um ou outro caranguejo.'],
    ['fish', 'Peixinho', 'Ele adora apostar corrida com as bolhas que sobem.'],
    ['seaUrchin', 'Ouriço-do-mar', 'Parece espinhudo, mas é só um jeito de dar abraço de longe.'],
    ['clam', 'Concha', 'Encoste a orelha nela e você ouve o mar cantar.'],
  ],
  noite: [
    ['glowMushroom', 'Cogumelo que brilha', 'Ele guarda um pouquinho de luz da lua para iluminar a trilha.'],
    ['crystal', 'Cristal', 'Dizem que quem olha bem fundo nele vê as estrelas de dentro.'],
    ['moonStone', 'Pedra da lua', 'Ela caiu da lua e ainda brilha um pouquinho com saudade de casa.'],
    ['pineTree', 'Pinheiro', 'O pinheiro mais alto da noite, onde as corujas contam histórias.'],
  ],
  geada: [
    ['snowman', 'Boneco de neve', 'Ganhou um nariz de cenoura e um cachecol, e agora não para de sorrir.'],
    ['igloo', 'Iglu', 'Por fora é gelo, mas lá dentro é quentinho como um abraço.'],
    ['iceCrystal', 'Cristal de gelo', 'Não existem dois iguais: este foi desenhado só para você.'],
    ['iceBlock', 'Bloco de gelo', 'Um pedaço de gelo tão limpinho que dá para ver o outro lado.'],
  ],
  vulcao: [
    ['lavaPool', 'Lago de lava', 'Ela borbulha devagar, quentinha como sopa de vó.'],
    ['emberVent', 'Chaminé de fogo', 'Quando ela solta faíscas, é sinal de que o vulcão está feliz.'],
    ['charredTree', 'Árvore queimada', 'Ela já foi verde um dia; agora guarda as brasas como lembrança.'],
    ['lavaBoulder', 'Pedra de lava', 'Ainda está morna: dá para esquentar as patas nela.'],
  ],
  parque: [
    ['ferrisWheel', 'Roda-gigante', 'Lá de cima dá para ver o reino inteiro, de ponta a ponta.'],
    ['carousel', 'Carrossel', 'Os cavalinhos sobem e descem, e cada um tem nome.'],
    ['cottonCandy', 'Algodão-doce', 'É feito de nuvem cor-de-rosa e derrete na boca.'],
    ['popcornBox', 'Pipoca', 'Estoura, pula e se espalha: é a pipoca mais animada do parque.'],
  ],
  espaco: [
    ['ufo', 'Disco voador', 'Os visitantes de outro planeta só vieram dar um oi.'],
    ['planet', 'Planeta', 'Ele gira tão devagar que um dia lá dura uma semana inteira.'],
    ['meteor', 'Meteoro', 'Ele risca o céu deixando um rastro para quem quiser fazer um pedido.'],
    ['asteroid', 'Asteroide', 'Uma pedra que flutua sem rumo, passeando pelas estrelas.'],
  ],
  tempestade: [
    ['windmill', 'Moinho', 'Quanto mais forte o vento, mais feliz ele gira.'],
    ['lightningRod', 'Para-raios', 'Ele pega os raios no ar para ninguém levar susto.'],
    ['puddle', 'Poça', 'A melhor parte da chuva: pular dentro dela.'],
    ['barrel', 'Barril', 'Ele guarda água da chuva para as plantas beberem depois.'],
  ],
  bruma: [
    ['ghostTree', 'Árvore fantasma', 'Ela parece assustadora no nevoeiro, mas só quer companhia.'],
    ['floatingLantern', 'Lanterna', 'Ela flutua sozinha mostrando o caminho no meio da névoa.'],
    ['mossRock', 'Pedra de musgo', 'O musgo é o cobertor dela nas noites frias.'],
    ['crate', 'Caixote', 'Ninguém sabe o que tem dentro, e é isso que deixa tudo divertido.'],
  ],
  caverna: [
    ['crystalVein', 'Veio de cristal', 'Uma faixa de cristal que brilha como um rio de luz dentro da pedra.'],
    ['stalagmite', 'Estalagmite', 'Ela cresce uma gotinha por vez, bem devagar, há mil anos.'],
    ['glowPool', 'Poça brilhante', 'A água dela brilha no escuro para os morcegos acharem o caminho.'],
    ['crystalSpike', 'Espinho de cristal', 'Pontudo e reluzente, ele aponta para onde tem mais tesouro.'],
  ],
  outono: [
    ['autumnTree', 'Árvore de outono', 'No outono ela troca o vestido verde por um laranja e dourado.'],
    ['pumpkin', 'Abóbora', 'Ela cresceu tanto que pode virar uma casinha.'],
    ['leafPile', 'Monte de folhas', 'O lugar perfeito para pular e sair cheio de folhas no cabelo.'],
    ['logObstacle', 'Tronco', 'Caiu na trilha e agora é ponte para os esquilos.'],
  ],
  selva: [
    ['parrot', 'Papagaio', 'Ele repete tudo o que ouve, então cuidado com os segredos!'],
    ['jungleTree', 'Árvore da selva', 'Tão alta que os galhos de cima fazem cócegas nas nuvens.'],
    ['hangingVine', 'Cipó', 'O balanço favorito dos macaquinhos da selva.'],
    ['vineTangle', 'Nó de cipós', 'Os cipós se abraçaram tanto que viraram um nó só.'],
  ],
  polo: [
    ['santa', 'Papai Noel', 'Ele já sabe quem foi bonzinho, e este ano foi todo mundo.'],
    ['christmasTree', 'Árvore de Natal', 'Cada bolinha foi pendurada por um duende diferente.'],
    ['reindeer', 'Rena', 'O nariz dela brilha tanto que dá para ler um livro no escuro.'],
    ['sleigh', 'Trenó', 'Cabe o mundo inteiro de presentes, e ainda sobra lugar para um carona.'],
    // A segunda página do Polo Norte: a pista de Natal tem oito.
    ['elf', 'Duende de Natal', 'Ele embrulha mais rápido do que o papel consegue rasgar.'],
    ['santaWorkshop', 'Oficina do Papai Noel', 'De dia e de noite, tem sempre um brinquedo sendo feito lá dentro.'],
    ['christmasHouse', 'Casinha de Natal', 'A chaminé fumega e a janela brilha, esperando a visita de quem chega do frio.'],
    ['giftStack', 'Pilha de presentes', 'Ninguém mexe, mas todo mundo dá uma espiadinha no cartão.'],
  ],
};

// Cada pista tem uma página de 4 douradas; o Polo Norte tem duas.
export const STICKERS_PER_PAGE = 4;

// Quantas chaves fechar cada coleção dá: a página dourada de uma pista, a
// história arco-íris de uma pista e todas as prateadas.
export const PAGE_REWARD = 3;
export const PREMIO = { dourada: PAGE_REWARD, arcoiris: 5, prateada: 12 };

const DOURADAS = Object.entries(PAGINAS).flatMap(([pista, lista]) =>
  lista.map(([modelo, name, story], ordem) => ({ id: `${pista}-${modelo}`, tipo: 'dourada', pista, modelo, name, story, ordem })));

// As arco-íris: o nome é o título do capítulo, e a cena vai junto.
const ARCOIRIS = Object.entries(HISTORIAS).flatMap(([pista, lista]) =>
  lista.map(([name, story, cena], ordem) => ({ id: `${pista}-historia-${ordem + 1}`, tipo: 'arcoiris', pista, name, story, cena, ordem })));

// As prateadas não são de pista nenhuma (`pista: null`): nascem em todas.
const PRATAS = PRATEADAS.map(([unicornio, pose, story], ordem) => ({
  id: `prata-${unicornio}`, tipo: 'prateada', pista: null, unicornio, pose,
  name: CHARACTERS[unicornio].name, story, ordem,
}));

export const FIGURINHAS = [...DOURADAS, ...ARCOIRIS, ...PRATAS];

export const FIGURINHA = Object.fromEntries(FIGURINHAS.map((f) => [f.id, f]));

// As de uma pista, de um tipo (as douradas, se não disser).
export const figurinhasDaPista = (pista, tipo = 'dourada') =>
  FIGURINHAS.filter((f) => f.pista === pista && f.tipo === tipo);

export const FIGURINHAS_PRATEADAS = PRATAS;

// A coleção a que a figurinha pertence: as outras que fecham junto com ela.
export const colecaoDe = (f) => (f.tipo === 'prateada' ? PRATAS : figurinhasDaPista(f.pista, f.tipo));

// O modelo da figurinha, centrado na origem e do `tamanho` pedido (a maior
// medida dele). Os modelos do cenário têm escalas bem diferentes — a
// roda-gigante é um prédio, o vaga-lume é um grão —, e no cartão e no
// álbum eles precisam caber no mesmo quadro.
export function modeloDaFigurinha(figurinha, tamanho = 1) {
  const modelo = createModelo(figurinha.modelo) || new THREE.Group();
  const caixa = new THREE.Box3().setFromObject(modelo);
  const medidas = caixa.getSize(new THREE.Vector3());
  const maior = Math.max(medidas.x, medidas.y, medidas.z) || 1;
  const centro = caixa.getCenter(new THREE.Vector3());
  const escala = tamanho / maior;
  const g = new THREE.Group();
  modelo.position.sub(centro);
  g.add(modelo);
  g.scale.setScalar(escala);
  return g;
}

// A moldura do cartão: um retângulo de cantos redondos com o meio vazado,
// dourado. É ela que diz "isto é diferente de um coração" de longe.
const LARGURA = 1.25;
const ALTURA = 1.55;
let molduraGeo = null;
function moldura() {
  if (molduraGeo) return molduraGeo;
  const retangulo = (w, h, r) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return s;
  };
  const fora = retangulo(LARGURA, ALTURA, 0.2);
  const dentro = retangulo(LARGURA - 0.2, ALTURA - 0.2, 0.13);
  fora.holes.push(dentro);
  molduraGeo = new THREE.ExtrudeGeometry(fora, {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6,
  });
  molduraGeo.translate(0, 0, -0.03);
  return molduraGeo;
}

// --- Prateadas e arco-íris ------------------------------------------------

// O unicórnio da figurinha prateada, posado (ver poses.js).
export function unicornioDaFigurinha(figurinha) {
  return posar(createUnicorn(CHARACTERS[figurinha.unicornio]), figurinha.pose);
}

// Um modelo da cena de `tamanho` (a maior medida dele) e **de pé no chão**:
// modeloDaFigurinha centra na origem, aqui ele sobe até a base encostar
// em y = 0. Os bichinhos que voam (`VOAM`) ficam no ar.
const VOAM = new Set(['butterfly', 'bee', 'bird', 'parrot', 'seagull', 'fish', 'bubble', 'snow', 'smoke',
  'spark', 'note', 'confetti', 'leaf', 'meteorite', 'rain', 'firefly', 'fly']);
function itemDaCena(nome, tamanho) {
  const voa = VOAM.has(nome);
  const g = modeloDaFigurinha({ modelo: nome }, voa ? tamanho * 0.55 : tamanho);
  const caixa = new THREE.Box3().setFromObject(g);
  const pe = new THREE.Group();
  g.position.y = -caixa.min.y + (voa ? 1.25 : 0);
  pe.add(g);
  return pe;
}

// Onde cada modelo fica em cada arranjo: [x, z, tamanho]. A câmera olha de
// +z para o meio, de um pouco acima. Com unicórnio, o meio fica para ele.
const ARRANJOS = {
  destaque: (n, comUnicornio) => [
    [comUnicornio ? -0.7 : 0, -0.4, 1.9],
    [-1.75, 0.6, 0.9], [1.75, 0.2, 0.95], [-1.1, -1.7, 0.9], [1.3, -1.8, 0.9], [0, -2.6, 0.8],
  ].slice(0, n),
  par: (n) => [
    [-1.45, -0.3, 1.55], [1.5, -0.5, 1.35], [-0.5, -1.9, 0.8], [0.9, 1.1, 0.6], [0.3, -2.4, 0.8],
  ].slice(0, n),
  trilha: (n) => Array.from({ length: n }, (_, i) => [(i % 2 ? 1.55 : -1.55) + (i % 2 ? 0.3 : -0.3) * (i >> 1), 1.4 - i * 1.55, 1.25]),
  fila: (n) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * (4.2 / Math.max(n - 1, 1)), -0.2 + (i % 2) * 0.35, 0.95]),
  roda: (n) => Array.from({ length: n }, (_, i) => {
    // Em meia-lua atrás e dos lados de quem está no meio, nunca na frente.
    const a = Math.PI * (1.08 + (i / Math.max(n - 1, 1)) * 0.84);
    return [Math.cos(a) * 2.1, -0.5 + Math.sin(a) * 1.7, 1.05];
  }),
};

// Um sorteio que dá sempre o mesmo resultado para a mesma figurinha: a foto
// não muda cada vez que o álbum abre.
function sorteio(semente) {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// O resto da pista em volta da história: morros no fundo (as cores das
// montanhas dela, já meio apagados pela névoa), uma fileira de enfeites da
// pista atrás e nos lados, e os bichinhos dela no ar. Nada cai em cima de
// quem está em `ocupados` ([x, z, raio]), nem na frente da câmera.
function preencher(g, pista, semente, ocupados) {
  const sorte = sorteio(semente);
  const entre = (a, b) => a + sorte() * (b - a);
  const um = (lista) => lista[Math.floor(sorte() * lista.length)];
  const livre = (x, z, r) => ocupados.every(([ox, oz, or]) => Math.hypot(x - ox, z - oz) > r + or);

  for (let i = 0; i < 7; i++) {
    const h = entre(2.5, 5.5);
    const morro = new THREE.Mesh(
      new THREE.ConeGeometry(entre(3, 5), h, 6),
      new THREE.MeshLambertMaterial({ color: um(pista.mountains || [pista.ground]), flatShading: true }),
    );
    morro.position.set(-12 + i * 4 + entre(-1, 1), h / 2 - 0.3, entre(-13, -10));
    morro.rotation.y = entre(0, Math.PI);
    g.add(morro);
  }

  const enfeites = (pista.decorations || []).filter((n) => createModelo(n));
  const por = (quantos, x0, x1, z0, z1, t0, t1) => {
    for (let feitos = 0, tentativas = 0; feitos < quantos && tentativas < 40; tentativas++) {
      const x = entre(x0, x1), z = entre(z0, z1), tamanho = entre(t0, t1);
      if (!livre(x, z, tamanho * 0.5)) continue;
      const item = itemDaCena(um(enfeites), tamanho);
      item.position.set(x, 0, z);
      item.rotation.y = entre(-0.6, 0.6);
      g.add(item);
      ocupados.push([x, z, tamanho * 0.5]);
      feitos++;
    }
  };
  if (enfeites.length) {
    por(7, -6.5, 6.5, -8, -3.6, 1.1, 1.8);   // a fileira do fundo
    por(2, -4.4, -2.7, -2.2, 1.2, 0.7, 1.1);  // lado esquerdo
    por(2, 2.7, 4.4, -2.2, 1.2, 0.7, 1.1);    // lado direito
    por(2, -3.4, 3.4, 1.8, 2.8, 0.35, 0.5);   // miudinhos na frente
  }

  const bichos = (pista.ambience || []).map((a) => a.kind).filter((k) => VOAM.has(k) && createModelo(k));
  for (let i = 0; bichos.length && i < 3; i++) {
    const item = itemDaCena(um(bichos), 0.55);
    item.position.set(entre(-3.2, 3.2), entre(0.4, 1.3), entre(-3, 0.5));
    item.rotation.y = entre(-1, 1);
    g.add(item);
  }
}

// O céu da pista num quadro: o degradê de `sky` (de cima para baixo).
export function ceuDaPista(pista, largura = 64, altura = 128) {
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  const pincel = tela.getContext('2d');
  const degrade = pincel.createLinearGradient(0, 0, 0, altura);
  degrade.addColorStop(0, pista.sky[0]);
  degrade.addColorStop(1, pista.sky[1]);
  pincel.fillStyle = degrade;
  pincel.fillRect(0, 0, largura, altura);
  return tela;
}

// A cena da figurinha arco-íris: o chão da pista, um caminho (no arranjo
// 'trilha') e os modelos arrumados, com o unicórnio posado no meio quando
// a história tem um. `raio` é o tamanho do chão: grande na foto do álbum
// (some na névoa), pequeno no cartão da corrida.
export function cenaDaFigurinha(figurinha, { raio = 10 } = {}) {
  const pista = TRACKS[figurinha.pista];
  const { arranjo, itens, unicornio } = figurinha.cena;
  const g = new THREE.Group();
  const chao = new THREE.Mesh(new THREE.CircleGeometry(raio, 28), new THREE.MeshLambertMaterial({ color: pista.ground }));
  chao.rotation.x = -Math.PI / 2;
  g.add(chao);
  if (arranjo === 'trilha') {
    const comprimento = Math.min(raio * 2, 16);
    const caminho = new THREE.Mesh(new THREE.PlaneGeometry(1.5, comprimento), new THREE.MeshLambertMaterial({ color: pista.path }));
    caminho.rotation.x = -Math.PI / 2;
    caminho.position.set(0, 0.01, 2 - comprimento / 2);
    g.add(caminho);
  }
  const lugares = ARRANJOS[arranjo](itens.length, !!unicornio);
  // Na foto do álbum (chão grande) a cena ganha o resto da pista em volta:
  // sem isso eram três modelos soltos num gramado vazio.
  if (raio > 5) {
    const ocupados = lugares.map(([x, z, tamanho]) => [x, z, tamanho * 0.55]);
    if (unicornio) ocupados.push([arranjo === 'destaque' ? 1.0 : 0, arranjo === 'destaque' ? 0.7 : 0.35, 1.0]);
    if (arranjo === 'trilha') for (let z = 2; z > -9; z -= 1) ocupados.push([0, z, 0.9]);
    preencher(g, pista, figurinha.id, ocupados);
  }
  itens.forEach((nome, i) => {
    const [x, z, tamanho] = lugares[i];
    const item = itemDaCena(nome, tamanho);
    item.position.set(x, 0, z);
    // Cada um virado um pouquinho para a câmera, e não todos iguais.
    item.rotation.y = Math.sin(i * 2.3) * 0.5;
    g.add(item);
  });
  if (unicornio) {
    const u = posar(createUnicorn(CHARACTERS[unicornio[0]]), unicornio[1]);
    // Três-quartos de frente: a frente do unicórnio é -z; girado assim ela
    // vai para -x e bem para +z, onde está a câmera.
    const pose = new THREE.Group();
    pose.add(u);
    pose.scale.setScalar(0.58);
    pose.rotation.y = Math.PI / 2 + 0.75;
    pose.position.set(arranjo === 'destaque' ? 1.0 : 0, 0, arranjo === 'destaque' ? 0.7 : 0.35);
    g.add(pose);
  }
  return g;
}

// As molduras: dourada (a de sempre), prateada e arco-íris. A arco-íris é a
// mesma geometria pintada por vértice, com a cor dando a volta no cartão.
let molduraArcoIris = null;
function molduraColorida() {
  if (molduraArcoIris) return molduraArcoIris;
  molduraArcoIris = moldura().clone();
  const pos = molduraArcoIris.attributes.position;
  const cores = new Float32Array(pos.count * 3);
  const cor = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const giro = Math.atan2(pos.getY(i) / ALTURA, pos.getX(i) / LARGURA) / (Math.PI * 2) + 0.5;
    cor.setHSL(giro, 0.85, 0.62).toArray(cores, i * 3);
  }
  molduraArcoIris.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return molduraArcoIris;
}

const ESTILO = {
  dourada: { fundo: 0xfff6d8, estrela: 0xfff1a8, brilho: 0xffd166 },
  prateada: { fundo: 0xeef3fb, estrela: 0xffffff, brilho: 0xdfe8f7 },
  arcoiris: { fundo: 0xffffff, estrela: 0xffffff, brilho: 0xffb3e6 },
};

function molduraDo(tipo) {
  if (tipo === 'arcoiris') {
    return new THREE.Mesh(molduraColorida(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2a40, fog: false }));
  }
  const material = tipo === 'prateada'
    ? new THREE.MeshLambertMaterial({ color: 0xdfe6f2, emissive: 0x3d4656, fog: false })
    : new THREE.MeshLambertMaterial({ color: 0xffc53d, emissive: 0x6a4500, fog: false });
  return new THREE.Mesh(moldura(), material);
}

// O que vai dentro do cartão, do tamanho do quadro: o modelo (dourada), o
// unicórnio posado (prateada) ou a cena em miniatura (arco-íris).
function recheio(figurinha) {
  if (figurinha.tipo === 'dourada' || !figurinha.tipo) return modeloDaFigurinha(figurinha, 1.05);
  const dentro = figurinha.tipo === 'prateada'
    ? (() => { const u = unicornioDaFigurinha(figurinha); u.rotation.y = Math.PI / 2 + 0.7; return u; })()
    : (() => { const c = cenaDaFigurinha(figurinha, { raio: 2.9 }); c.rotation.x = 0.5; return c; })();
  // Centrado e do tamanho do quadro, como modeloDaFigurinha.
  const caixa = new THREE.Box3().setFromObject(dentro);
  const medidas = caixa.getSize(new THREE.Vector3());
  const centro = caixa.getCenter(new THREE.Vector3());
  const g = new THREE.Group();
  dentro.position.sub(centro);
  g.add(dentro);
  const escala = (figurinha.tipo === 'arcoiris' ? 0.94 : 1.08) / (Math.max(medidas.x, medidas.y) || 1);
  g.scale.setScalar(escala);
  // Inteiro na frente do fundo: atrás dele, o fundo meio transparente
  // desbotava metade do unicórnio.
  g.position.z = (medidas.z / 2) * escala + 0.03;
  return g;
}

// O cartão que nasce na pista: dourado, prateado ou arco-íris.
export function createStickerCard(figurinha) {
  const tipo = figurinha.tipo || 'dourada';
  const estilo = ESTILO[tipo];
  const g = new THREE.Group();
  g.add(molduraDo(tipo));

  // O fundo do cartão: um céu clarinho, meio transparente, para o modelo
  // se destacar do chão da pista sem esconder o outro lado quando gira. Na
  // arco-íris é o céu da pista dela, inteiro: a cena é um pedaço da pista.
  // (Fora do navegador, no npm run check, não há canvas: vai a cor de baixo.)
  const temTela = typeof document !== 'undefined';
  const fundoMat = tipo === 'arcoiris' && !temTela
    ? new THREE.MeshBasicMaterial({ color: new THREE.Color(TRACKS[figurinha.pista].sky[1]), side: THREE.DoubleSide, fog: false })
    : tipo === 'arcoiris'
    ? new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ceuDaPista(TRACKS[figurinha.pista])), side: THREE.DoubleSide, fog: false })
    : new THREE.MeshBasicMaterial({
      color: estilo.fundo, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, fog: false,
    });
  if (fundoMat.map) fundoMat.map.colorSpace = THREE.SRGBColorSpace;
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(LARGURA - 0.16, ALTURA - 0.16), fundoMat);
  if (tipo === 'arcoiris') fundo.position.z = -0.04;
  g.add(fundo);

  g.add(recheio(figurinha));

  // Três estrelinhas nos cantos, para o cartão piscar de longe.
  const estrelaMat = new THREE.MeshBasicMaterial({ color: estilo.estrela, fog: false });
  [[-0.55, 0.7], [0.58, 0.62], [0.52, -0.72]].forEach(([x, y], i) => {
    const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + i * 0.015, 0), estrelaMat);
    e.position.set(x, y, 0.05);
    g.add(e);
  });

  // O brilho é menor e mais fraco que o da chave: com o mesmo, o cartão
  // virava uma bola de luz e o desenho de dentro sumia.
  const halo = createGlow(estilo.brilho, 1.05, 0.18);
  g.add(halo);
  g.scale.setScalar(1.15);
  g.userData = { kind: 'sticker', figurinha: figurinha.id, glow: halo };
  return g;
}
