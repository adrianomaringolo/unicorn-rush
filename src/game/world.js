// O mundo que corre em direção ao unicórnio: chão, decoração lateral,
// listras da pista, corações, estrelas e obstáculos.
//
// Tudo fica dentro de `root`, então trocar de pista é jogar fora um mundo
// inteiro e montar outro (ver Game.buildWorld).
import * as THREE from 'three';
import { LANES, LANES_PONTE, SPAWN_DISTANCE, DESPAWN_DISTANCE, COLORS, MODES, DEFAULT_MODE, BARRIER, OVERHEAD } from './config.js';
import { TRACKS, DEFAULT_TRACK } from './tracks.js';
import { createHeart, createStar, createKey, createGlow } from '../models/collectibles.js';
import { createStickerCard, FIGURINHA } from '../models/stickers.js';
import { createPowerup, createRainbowWave, POWERUP_LIST, ARCO_IRIS } from '../models/powerups.js';
import { createRainbowChest } from '../models/chest.js';
import {
  createGround, createDecoration, createObstacle, createOverhead, createBarrier, createCloud, createWaveCrest,
  createRainbow, createRainbowArch, createRainbowFloor, createMountains, createMoon, createStars, createSun, createLightningBolt,
  createDistanceMarker, createRecordBanner, createStartLine, createAmbience, animateAmbience,
  swaySeaweed,
} from '../models/scenery.js';

// O quanto do cenário de cada pista entra de verdade: os enfeites e os
// bichinhos que a pista pede (em tracks.js) vezes isto. A paisagem é o
// fundo — cheia demais, ela disputa o olho com o que importa, que são os
// obstáculos e o que se pega na pista. Um número só aqui, em vez de
// mexer pista por pista, para a proporção entre elas continuar a mesma.
const DENSIDADE_DO_CENARIO = 0.6;

// A distância mínima entre a beira da pista e um enfeite. Colado na pista
// (era 4,8), o enfeite passava no canto do olho a toda hora e ainda se
// confundia com obstáculo.
const DISTANCIA_DO_CENARIO = 6;

const TRACK_LENGTH = Math.abs(SPAWN_DISTANCE) + DESPAWN_DISTANCE;

// A onda da Bomba Arco-Íris.
//
// Ela nasce **atrás** do unicórnio, na altura da câmera: assim a primeira
// coisa que a criança vê é a cortina colorida passando por cima dela, e só
// depois indo embora pista afora. Nascendo à frente, a onda saía do campo
// próximo em dois quadros e virava um risquinho no horizonte.
//
// A velocidade é bem maior que a da corrida (senão não alcançaria nada), mas
// não tanto a ponto de sumir antes de ser vista.
// A que distância nasce o que a lição do modo Aprender manda para a pista.
// Bem mais perto que o normal (-90): a criança precisa ver a coisa chegando
// logo depois de ler a frase, senão a aula e o que ela ensina se separam. E
// é isto que dá o ritmo da lição — a -46 ela levava 92 s, tempo demais para
// quem tem quatro anos.
const LESSON_SPAWN_Z = -38;

// O cartão de figurinha é um prêmio difícil, não um item a mais:
//
//   - no máximo **um por corrida** (uma fase, uma rodada do Desafio ou do
//     Livre) — se passar sem pegar, foi-se;
//   - nem toda corrida tem: `chance` é sorteada uma vez, quando ela começa;
//   - ele nasce numa linha sorteada entre `primeira` e `ultima` (de ~8 s a
//     ~1 min de corrida). Uma fase curta pode acabar antes — e tudo bem;
//   - e nasce na altura dos outros itens (`ALTURA`), na faixa livre, como um
//     power-up: pega-se no chão ou pulando. `pular` é 0 — sem altura mínima
//     (ver Game.checkCollisions).
// A chance de nascer um coração (ou estrela) em cada faixa de uma fileira:
// na faixa livre, que sempre dá para pegar, e nas outras, que disputam
// lugar com os obstáculos. Os corações compram os enfeites, então eles não
// podem chover: com 0,45 e 0,22 a criança comprava a loja inteira em
// poucas corridas. Mais escassos, cada enfeite vira uma conquista.
const COLETA = { livre: 0.3, outras: 0.14 };

const STICKER = { chance: 0.5, primeira: 12, ultima: 80, ALTURA: 1.2, pular: 0 };

// Trechos especiais: às vezes a pista vira outra coisa por umas `linhas`
// linhas (~15 s). Nem toda corrida tem: `chance` é sorteada quando ela
// começa, e é **um por corrida** — chega entre `primeira` linhas de corrida
// (~12 a 25 s) e não volta. Hoje há um:
//
//   - ponte: a Ponte de Arco-Íris. O chão vira faixas de arco-íris, arcos
//     passam por cima e não nasce obstáculo nenhum. No meio dela a estrada
//     **alarga para cinco faixas** (LANES_PONTE; `ponteLarga`, que o Game
//     lê para mover o unicórnio) e duas trilhas de estrelas serpenteiam e
//     se cruzam. As primeiras e as últimas linhas ficam nas três faixas de
//     sempre, para a entrada e a saída serem suaves. É um respiro e um
//     prêmio no meio da corrida — e em metade das pontes (`bau`) vem um
//     baú arco-íris no meio do caminho, para pegar (ver Game.collectBau).
//
// Quem entra e sai avisa o Game (`onTrecho`), que mostra o nome e toca o
// som. Na saída, duas linhas sem obstáculo, para ninguém sair do túnel de
// cara num tronco.
const sortearEntre = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const TRECHO = { chance: 0.5, primeira: [20, 42], linhas: 24, respiro: 2, bau: 0.5 };
// A trilha de estrelas: a faixa de cada linha, indo e voltando — nas três
// faixas de sempre e nas cinco da ponte larga. A segunda trilha é o espelho
// da primeira, e as duas se cruzam no meio.
const SERPENTE = [1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0];
const SERPENTE_LARGA = [2, 3, 4, 4, 3, 2, 1, 0, 0, 1];
// Quantas linhas na entrada e na saída ficam com três faixas.
const PONTE_ESTREITA = 3;

const WAVE_START_Z = 9;
const WAVE_SPEED = 55;
const WAVE_TIME = 1.9;
const DISSOLVE_TIME = 0.45;
const MARKER_STEP = 100;      // de quantos em quantos passos vem uma placa
// A que distância do zero fica o portal de partida. Não é em cima do
// unicórnio: assim ele aparece inteiro no quadro, e a criança passa por
// baixo dele no primeiro segundo de corrida.
const START_AT = 7;

// Altura de voo (ou de nado) de cada bichinho e distância mínima da pista.
const AMBIENCE_SPOT = {
  firefly:   { alto: [0.6, 4.2], longe: 5 },
  butterfly: { alto: [0.5, 2.6], longe: 5 },
  bee:       { alto: [0.4, 2.2], longe: 5 },
  fly:       { alto: [0.3, 1.8], longe: 4 },
  bird:      { alto: [4, 11],    longe: 0 },   // passarinho pode cruzar por cima
  fish:      { alto: [0.9, 5.5], longe: 4.5 },
  bubble:    { alto: [0.1, 1.2],  longe: 4.5 },   // sobe sozinha na animação
  ant:       { alto: [0.12, 0.12], longe: 4.4 },  // andando no chão
  // As duas do Vulcão sobem sozinhas na animação, então nascem rente ao chão.
  spark:     { alto: [0.1, 0.8],  longe: 4.5 },
  smoke:     { alto: [0.05, 0.4], longe: 6 },
  // O floco desce na animação, então nasce embaixo e o ciclo o joga lá para
  // cima; pode cair em cima da pista, que é o que faz parecer nevando.
  snow:      { alto: [0, 0.5],    longe: 0 },
  rain:      { alto: [0, 0.5],    longe: 0 },   // igual ao floco: cai na animação
  // A folha também cai na animação, mas nasce um pouco mais alta que a
  // neve — ela vem das copas das árvores, não do céu inteiro.
  leaf:      { alto: [0, 1.4],    longe: 0 },
  seagull:   { alto: [3.5, 10],   longe: 0 },   // planando por cima da pista
  parrot:    { alto: [4, 10],     longe: 0 },   // cruza sobre a pista, como o passarinho
  // O meteorito atravessa: o x vem da animação, então nasce no meio.
  meteorite: { alto: [-6, 16],    longe: 0 },
};

export class World {
  constructor(scene, track = TRACKS[DEFAULT_TRACK]) {
    this.scene = scene;
    this.track = track;
    this.entities = [];      // corações, estrelas e obstáculos ativos
    this.paisagem = [];      // o cenário de um trecho especial (ver TRECHO)
    this.decorations = [];
    this.stripes = [];
    this.clouds = [];
    this.sparkles = [];
    this.wave = null;              // a onda da bomba, quando há uma
    this.bombGraceRows = 0;        // linhas ainda por vir que a Bomba deixa sem obstáculo
    this.spawnTimer = 0;
    this.rowsSincePower = 0;      // espaça os power-ups na pista
    this.rowsSinceKey = 99;       // espaça as chaves mágicas do modo Fases
    this.rowsSinceSticker = 0;
    this.stickerRow = Infinity;
    // Quem diz qual figurinha nasce é o Game (ele sabe o que já foi colado):
    // uma função que devolve o id de uma que falta, ou null.
    this.figurinhaQueFalta = null;
    this.markers = [];            // placas de distância e faixa do recorde
    this.nextMarker = MARKER_STEP;
    this.recordAt = 0;
    this.mode = MODES[DEFAULT_MODE];

    this.root = new THREE.Group();
    scene.add(this.root);

    this.group = new THREE.Group();   // o que corre junto com a pista
    this.root.add(this.group);

    // A terra: o chão, a serra, o cenário da beira, os bichinhos e as
    // placas. Tudo junto num grupo só porque, na Ponte de Arco-Íris, ela
    // afunda inteira e deixa o unicórnio no meio das nuvens (ver `ceu`).
    this.terra = new THREE.Group();
    this.root.add(this.terra);
    this.ceu = 0;              // 0 = na pista; 1 = só nuvens em volta
    this.ceuAlvo = 0;
    this.mar = null;           // o mar de nuvens, montado na primeira ponte

    this.terra.add(createGround(track));
    // Pista sem `mountains` não tem horizonte: é o Espaço, onde a ausência de
    // chão e de serra é justamente o que dá a sensação de estar voando.
    if (track.mountains) this.terra.add(createMountains(track));

    this.buildBackdrop();
    this.buildAmbience();
    this.buildStripes();
    this.buildDecorations();
    this.buildWaves();
    this.buildClouds();
    this.buildSparkles();
  }

  // Cada pista tem seu "quadro" no fundo: arco-íris, nuvens de algodão
  // ou lua cheia com estrelas.
  buildBackdrop() {
    if (this.track.backdrop === 'moon') {
      const moon = createMoon();
      moon.position.set(19, 17, -84);
      this.root.add(moon);
      // No Espaço as estrelas também vêm por baixo: sem chão, é o que dá
      // a impressão de voar no meio delas.
      this.root.add(createStars(this.track.starsBelow ? 140 : 90, !!this.track.starsBelow));
      this.backdrop = moon;
      return;
    }

    if (this.track.backdrop === 'sun') {
      const sun = createSun();
      sun.position.set(-16, 22, -82);
      this.root.add(sun);
      this.backdrop = sun;
      return;
    }

    // Na Tempestade também cai raio: um só, guardado, que reaparece em
    // outro lugar do céu a cada trovão.
    if (this.track.lightning) {
      this.bolt = createLightningBolt();
      this.root.add(this.bolt);
      this.boltLife = 0;
    }

    if (this.track.backdrop === 'rainbow') {
      const rainbow = createRainbow();
      rainbow.position.set(0, -2, -78);
      this.root.add(rainbow);
      this.backdrop = rainbow;
    }
  }

  // Cai um raio: nasce num ponto qualquer do céu, do tamanho que der, e
  // fica no ar por um instante. Quem chama é o Game, junto com o clarão e o
  // trovão (ver Game.applyLightning).
  flashBolt() {
    if (!this.bolt) return;
    this.bolt.position.set(-30 + Math.random() * 60, 26 + Math.random() * 6, -70 - Math.random() * 14);
    this.bolt.scale.setScalar(0.8 + Math.random() * 0.6);
    this.bolt.rotation.z = (Math.random() - 0.5) * 0.4;
    this.bolt.visible = true;
    this.boltLife = 0.42;
  }

  // Ele não some de uma vez: pisca duas vezes e apaga, como raio de verdade.
  updateBolt(dt) {
    if (!this.bolt || this.boltLife <= 0) return;
    this.boltLife -= dt;
    if (this.boltLife <= 0) { this.bolt.visible = false; return; }
    const t = this.boltLife / 0.42;
    this.bolt.visible = Math.sin(t * 34) > -0.35;
    for (const parte of this.bolt.children) {
      if (parte.material) parte.material.opacity = Math.min(1, t * 1.5) * 0.95;
    }
  }

  // Bichinhos rodeando a pista: borboletas e abelhas no Campo, passarinhos
  // no Céu, vagalumes na Noite, peixinhos no Oceano…
  buildAmbience() {
    this.ambience = [];
    for (const { kind, count } of this.track.ambience || []) {
      const quantos = Math.max(1, Math.round(count * DENSIDADE_DO_CENARIO));
      for (let i = 0; i < quantos; i++) {
        const bug = createAmbience(kind);
        this.placeAmbience(bug, DESPAWN_DISTANCE - Math.random() * TRACK_LENGTH);
        this.terra.add(bug);
        this.ambience.push(bug);
      }
    }
  }

  placeAmbience(bug, z) {
    const spot = AMBIENCE_SPOT[bug.userData.kind] || AMBIENCE_SPOT.firefly;
    const [minY, maxY] = spot.alto;
    const side = Math.random() < 0.5 ? -1 : 1;
    // Longe da pista o suficiente para não confundir com item para pegar.
    const x = spot.longe
      ? side * (spot.longe + Math.random() * 16)
      : (Math.random() - 0.5) * 46;
    bug.position.set(x, minY + Math.random() * (maxY - minY), z);
    bug.userData.home = bug.position.clone();
  }

  buildStripes() {
    const geo = new THREE.PlaneGeometry(6.6, 1.6);
    const mat = new THREE.MeshBasicMaterial({
      color: this.track.stripe,
      transparent: true,
      opacity: this.track.stripeOpacity,
    });
    for (let i = 0; i < 26; i++) {
      const stripe = new THREE.Mesh(geo, mat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.04, DESPAWN_DISTANCE - i * 4);
      this.terra.add(stripe);
      this.stripes.push(stripe);
    }
  }

  buildDecorations() {
    const quantos = Math.round((this.track.decorationCount || 40) * DENSIDADE_DO_CENARIO);
    const shore = this.track.shore;
    for (let i = 0; i < quantos; i++) {
      // Numa pista de beira-mar cada lado tem o seu conjunto: guarda-sol e
      // castelinho na areia, barco e prancha na água. O lado fica gravado no
      // enfeite, para ele voltar sempre do mesmo lado ao ser reciclado.
      const lado = shore ? (i % 2 === 0 ? shore.side : -shore.side) : 0;
      const nomes = !shore ? this.track.decorations
        : lado === shore.side ? shore.sandDecor : shore.seaDecor;
      const deco = createDecoration(this.track, nomes);
      deco.userData.side = lado;
      this.placeDecoration(deco, DESPAWN_DISTANCE - Math.random() * TRACK_LENGTH);
      this.terra.add(deco);
      this.decorations.push(deco);
    }
  }

  // Cristas de onda espalhadas pela metade de água, que sobem e descem no
  // lugar enquanto correm com o mundo.
  buildWaves() {
    this.waves = [];
    const shore = this.track.shore;
    if (!shore) return;
    for (let i = 0; i < 22; i++) {
      const crista = createWaveCrest(shore.foam);
      this.placeWave(crista, DESPAWN_DISTANCE - Math.random() * TRACK_LENGTH);
      this.terra.add(crista);
      this.waves.push(crista);
    }
  }

  placeWave(crista, z) {
    const shore = this.track.shore;
    crista.position.set(-shore.side * (5.5 + Math.random() * 26), 0.02, z);
  }

  placeDecoration(deco, z) {
    // Sem beira-mar, cai de qualquer lado; com, respeita o lado dele.
    const side = deco.userData.side || (Math.random() < 0.5 ? -1 : 1);
    // O que flutua fica um pouco afundado, e mais longe: barco encostado na
    // pista pareceria obstáculo.
    const naAgua = this.track.shore && side === -this.track.shore.side;
    const dist = naAgua ? 7 + Math.random() * 16 : DISTANCIA_DO_CENARIO + Math.random() * 14;
    deco.position.set(side * dist, naAgua ? -0.12 : 0, z);
  }

  buildClouds() {
    // Pista sem `cloud` não tem nuvem nenhuma — é o caso do Oceano, que se
    // passa debaixo da água.
    if (!this.track.cloud) return;
    for (let i = 0; i < 14; i++) {
      const cloud = createCloud(this.track.cloud);
      cloud.position.set(
        (Math.random() - 0.5) * 90,
        12 + Math.random() * 14,
        DESPAWN_DISTANCE - Math.random() * TRACK_LENGTH * 1.6
      );
      cloud.scale.setScalar(1 + Math.random());
      this.root.add(cloud);
      this.clouds.push(cloud);
    }
  }

  buildSparkles() {
    const geo = new THREE.IcosahedronGeometry(0.12, 0);
    for (let i = 0; i < 40; i++) {
      const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COLORS.star, transparent: true }));
      s.visible = false;
      s.userData.life = 0;
      this.root.add(s);
      this.sparkles.push(s);
    }
  }

  burst(position, color = COLORS.star) {
    let used = 0;
    for (const s of this.sparkles) {
      if (s.userData.life > 0) continue;
      s.position.copy(position);
      s.material.color.setHex(color);
      s.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 5, Math.random() * 5 + 1, (Math.random() - 0.5) * 5
      );
      s.userData.life = 0.6;
      s.visible = true;
      if (++used >= 10) break;
    }
  }

  // Zera as placas e reposiciona a faixa do recorde da vez.
  resetMarkers(recordDistance = 0) {
    for (const marker of this.markers) this.terra.remove(marker);
    this.markers.length = 0;
    this.nextMarker = MARKER_STEP;
    this.recordAt = recordDistance > MARKER_STEP / 2 ? recordDistance : 0;
    this.recordPlaced = false;
  }

  // `distance` é quanto o unicórnio já correu. A placa nasce lá na frente já
  // na posição certa, para cruzar com ele exatamente no número dela.
  spawnMarkers(distance) {
    const alcance = Math.abs(SPAWN_DISTANCE);

    while (distance + alcance >= this.nextMarker) {
      this.addMarker(createDistanceMarker(this.nextMarker), distance, this.nextMarker);
      this.nextMarker += MARKER_STEP;
    }

    if (this.recordAt && !this.recordPlaced && distance + alcance >= this.recordAt) {
      this.addMarker(createRecordBanner(), distance, this.recordAt);
      this.recordPlaced = true;
    }
  }

  // Planta o portal de partida no começo da pista. Quem chama é o Game, no
  // início de toda corrida — e só ali: nas telas de menu o mundo está
  // parado, e um portal em volta do unicórnio atrapalharia a escolha.
  placeStart() {
    this.addMarker(createStartLine(), 0, START_AT);
  }

  addMarker(marker, distance, at) {
    marker.position.set(0, 0, -(at - distance));
    this.terra.add(marker);
    this.markers.push(marker);
  }

  // Tira da pista tudo o que não é cenário: os itens (obstáculos, prêmios,
  // power-ups, cartões) e as marcas (placas de distância, faixa do recorde,
  // portal). É a pista dos menus — ver Game.tick.
  esvaziarPista() {
    this.limparPaisagem();
    this.trecho = null;
    if (!this.entities.length && !this.markers.length) return;
    for (const e of this.entities) this.group.remove(e);
    this.entities.length = 0;
    for (const m of this.markers) this.terra.remove(m);
    this.markers.length = 0;
    this.clearWave();
  }

  reset(mode = this.mode) {
    this.mode = mode;
    for (const e of this.entities) this.group.remove(e);
    this.entities.length = 0;
    this.spawnTimer = 0;
    this.rowsSincePower = 0;
    this.sortearFigurinha();
    this.rowsSinceBarrier = 0;
    this.barrierDone = false;
    this.rowsSinceOverhead = 0;
    this.bombGraceRows = 0;
    this.limparPaisagem();
    this.trecho = null;
    this.linhasAteTrecho = Math.random() < TRECHO.chance ? sortearEntre(TRECHO.primeira) : Infinity;
    if (mode.scripted) this.clearLessonItems();
    for (const s of this.sparkles) { s.userData.life = 0; s.visible = false; }
    this.clearWave();
  }

  // ---- Bomba Arco-Íris -------------------------------------------------
  //
  // Uma parede de luz colorida sai de junto do unicórnio e varre a pista
  // para a frente, mais rápido do que se corre. Tudo o que ela alcança
  // desmancha: o obstáculo gira, encolhe, sobe e vira faíscas.
  //
  // A onda é uma só de cada vez — pegar duas bombas seguidas recomeça a
  // varredura em vez de acumular duas paredes.
  //
  // `extraRows` é o bônus do nível de evolução: a onda já limpa tudo o que
  // está visível sozinha, então "limpar mais" quer dizer manter as
  // próximas `extraRows` linhas sem obstáculo enquanto elas nascem (ver
  // `spawnRow`) — o rastro mágico continuando um pouco mais pista adentro.
  rainbowBlast(extraRows = 0) {
    this.clearWave();
    const mesh = createRainbowWave();
    mesh.position.z = WAVE_START_Z;
    this.group.add(mesh);
    this.wave = { mesh, z: WAVE_START_Z, idade: 0 };
    this.bombGraceRows = extraRows;
  }

  clearWave() {
    if (!this.wave) return;
    this.group.remove(this.wave.mesh);
    this.wave.mesh.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
    this.wave = null;
  }

  // Marca para desmanchar tudo o que a onda já passou.
  updateWave(dt) {
    if (!this.wave) return;
    const onda = this.wave;
    onda.idade += dt;
    onda.z -= WAVE_SPEED * dt;
    onda.mesh.position.z = onda.z;
    // Vai crescendo e sumindo conforme se afasta, para não virar uma parede
    // sólida parada no horizonte.
    const t = Math.min(1, onda.idade / WAVE_TIME);
    onda.mesh.scale.set(1 + t * 0.55, 1 + t * 0.4, 1);
    // Some só no fim: desbotar desde o começo tirava a cortina justamente na
    // parte em que ela passa perto e aparece inteira.
    const fade = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
    for (const faixa of onda.mesh.children) {
      if (faixa.material) faixa.material.opacity = fade * (faixa.material.userData?.base ?? 0.9);
    }

    for (const e of this.entities) {
      if (e.userData.kind !== 'obstacle') continue;
      if (e.userData.knocked || e.userData.dissolving !== undefined) continue;
      // A onda está mais à frente (z menor) do que o obstáculo: já passou
      // por ele.
      if (e.position.z < onda.z) continue;
      this.dissolve(e);
    }

    if (t >= 1 || onda.z < SPAWN_DISTANCE) this.clearWave();
  }

  // O obstáculo desmancha: começa com um estouro de faíscas na cor dele e
  // some girando.
  dissolve(entity) {
    entity.userData.dissolving = 0;
    const cor = entity.children.find((c) => c.isMesh)?.material?.color?.getHex() ?? 0xffffff;
    this.burst(entity.position.clone().setY(0.9), cor);
    this.burst(entity.position.clone().setY(1.4), ARCO_IRIS[Math.floor(Math.random() * ARCO_IRIS.length)]);
  }

  // Um power-up a cada tantas linhas, e nunca dois seguidos.
  rollPowerup() {
    this.rowsSincePower += 1;
    if (this.rowsSincePower < 12) return null;
    if (Math.random() > 0.35) return null;

    // No modo Livre não há obstáculo nem vidas: fica de fora quem depende de
    // um dos dois (ver `needsObstacles` e `needsLives` em powerups.js). Lá só
    // nascem os que servem de qualquer jeito (Ímã, Turbo, Pena, Dobro…).
    const pool = POWERUP_LIST.filter(
      (p) => this.mode.obstacles || !(p.needsObstacles || p.needsLives)
    );
    this.rowsSincePower = 0;

    // Sorteio por peso: quase todos valem 1, a Bomba Arco-Íris vale 0,2. A
    // velocidade pode sobrescrever um peso (o Devagarinho põe a bomba em 1,
    // ver DIFFICULTIES.facil.powerWeights).
    const peso = (p) => this.mode.powerWeights?.[p.id] ?? p.weight ?? 1;
    const total = pool.reduce((soma, p) => soma + peso(p), 0);
    let ponto = Math.random() * total;
    for (const p of pool) {
      ponto -= peso(p);
      if (ponto <= 0) return p.id;
    }
    return pool[pool.length - 1].id;
  }

  // Chave mágica: só depois de passar `keyGap` linhas, e ainda assim por
  // sorteio — é o que deixa uma chave longe da outra na pista.
  rollKeyLane() {
    if (!this.mode.keyChance) return -1;
    this.rowsSinceKey += 1;
    // `keyLuck` é a Pérola (ver Game.reset): com ela a chave sai mais vezes,
    // e a espera mínima entre uma e outra encurta um pouco.
    const sorte = this.keyLuck ?? 1;
    if (this.rowsSinceKey < (this.mode.keyGap || 10) / sorte) return -1;
    if (Math.random() > this.mode.keyChance * sorte) return -1;
    this.rowsSinceKey = 0;
    return Math.floor(Math.random() * LANES.length);
  }

  // Se esta corrida vai ter figurinha, e em que linha (ver STICKER).
  sortearFigurinha() {
    this.rowsSinceSticker = 0;
    this.stickerRow = Math.random() < STICKER.chance
      ? STICKER.primeira + Math.floor(Math.random() * (STICKER.ultima - STICKER.primeira))
      : Infinity;
  }

  // Figurinha: uma só por corrida, e só uma que ainda falta na página da
  // pista. Se a linha sorteada for de barreira, cortina ou power-up, ela
  // espera a próxima linha que puder.
  rollSticker() {
    if (!this.figurinhaQueFalta) return null;
    this.rowsSinceSticker += 1;
    if (this.rowsSinceSticker < this.stickerRow) return null;
    const id = this.figurinhaQueFalta();
    if (!FIGURINHA[id]) return null;
    this.stickerRow = Infinity;               // a desta corrida já saiu
    return id;
  }

  // O cartão no alto: só cola com um pulo (ver STICKER).
  addSticker(id, lane) {
    const cartao = createStickerCard(FIGURINHA[id]);
    cartao.userData.pular = STICKER.pular;
    this.addEntity(cartao, lane, STICKER.ALTURA);
  }

  // Barreira: ocupa as três pistas, então não tem desvio — ou pula, ou bate.
  // Por isso ela é rara, nunca vem colada na anterior e demora mais para
  // aparecer pela primeira vez.
  rollBarrier() {
    if (!this.mode.obstacles || !this.mode.barrierChance) return false;
    this.rowsSinceBarrier += 1;
    const espera = this.barrierDone ? BARRIER.gap : BARRIER.firstGap;
    if (this.rowsSinceBarrier < espera) return false;
    if (Math.random() > this.mode.barrierChance) return false;
    this.rowsSinceBarrier = 0;
    this.barrierDone = true;
    // Nem cortina logo depois: o pulo e o "fica no chão" não vêm colados.
    this.rowsSinceOverhead = 0;
    return true;
  }

  // Cortina no alto: devolve quantas pistas ela cobre (2 ou 3), ou 0 se esta
  // linha não tem cortina. Como a barreira, ela toma a linha inteira e
  // nunca vem colada na anterior (ver OVERHEAD).
  rollOverhead() {
    const chance = this.mode.overheadChance ?? 0;
    if (!this.mode.obstacles || !chance) return 0;
    this.rowsSinceOverhead += 1;
    if (this.rowsSinceOverhead < OVERHEAD.gap) return 0;
    if (Math.random() > chance) return 0;
    this.rowsSinceOverhead = 0;
    // A barreira também espera: depois de passar por baixo, não vem um pulo
    // obrigatório na linha seguinte.
    this.rowsSinceBarrier = Math.min(this.rowsSinceBarrier, BARRIER.gap - OVERHEAD.gap);
    return Math.random() < OVERHEAD.tres ? 3 : 2;
  }

  // A linha da cortina: ela no meio das pistas que cobre, e corações
  // embaixo, na altura de quem passa correndo — o prêmio de ficar no chão.
  // Na de duas, a faixa que sobra fica livre (é o desvio), com o power-up
  // da vez se houver um.
  spawnOverheadRow(faixas) {
    const primeira = faixas === 3 ? 0 : Math.floor(Math.random() * 2);
    const cobertas = LANES.slice(primeira, primeira + faixas);
    const cortina = createOverhead(this.track, faixas);
    cortina.position.set(cobertas.reduce((a, b) => a + b, 0) / faixas, 0, SPAWN_DISTANCE);
    cortina.userData.baseY = 0;
    this.group.add(cortina);
    this.entities.push(cortina);
    for (let lane = 0; lane < LANES.length; lane++) {
      const embaixo = lane >= primeira && lane < primeira + faixas;
      if (embaixo) this.addEntity(createHeart(), lane, 1.15);
      else {
        const powerId = this.rollPowerup();
        if (powerId !== null) this.addEntity(createPowerup(powerId), lane, 1.25);
      }
    }
  }

  // ---- A lição do modo Aprender ----------------------------------------
  //
  // Aqui o mundo só monta a pista da aula. Quem decide quando a aula acaba,
  // se ela passou ou se precisa recomeçar é o Game (ver Game.updateLesson):
  // isso depende de a criança ter feito o movimento pedido, que é assunto de
  // jogo, não de cenário.
  spawnLessonItems(aula) {
    for (const item of aula.itens || []) this.addLessonItem(item, 0);
    // O `depois` nasce meio passo atrás: é o que o power-up da aula serve
    // para enfrentar, e precisa vir depois dele, não junto.
    for (const item of aula.depois || []) this.addLessonItem(item, -16);
  }

  // Ainda tem coisa da aula a caminho do unicórnio?
  get lessonAhead() {
    return this.entities.some((e) => e.userData.licao && e.position.z < 3);
  }

  // Tira da pista o que sobrou da aula (para recomeçá-la do zero).
  clearLessonItems() {
    for (let i = this.entities.length - 1; i >= 0; i--) {
      if (!this.entities[i].userData.licao) continue;
      this.group.remove(this.entities[i]);
      this.entities.splice(i, 1);
    }
  }

  addLessonItem({ o, faixa = 1, faixas = 3, altura, recuo: proprio }, recuo) {
    // O item pode dizer o próprio recuo, quando a aula depende da distância
    // entre duas coisas (é o caso dos dois obstáculos do pulo duplo).
    const z = LESSON_SPAWN_Z + (proprio ?? recuo);
    let obj;
    let y = altura ?? 1.15;

    if (o === 'barrier') {
      obj = createBarrier(this.track);
      y = 0;
      faixa = 1;
    } else if (o === 'rock') {
      obj = createObstacle(this.track);
      y = 0;
    } else if (o === 'overhead') {
      // A cortina larga fica no meio das faixas que cobre; a de três, no
      // meio da pista, como a barreira.
      obj = createOverhead(this.track, faixas);
      y = 0;
      if (faixas === 3) faixa = 1;
    } else if (o === 'key') {
      obj = createKey();
      y = altura ?? 1.2;
    } else if (o === 'heart') {
      obj = createHeart();
    } else if (o === 'star') {
      obj = createStar();
    } else {
      obj = createPowerup(o);
      y = altura ?? 1.25;
    }

    obj.userData.licao = true;
    obj.userData.baseY = y;
    obj.position.set(LANES[faixa], y, z);
    this.group.add(obj);
    this.entities.push(obj);
  }

  spawnRow(difficulty) {
    // Na lição quem manda na pista é o Game, uma aula por vez.
    if (this.mode.scripted) return;

    // Um trecho especial em andamento toma a linha inteira; e, quando a
    // contagem chega a zero, começa o próximo.
    if (this.trecho || --this.linhasAteTrecho <= 0) {
      this.spawnTrechoRow();
      return;
    }

    // A Bomba Arco-Íris evoluída deixa um rastro depois da varredura: por
    // `bombGraceRows` linhas, a pista nasce como se não tivesse obstáculo
    // nenhum — o mesmo caminho do modo Livre, mas de passagem —, e só então
    // volta ao normal.
    const limpando = this.bombGraceRows > 0;
    if (limpando) this.bombGraceRows -= 1;

    // A barreira toma a linha inteira: nada mais nasce junto, fora o prêmio
    // de quem pula, flutuando na altura do salto.
    if (!limpando && this.rollBarrier()) {
      const barreira = createBarrier(this.track);
      barreira.position.set(0, 0, SPAWN_DISTANCE);
      this.group.add(barreira);
      this.entities.push(barreira);
      this.addEntity(this.makeCollectible(), 1, 1.75);
      return;
    }

    // A cortina no alto também toma a linha inteira (ver spawnOverheadRow).
    const faixas = limpando ? 0 : this.rollOverhead();
    if (faixas) {
      this.spawnOverheadRow(faixas);
      return;
    }

    const powerId = this.rollPowerup();
    // Power-up e chave nunca saem na mesma linha, para não competirem.
    const keyLane = powerId === null ? this.rollKeyLane() : -1;
    // Nem a figurinha divide a linha com o power-up ou a chave: cada prêmio
    // raro chega sozinho.
    const stickerId = powerId === null && keyLane === -1 ? this.rollSticker() : null;

    // Modo Livre (ou uma linha que a Bomba deixou limpa): nada de obstáculo,
    // só itens espalhados pelas pistas — e a chave, que antes era sorteada
    // aqui em cima e jogada fora sem nunca nascer. Quem só joga no Livre não
    // via chave nenhuma na pista.
    if (!this.mode.obstacles || limpando) {
      const powerLane = powerId === null ? -1 : Math.floor(Math.random() * LANES.length);
      const stickerLane = stickerId ? Math.floor(Math.random() * LANES.length) : -1;
      for (let lane = 0; lane < LANES.length; lane++) {
        if (lane === keyLane) this.addEntity(createKey(), lane, 1.2);
        else if (lane === powerLane) this.addEntity(createPowerup(powerId), lane, 1.25);
        else if (lane === stickerLane) this.addSticker(stickerId, lane);
        else if (Math.random() < 0.32) this.addEntity(this.makeCollectible(), lane, 1.15);
      }
      return;
    }

    // Sorteia uma pista livre para o jogador sempre ter saída.
    const freeLane = Math.floor(Math.random() * LANES.length);
    // A figurinha nasce na pista livre, como os power-ups: dá para pegar
    // no chão ou pulando, sem obstáculo no caminho.
    const stickerLane = stickerId ? freeLane : -1;
    // No modo Fases quem manda na dificuldade é a fase; nos outros, a
    // velocidade já alcançada.
    const obstacleChance = this.mode.obstacleChance ?? (0.35 + difficulty * 0.25);

    for (let lane = 0; lane < LANES.length; lane++) {
      // A chave pode cair em qualquer pista — às vezes é preciso desviar
      // para chegar até ela.
      if (lane === keyLane) {
        this.addEntity(createKey(), lane, 1.2);
        continue;
      }

      if (lane === freeLane) {
        // O power-up sempre nasce na pista livre, para dar para pegar.
        if (powerId !== null) this.addEntity(createPowerup(powerId), lane, 1.25);
        else if (lane === stickerLane) this.addSticker(stickerId, lane);
        else if (Math.random() < COLETA.livre) this.addEntity(this.makeCollectible(), lane, 1.15);
        continue;
      }

      if (Math.random() < obstacleChance) {
        this.addEntity(createObstacle(this.track), lane, 0);
      } else if (Math.random() < COLETA.outras) {
        this.addEntity(this.makeCollectible(), lane, 1.15);
      }
    }
  }

  // Uma linha de trecho especial (ver TRECHO). A primeira linha só monta a
  // entrada; a última, a saída.
  spawnTrechoRow() {
    if (!this.trecho) {
      // O baú, quando vem, fica numa linha do miolo da ponte larga.
      const bauLinha = Math.random() < TRECHO.bau
        ? PONTE_ESTREITA + 3 + Math.floor(Math.random() * (TRECHO.linhas - 2 * PONTE_ESTREITA - 6))
        : -1;
      this.trecho = { tipo: 'ponte', linha: 0, bauLinha };
      this.onTrecho?.('ponte', true);
    }
    const tr = this.trecho;
    // O chão de arco-íris em toda linha, e um arco por cima a cada três:
    // arco em toda linha fechava um túnel que escondia as estrelas da frente.
    const chao = createRainbowFloor();
    // A primeira e a última faixa de chão avisam quando o unicórnio entra
    // na ponte e quando ela acaba (ver o laço da paisagem em `update`).
    if (tr.linha === 0) chao.userData.ponte = 'entrada';
    else if (tr.linha === TRECHO.linhas - 1) chao.userData.ponte = 'saida';
    this.addPaisagem(chao, 0.06, true);
    if (tr.linha % 3 === 0 || tr.linha === TRECHO.linhas - 1) this.addPaisagem(createRainbowArch(), 0.02);
    // As estrelas, da segunda à penúltima linha. Nas pontas, uma trilha
    // nas três faixas; no meio, duas trilhas espelhadas nas cinco — e às
    // vezes um coração numa faixa que sobrou.
    if (tr.linha > 0 && tr.linha < TRECHO.linhas - 1) {
      const larga = tr.linha >= PONTE_ESTREITA && tr.linha < TRECHO.linhas - PONTE_ESTREITA;
      const faixas = larga ? LANES_PONTE : LANES;
      const ocupadas = new Set();
      if (larga) {
        const a = SERPENTE_LARGA[(tr.linha - PONTE_ESTREITA) % SERPENTE_LARGA.length];
        ocupadas.add(a).add(faixas.length - 1 - a);
      } else {
        ocupadas.add(SERPENTE[tr.linha % SERPENTE.length]);
      }
      for (const f of ocupadas) this.addEntityX(createStar(), faixas[f], 1.15);
      const livres = faixas.map((_, i) => i).filter((i) => !ocupadas.has(i));
      if (tr.linha === tr.bauLinha) {
        // Na faixa livre mais perto do meio, apoiado no chão da ponte.
        const faixa = livres.sort((a, b) => Math.abs(a - 2) - Math.abs(b - 2))[0];
        const bau = createRainbowChest();
        bau.scale.setScalar(1.05);
        // O brilho que respira, como o dos outros prêmios (ver `glow` em
        // `update`): o baú tem de se destacar da trilha de estrelas.
        const brilho = createGlow(0xffd166, 1.9, 0.34);
        brilho.position.y = 0.55;
        bau.add(brilho);
        bau.userData.glow = brilho;
        bau.userData.kind = 'bau';
        this.addEntityX(bau, faixas[faixa], 0.25);
      } else if (Math.random() < 0.4) {
        this.addEntityX(createHeart(), faixas[livres[Math.floor(Math.random() * livres.length)]], 1.15);
      }
    }
    tr.linha += 1;
    if (tr.linha >= TRECHO.linhas) {
      this.trecho = null;
      this.linhasAteTrecho = Infinity;          // um por corrida
      this.bombGraceRows = Math.max(this.bombGraceRows, TRECHO.respiro);
      this.onTrecho?.('ponte', false);
    }
  }

  // O cenário de um trecho fica fora de `entities`: não é coletado, não é
  // puxado pelo ímã e não bate. `estica` é o chão, que vai até onde nasce a
  // próxima linha (ver o fim de `update`).
  addPaisagem(obj, y, estica = false) {
    obj.position.set(0, y, SPAWN_DISTANCE);
    obj.userData.comprimento = 0;
    if (estica) this.paisagemEsticar = obj;
    this.group.add(obj);
    this.paisagem.push(obj);
  }

  limparPaisagem() {
    for (const p of this.paisagem || []) this.group.remove(p);
    this.paisagem = [];
    this.paisagemEsticar = null;
    // Sem ponte, de volta à terra na hora (menu, corrida nova).
    this.ponteLarga = false;
    this.ceu = 0;
    this.ceuAlvo = 0;
    if (this.terra) { this.terra.position.y = 0; this.terra.visible = true; }
    if (this.mar) this.mar.visible = false;
  }

  // O mar de nuvens da ponte: tufos brancos dos dois lados e por baixo da
  // estrada, um pouco abaixo dela. Montado uma vez, na primeira ponte.
  montarMar() {
    this.mar = new THREE.Group();
    this.mar.visible = false;
    this.nuvensDoMar = [];
    for (let i = 0; i < 70; i++) {
      const nuvem = createCloud(0xffffff);
      this.placeNuvemDoMar(nuvem, DESPAWN_DISTANCE - Math.random() * TRACK_LENGTH * 1.3, i);
      this.mar.add(nuvem);
      this.nuvensDoMar.push(nuvem);
    }
    this.root.add(this.mar);
  }

  // Um terço por baixo da estrada (fundo, para a ponte parecer flutuar), o
  // resto dos lados, cada vez mais longe e mais baixo.
  placeNuvemDoMar(nuvem, z, i = Math.floor(Math.random() * 3)) {
    const lado = Math.random() < 0.5 ? -1 : 1;
    const embaixo = i % 3 === 0;
    // As de baixo bem fundas, e as dos lados longe da ponte larga (que vai
    // até x = 6): grandes como são, rentes elas furavam o chão de arco-íris.
    const x = embaixo ? (Math.random() - 0.5) * 9 : lado * (8.5 + Math.random() * 40);
    const y = embaixo ? -8 - Math.random() * 3 : -2.4 - Math.random() * 2.2 - Math.abs(x) * 0.04;
    nuvem.position.set(x, y, z);
    nuvem.scale.setScalar(embaixo ? 2 + Math.random() * 1.5 : 1.6 + Math.random() * 2);
  }

  // A terra afunda e o mar de nuvens sobe (ou o contrário), em ~0,6 s.
  updateCeu(dt, move) {
    if (this.ceu === this.ceuAlvo && this.ceu === 0) return;
    const passo = dt * 1.7;
    this.ceu = this.ceuAlvo > this.ceu ? Math.min(this.ceuAlvo, this.ceu + passo) : Math.max(this.ceuAlvo, this.ceu - passo);
    const e = this.ceu * this.ceu * (3 - 2 * this.ceu);     // suave nas pontas
    this.terra.position.y = -e * 40;
    this.terra.visible = this.ceu < 1;
    this.mar.position.y = (1 - e) * -16;
    this.mar.visible = this.ceu > 0;
    for (const nuvem of this.nuvensDoMar) {
      nuvem.position.z += move;
      if (nuvem.position.z > DESPAWN_DISTANCE + 8) this.placeNuvemDoMar(nuvem, SPAWN_DISTANCE - 10 - Math.random() * 30);
    }
  }

  makeCollectible() {
    return Math.random() < (this.mode.obstacles ? 0.12 : 0.2) ? createStar() : createHeart();
  }

  addEntity(obj, lane, y) {
    this.addEntityX(obj, LANES[lane], y);
  }

  // O mesmo, por posição: a ponte larga põe itens fora das três faixas.
  addEntityX(obj, x, y) {
    obj.position.set(x, y, SPAWN_DISTANCE);
    // A altura com que ele nasceu é dele: sem isto o balanço abaixo puxava
    // todo colecionável para uma altura fixa por tipo, e o prêmio que fica
    // **em cima da barreira** (a 1,75) caía para 1,15 — dentro dela.
    obj.userData.baseY = y;
    this.group.add(obj);
    this.entities.push(obj);
  }

  // Tira da pista tudo o que nasceu nela (obstáculos, prêmios, power-ups),
  // sem mexer no resto — as faíscas de um enfeite recém-vestido continuam.
  limparItens() {
    for (const e of this.entities) this.group.remove(e);
    this.entities.length = 0;
  }

  // `semItens`: o cenário corre, mas nenhuma linha nova nasce — a pista
  // vazia dos menus (ver Game.tick).
  update(dt, speed, difficulty, elapsed, { semItens = false } = {}) {
    const move = speed * dt;

    for (const stripe of this.stripes) {
      stripe.position.z += move;
      if (stripe.position.z > DESPAWN_DISTANCE) stripe.position.z -= 26 * 4;
    }

    for (let i = this.markers.length - 1; i >= 0; i--) {
      const marker = this.markers[i];
      marker.position.z += move;
      if (marker.position.z > DESPAWN_DISTANCE + 4) {
        this.terra.remove(marker);
        this.markers.splice(i, 1);
      }
    }

    for (const deco of this.decorations) {
      deco.position.z += move;
      if (deco.position.z > DESPAWN_DISTANCE + 6) this.placeDecoration(deco, SPAWN_DISTANCE - Math.random() * 20);
      // A alga balança na correnteza (ver swaySeaweed em scenery.js).
      if (deco.userData.algas) swaySeaweed(deco, elapsed);
      // A roda-gigante gira, e as cabines penduradas ficam sempre em pé —
      // é o giro contrário que faz isso, o mesmo truque de uma roda de
      // verdade (ver ferrisWheel em scenery.js).
      const roda = deco.userData.roda;
      if (roda) {
        roda.rotation.z = elapsed * 0.35;
        for (const braco of roda.children) {
          if (braco.userData.pendurada) braco.rotation.z = -roda.rotation.z;
        }
      }

      // As pás do moinho giram no vento da tempestade (ver windmill).
      const helice = deco.userData.helice;
      if (helice) helice.rotation.z = elapsed * 1.1 + helice.userData.fase;

      // O que flutua balança na água em vez de ficar parado.
      if (deco.userData.side && this.track.shore && deco.userData.side === -this.track.shore.side) {
        deco.position.y = -0.12 + Math.sin(elapsed * 1.6 + deco.position.z * 0.35) * 0.09;
        deco.rotation.z = Math.sin(elapsed * 1.3 + deco.position.z * 0.3) * 0.07;
      }
    }

    for (const crista of this.waves || []) {
      crista.position.z += move;
      if (crista.position.z > DESPAWN_DISTANCE + 4) this.placeWave(crista, SPAWN_DISTANCE - Math.random() * 20);
      // Sobe, desce e estica: é o que faz a água parecer viva.
      const t = elapsed * 1.7 + crista.userData.fase;
      crista.position.y = 0.02 + Math.sin(t) * 0.05;
      crista.scale.x = 0.8 + Math.sin(t * 0.8) * 0.25;
      crista.children[0].material.opacity = 0.22 + (Math.sin(t) * 0.5 + 0.5) * 0.3;
    }

    for (const bug of this.ambience) {
      bug.position.z += move;
      if (bug.position.z > DESPAWN_DISTANCE + 6) {
        this.placeAmbience(bug, SPAWN_DISTANCE - Math.random() * 20);
        continue;
      }
      const desloc = animateAmbience(bug, elapsed);
      bug.position.x = bug.userData.home.x + desloc.x;
      bug.position.y = bug.userData.home.y + desloc.y;
    }

    for (const cloud of this.clouds) {
      cloud.position.z += move * 0.35;
      if (cloud.position.z > DESPAWN_DISTANCE + 20) cloud.position.z -= TRACK_LENGTH * 1.6;
    }

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.position.z += move;

      // Obstáculo alcançado pela onda da bomba: gira, encolhe, sobe e some.
      if (e.userData.dissolving !== undefined) {
        e.userData.dissolving += dt;
        const t = Math.min(1, e.userData.dissolving / DISSOLVE_TIME);
        e.scale.setScalar(Math.max(0.001, 1 - t));
        e.rotation.y += dt * 11;
        e.rotation.x += dt * 5;
        e.position.y += dt * 2.4;
        if (t >= 1) {
          this.group.remove(e);
          this.entities.splice(i, 1);
        }
        continue;
      }

      // Obstáculo que levou a trombada: sai girando pelos ares.
      if (e.userData.knocked) {
        e.userData.knock.y -= 22 * dt;
        e.position.addScaledVector(e.userData.knock, dt);
        e.rotation.x += dt * 7;
        e.rotation.z += dt * 5;
        if (e.position.y < -4) {
          this.group.remove(e);
          this.entities.splice(i, 1);
        }
        continue;
      }
      // O Dobro: corações e estrelas crescem até o dobro enquanto vale, e
      // voltam ao normal quando acaba — os que nascem durante ele também.
      if (e.userData.kind === 'heart' || e.userData.kind === 'star') {
        const alvo = this.dobro ? 2 : 1;
        const agora = e.scale.x;
        if (agora !== alvo) e.scale.setScalar(Math.abs(alvo - agora) < 0.01 ? alvo : agora + (alvo - agora) * Math.min(1, 10 * dt));
      }
      if (e.userData.kind !== 'obstacle') {
        e.rotation.y += dt * 2.2;
        // `baseY` é onde ele foi posto; os padrões por tipo só valem para o
        // que nasceu sem altura dita (nada, hoje).
        const base = e.userData.baseY ?? (e.userData.kind === 'powerup' ? 1.3
          : e.userData.kind === 'key' ? 1.2 : 1.15);
        e.position.y = base + Math.sin(elapsed * 3 + e.position.z * 0.2) * 0.12;
        // O brilho respira junto com o item.
        const glow = e.userData.glow;
        if (glow) {
          if (e.userData.glowSize === undefined) e.userData.glowSize = glow.scale.x;
          glow.scale.setScalar(e.userData.glowSize * (1 + Math.sin(elapsed * 4 + e.position.z) * 0.12));
        }
      }
      if (e.position.z > DESPAWN_DISTANCE) {
        this.group.remove(e);
        this.entities.splice(i, 1);
      }
    }

    for (let i = this.paisagem.length - 1; i >= 0; i--) {
      const p = this.paisagem[i];
      p.position.z += move;
      // A ponte chegando ao unicórnio: a terra some e entram as nuvens (e a
      // música da ponte, pelo Game). Acabando, volta tudo.
      if (p.userData.ponte === 'entrada' && p.position.z > -6) {
        p.userData.ponte = null;
        if (!this.mar) this.montarMar();
        this.ceuAlvo = 1;
        this.ponteLarga = true;
        this.onPonte?.(true);
      } else if (p.userData.ponte === 'saida' && p.position.z - p.userData.comprimento > -10) {
        p.userData.ponte = null;
        this.ceuAlvo = 0;
        this.ponteLarga = false;
        this.onPonte?.(false);
      }
      // O arco some antes de passar pela câmera: passando inteiro, ele
      // tomava a tela e escondia o unicórnio por um instante.
      if (p.userData.arco && p.position.z > -14) {
        const opacidade = Math.max(0, Math.min(1, (-p.position.z - 4) / 10));
        for (const parte of p.children) parte.material.opacity = opacidade;
        p.visible = opacidade > 0;
      }
      if (p.position.z - p.userData.comprimento > DESPAWN_DISTANCE) {
        this.group.remove(p);
        this.paisagem.splice(i, 1);
        if (p.userData.arco) p.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      }
    }

    for (const s of this.sparkles) {
      if (s.userData.life <= 0) continue;
      s.userData.life -= dt;
      s.position.addScaledVector(s.userData.velocity, dt);
      s.userData.velocity.y -= 9 * dt;
      s.material.opacity = Math.max(0, s.userData.life / 0.6);
      if (s.userData.life <= 0) s.visible = false;
    }

    this.updateWave(dt);
    this.updateCeu(dt, move);

    this.updateBolt(dt);

    if (this.backdrop) this.backdrop.rotation.z = Math.sin(elapsed * 0.2) * 0.03;

    if (semItens) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnRow(difficulty);
      this.spawnTimer = this.mode.spawnInterval * (1.1 - difficulty * 0.25);
      // O chão do trecho vai daqui até onde a próxima linha vai nascer (um
      // tiquinho a mais, para não abrir fresta entre um pedaço e outro).
      if (this.paisagemEsticar) {
        const comprimento = speed * this.spawnTimer + 0.2;
        this.paisagemEsticar.scale.z = comprimento;
        this.paisagemEsticar.userData.comprimento = comprimento;
        this.paisagemEsticar = null;
      }
    }
  }
}
