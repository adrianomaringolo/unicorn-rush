// Núcleo do jogo: cena, câmera, estado do jogador e laço principal.
import * as THREE from 'three';
import {
  LANES, LANES_PONTE, LANE_CHANGE_SPEED, MODES, DEFAULT_MODE, TUTORIAL_MODE, DIFFICULTIES,
  DEFAULT_DIFFICULTY, JUMP_VELOCITY, DOUBLE_JUMP_VELOCITY, MAX_JUMPS, FLIP_TIME, RUSH_SPEED,
  GRAVITY, FLY_HEIGHT, START_LIVES, INVULNERABLE_TIME, HEART_POINTS, HEARTS_PER_KEY, COLORS, STATE,
} from './config.js';
import { createUnicorn, animateUnicorn, WING_SCALE } from '../models/unicorn.js';
import {
  CHARACTERS, CHARACTER_LIST, DEFAULT_CHARACTER, characterPrice, CHARACTER_SLOTS, isFastOn, hoverTime,
} from '../models/characters.js';
import { getPortraits, pararFotos } from '../models/portraits.js';
import { vestirEnfeites } from '../models/accessories.js';
import { getTrackPortraits } from '../models/trackPortraits.js';
import { ALTO_LIVRE, ALTO_BATE, ALTO_POR_CIMA } from '../models/scenery.js';
import { TRACKS, TRACK_LIST, DEFAULT_TRACK, trackPrice, TRACK_SLOTS } from './tracks.js';
import { LEVEL_COUNT, levelData } from './levels.js';
import { World } from './world.js';
import { createRainbowTrail, updateRainbowTrail, resetRainbowTrail } from '../models/rainbowTrail.js';
import { POWERUPS, powerLevelMultiplier } from '../models/powerups.js';
import { CHANCE, podeComprarChance, comprarChance } from './chance.js';
import { createGlow } from '../models/collectibles.js';
import { createHeartsToKey, updateHeartsToKey, disposeHeartsToKey } from '../models/keyReward.js';
import { createAuras, updateAuras, FLASH_TIME } from '../models/auras.js';
import { createCharacterAura, updateCharacterAura } from '../models/characterAura.js';
import { createInput } from './input.js';
import { sfx } from './audio.js';
import { haptics } from './haptics.js';
import { getSave, update, isTestMode, activeProfile } from './storage.js';
import * as music from './music.js';
import { falaVitoria } from './falas.js';
import { capituloAberto, pistasAbertas, unicorniosAbertos } from './capitulos.js';
import { watchInstall } from './install.js';
import { speak, setOn as setSpeech, restaurarVozes } from './speech.js';
import { withIcons } from './icons.js';
import { storyPages } from './story.js';
import { t } from './i18n.js';
import { nomeDoPerfil } from './texto.js';
import { lessonsFor } from './tutorial.js';
import { criarTelaPintura } from './telaPintura.js';
import { hasUpdate, onUpdate } from './update.js';
import { metodosDoAlbum } from './telas/album.js';
import { metodosDosEnfeites } from './telas/enfeites.js';
import { metodosDaMissao } from './telas/bau.js';
import { metodosDaLoja } from './telas/loja.js';
import { metodosDaPintura } from './telas/pintar.js';
import { metodosDoTempo } from './telas/tempo.js';
import { metodosDaCopia } from './telas/copia.js';
import { metodosDaTrilha } from './telas/trilha.js';
import { metodosDaHistoria } from './telas/historia.js';
import { metodosDasBoasVindas } from './telas/boasvindas.js';
import { metodosDosPerfis } from './telas/perfis.js';
import { metodosDosAdultos } from './telas/adultos.js';
import { metodosDasEscolhas } from './telas/escolhas.js';
import { metodosDaLicao } from './telas/licao.js';

const CAMERA = { height: 5.1, distance: 9.4, fov: 55 };
// A câmera no lobby (a tela inicial): baixa e de frente para o unicórnio,
// com o céu atrás, enquadrando ele no palco entre o logo e as figurinhas.
// Em pé a tela é estreita: ela recua para o modelo girando caber entre as
// bolhas das laterais. Deitado, a distância vale para um celular (tela bem
// larga); numa tela mais quadrada, como a do tablet, a coluna do meio fica
// estreita e a câmera recua junto (ver `update`).
const LOBBY_CAMERA = {
  portrait: { height: 2.4, distance: 9.4, look: 1.0 },
  landscape: { height: 2.0, distance: 5.2, look: 0.9, aspect: 2.2 },
};
// Nas telas em bandeja a câmera é calculada (ver enquadrarBandeja): estes
// são só os parâmetros — a altura dela, os pixels do topo que são dos
// botões, quanto da faixa livre o unicórnio ocupa e os limites da distância.
const BANDEJA_CAMERA = { height: 2.4, topo: 70, fita: 28, preenche: 0.72, perto: 4.5, longe: 22 };
// O fim de uma fase vem em três tempos (ver Game.festejar):
//   1. a comemoração: só o unicórnio pulando e girando no meio da pista,
//      sem cartão, por `segundos`;
//   2. o resumo da corrida: corações, chaves e o tempo, um de cada vez;
//   3. os botões, que chegam `botoes` segundos depois do resumo, quando a
//      criança já teve tempo de ver os números.
// `camera` é o enquadramento da comemoração, perto e de frente.
const FESTA = { segundos: 3, botoes: 2, camera: { height: 2.3, distance: 6.2, look: 1.2 } };
// Os truques do unicórnio do lobby, um por toque, nesta ordem: o pulo com a
// cambalhota do pulo duplo, a empinada e o giro. `tempo` é quanto cada um
// dura, em segundos.
// A altura do meio do corpo do unicórnio (sem escala): é em volta dela que a
// cambalhota do lobby gira.
const MEIO_DO_CORPO = 1.0;
const EIXO_X = new THREE.Vector3(1, 0, 0);
const EIXO_Y = new THREE.Vector3(0, 1, 0);
const TRUQUES = [
  { tipo: 'pulo', tempo: 0.8, som: () => sfx.doubleJump() },
  { tipo: 'empina', tempo: 0.9, som: () => sfx.jump() },
  { tipo: 'giro', tempo: 0.75, som: () => sfx.star() },
];

// Os ecos do Eco: a que distância de lado eles correm (uma faixa), o quanto
// ficam para trás e o atraso do galope deles.
const LANE_WIDTH = 2.2;
const ECHO_LAG_Z = 0.35;
const ECHO_LAG = 0.12;

// Carência depois da Bomba Arco-Íris: o tempo que a onda leva para sair de
// trás do unicórnio e cobrir o campo próximo.
const BOMB_GRACE = 0.6;

// Libera a memória da GPU ao trocar de personagem.
function disposeObject(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry.dispose();
    const material = obj.material;
    Array.isArray(material) ? material.forEach((m) => m.dispose()) : material.dispose();
  });
}

// A cor lisa do palco nas telas de escolha: um lilás claro, que não é de
// nenhuma pista.
const FUNDO_VAZIO = 0xe9d8ff;

function gradientTexture(top, bottom) {
  const canvas = document.createElement('canvas');
  canvas.width = 2; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Celular/tablet: menos pixels e sombra menor para o jogo não engasgar.
function isHandheld() {
  return matchMedia('(hover: none) and (pointer: coarse)').matches
    || Math.min(innerWidth, innerHeight) < 500;
}

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;
    // A área de pintar (ver showPinturas): a tela de pintar e as miniaturas
    // das páginas já pintadas, guardadas só enquanto o jogo está aberto.
    this.telaPintura = criarTelaPintura(document.getElementById('pintura'));
    this.miniaturas = {};
    this.guiarPelaVoz();
    this.state = STATE.READY;
    this.handheld = isHandheld();
    this.save = getSave();
    restaurarVozes(this.save.vozes);
    this.mode = MODES[this.save.choices.mode] || MODES[DEFAULT_MODE];
    // Um save antigo pode apontar para algo que hoje está trancado.
    this.character = this.isOwned('character', this.save.choices.character)
      ? CHARACTERS[this.save.choices.character]
      : CHARACTERS[DEFAULT_CHARACTER];
    this.track = this.isOwned('track', this.save.choices.track)
      ? TRACKS[this.save.choices.track]
      : TRACKS[DEFAULT_TRACK];
    this.screen = 'home';      // tela de menu aberta agora
    this.storyPage = 0;        // página aberta do livro da história
    this.difficulty = DIFFICULTIES[this.save.choices.difficulty] || DIFFICULTIES[DEFAULT_DIFFICULTY];
    this.level = Math.min(this.trackLevels().unlocked, LEVEL_COUNT);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.handheld });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.handheld ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(COLORS.fog, 45, 105);

    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 300);
    this.camera.position.set(0, CAMERA.height, CAMERA.distance);
    this.camView = { height: CAMERA.height, distance: CAMERA.distance };

    this.addLights();
    this.buildWorld();
    this.buildCharacter();

    this.player = { lane: 1, x: 0, y: 0, vy: 0, grounded: true, invulnerable: 0, jumps: 0, flip: 0 };

    createInput(canvas, {
      onLeft: () => this.moveLane(-1),
      onRight: () => this.moveLane(1),
      onJump: () => this.jump(),
      onStart: () => {
        if (this.state === STATE.PLAYING) return;
        // Durante o portal o cartão da loja continua no DOM, escondido: sem
        // esta guarda o Enter apertaria o botão de trocar chaves de novo.
        if (this.screen === 'reveal') return;
        // Na comemoração não há cartão: o que estiver escondido no DOM é
        // da tela de antes da corrida.
        if (this.festa) return;
        // Pintando, o cartão de trás está escondido: o Enter não aperta nada.
        if (this.screen === 'pintura') return;
        this.ui.pressPrimaryButton();
      },
      onPause: () => this.togglePause(),
    });
    this.ui.onPause(() => this.togglePause());
    this.rush = false;                       // o ⚡ está apertado?
    this.rushLook = 0;                       // 0…1: o quanto as asas já cresceram
    this.featherLook = 0;                    // 0…1: o quanto a Pena Mágica já tingiu as asas
    this.contando = false;                   // a contagem da largada está no ar?
    this.retomando = false;                  // ...e ela é a da volta da pausa?
    this.ui.onRush(() => this.toggleRush());

    this.setupMuteButton();
    // Selo ao lado do nome do jogo: modo teste ligado sem aviso é receita
    // para achar que o progresso sumiu.
    this.ui.setTestBadge(isTestMode());
    setSpeech(this.save.speech);
    // Versão nova esperando: redesenha a tela para o botão aparecer sem
    // precisar sair e voltar.
    onUpdate(() => {
      if (this.state !== STATE.READY) return;   // correndo: fica para o menu
      this.render();
      this.maybeOfferUpdate();
    });
    watchInstall(() => {
      // O convite de instalar mora no cantinho dos adultos; se ele aparecer
      // enquanto a tela está aberta, é só redesenhar.
      if (this.state === STATE.READY && this.screen === 'grown') this.showGrownUps();
    });
    // Trocou de app ou bloqueou a tela? A corrida espera (e o áudio também,
    // em src/game/music.js) — ninguém perde vida enquanto está fora.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === STATE.PLAYING) this.pause();
    });
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    window.visualViewport?.addEventListener('resize', () => this.resize());
    this.resize();

    this.clock = new THREE.Clock();
    this.ui.setWallet(this.save.stats.keys || 0);
    this.reset();
    this.renderer.setAnimationLoop((agora) => this.quadro(agora));
  }

  // Monta (ou remonta) o cenário da pista escolhida.
  buildWorld() {
    if (this.world) {
      this.scene.remove(this.world.root);
      disposeObject(this.world.root);
    }
    this.world = new World(this.scene, this.track);
    // Um trecho especial começando (ver TRECHO, em world.js): o nome dele
    // na tela e o som de poder, para a criança perceber que algo mudou.
    this.world.onTrecho = (tipo, entrando) => {
      if (!entrando || this.state !== STATE.PLAYING) return;
      sfx.power();
      this.ui.toast(t('🌈 Ponte de arco-íris!'));
    };
    // Dentro da ponte (a terra afundou, só nuvens em volta) toca a música
    // dela; na saída, volta o tema da pista.
    this.world.onPonte = (dentro) => {
      // A estrada alarga de três para cinco faixas (e volta): a faixa do
      // unicórnio é renumerada para ele continuar no mesmo lugar — o meio
      // continua o meio. Saindo de uma das pontas, ele escorrega para a
      // faixa de fora das três.
      const p = this.player;
      p.lane = dentro ? p.lane + 1 : THREE.MathUtils.clamp(p.lane - 1, 0, LANES.length - 1);
      if (this.state !== STATE.PLAYING) return;
      music.play(dentro ? 'ponte' : this.track.id);
    };
    this.applyTrackLook();
    if (this.unicorn) this.applyTrackGlow();
    music.play(this.track.id);   // cada pista tem o seu tema
  }

  // Os dois ecos do Eco: cópias translúcidas dele, uma em cada faixa
  // vizinha. Existem porque o poder dele **já** alcança os dois lados
  // (`reach`, em Game.checkCollisions) — sem elas, os itens da faixa ao lado
  // sumiam sozinhos e ninguém entendia por quê.
  //
  // São unicórnios de verdade, montados pelo mesmo `createUnicorn`, e não
  // cópias congeladas: `animateUnicorn` é determinístico no tempo, então
  // basta animá-los com o mesmo relógio para galoparem em sincronia. O que
  // muda é a pintura — um material só, translúcido, no lugar das dezenas de
  // cores do original.
  buildEchoes() {
    this.disposeEchoes();
    if (!this.character.reach) return;

    this.echoMaterial = new THREE.MeshBasicMaterial({
      // Bem apagados: são eco, não gêmeos. A 0,45 eles competiam com o
      // próprio Eco e a criança perdia de vista qual dos três ela controla.
      color: 0xe9e2ff, transparent: true, opacity: 0.26, depthWrite: false, fog: false,
    });

    this.echoes = [-1, 1].map((lado) => {
      const eco = createUnicorn(this.character);
      eco.traverse((o) => {
        if (!o.isMesh) return;
        // A pintura original vai embora: um eco não tem cor própria.
        const antigo = o.material;
        Array.isArray(antigo) ? antigo.forEach((m) => m.dispose()) : antigo.dispose();
        o.material = this.echoMaterial;
        o.castShadow = false;
        o.receiveShadow = false;
      });
      eco.renderOrder = 1;
      eco.userData.lado = lado;
      eco.visible = false;
      this.scene.add(eco);
      return eco;
    });
  }

  disposeEchoes() {
    for (const eco of this.echoes || []) {
      this.scene.remove(eco);
      eco.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    }
    this.echoMaterial?.dispose();
    this.echoes = null;
    this.echoMaterial = null;
  }

  // Eles seguem o unicórnio uma faixa para cada lado, meio passo atrás — um
  // eco chega sempre um instante depois do som.
  updateEchoes(worldSpeed) {
    if (!this.echoes) return;
    const visivel = this.state === STATE.PLAYING;
    for (const eco of this.echoes) {
      eco.visible = visivel;
      if (!visivel) continue;
      eco.position.set(
        this.unicorn.position.x + eco.userData.lado * LANE_WIDTH,
        this.unicorn.position.y,
        this.unicorn.position.z + ECHO_LAG_Z
      );
      eco.rotation.copy(this.unicorn.rotation);
      // O atraso no tempo é o que faz parecer eco, e não gêmeo.
      animateUnicorn(eco, this.elapsed - ECHO_LAG, worldSpeed * 0.14, this.player.grounded);
    }
  }

  // Céu, neblina e luz mudam junto com a pista.
  applyTrackLook() {
    const track = this.track;
    (this.fundoGuardado || this.scene.background)?.dispose?.();
    this.fundoGuardado = null;
    if (this.world) this.world.root.visible = true;
    this.fundoVazio = false; // o próximo quadro refaz, se ainda for tela de escolha
    this.scene.background = gradientTexture(track.sky[0], track.sky[1]);
    this.scene.fog.color.setHex(track.fog.color);
    this.scene.fog.near = track.fog.near;
    this.scene.fog.far = track.fog.far;

    this.hemisphere.color.setHex(track.hemisphere.sky);
    this.hemisphere.groundColor.setHex(track.hemisphere.ground);
    this.hemisphere.intensity = track.hemisphere.intensity;
    this.sun.color.setHex(track.sun.color);
    this.sun.intensity = track.sun.intensity;
  }

  setTrack(id) {
    if (!TRACKS[id] || id === this.track.id) return;
    if (!this.isOwned('track', id)) return;
    this.track = TRACKS[id];
    update((save) => { save.choices.track = id; });
    this.buildWorld();
    // Cada pista tem o seu caminho de fases: ao trocar, a fase atual volta
    // para a última aberta daquela pista.
    this.level = Math.min(this.trackLevels().unlocked, LEVEL_COUNT);
    sfx.pick();
    speak(this.track.name);
    if (this.state !== STATE.PLAYING) this.render();
  }

  // Monta (ou remonta) o unicórnio e o rastro do personagem escolhido.
  buildCharacter() {
    this.disposeEchoes();
    if (this.unicorn) {
      this.scene.remove(this.unicorn);
      disposeObject(this.unicorn);
    }
    if (this.trail) {
      this.scene.remove(this.trail);
      disposeObject(this.trail);
    }

    this.unicorn = createUnicorn(this.character);
    // Primeiro o giro (y), depois a inclinação (x): assim a cambalhota e a
    // empinada acontecem no corpo do próprio unicórnio, para onde quer que ele
    // esteja virado — no menu ele fica girando, e na ordem padrão (x antes)
    // a empinada virava um tombo para o lado.
    this.unicorn.rotation.order = 'YXZ';
    vestirEnfeites(this.unicorn, this.vestindoDe(this.character.id));
    this.auras = createAuras();          // bolha, argolas e anéis de turbo
    this.unicorn.add(this.auras);

    // O jeito deste unicórnio: raios, folhinhas, gelo… (characterAura.js).
    // Vai dentro do próprio unicórnio, então some junto com ele na troca.
    this.charAura = createCharacterAura(this.character);
    if (this.charAura) this.unicorn.add(this.charAura);

    // Halo que só acende nas pistas escuras.
    this.nightGlow = createGlow(0xbfe9ff, 1.8, 0.085);
    this.nightGlow.position.y = 1.15;
    this.nightGlow.visible = false;
    this.unicorn.add(this.nightGlow);

    // Bolha de ar na cabeça, para respirar debaixo d'água.
    this.headBubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12),
      new THREE.MeshPhongMaterial({
        color: 0xdff6ff,
        transparent: true,
        opacity: 0.22,
        shininess: 90,
        specular: 0xffffff,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.headBubble.position.set(0, 0.02, -0.2);
    this.headBubble.renderOrder = 3;
    this.headBubble.visible = false;
    this.unicorn.userData.head.add(this.headBubble);

    this.scene.add(this.unicorn);
    this.buildEchoes();

    sfx.setPitch(this.character.voice);
    this.trail = createRainbowTrail(this.character.trail);
    this.scene.add(this.trail);
    resetRainbowTrail(this.trail, this.player?.x || 0, this.player?.y || 0);
    this.applyTrackGlow();
  }

  // Na pista da Noite o unicórnio acende: as próprias cores dele viram luz e
  // um halo suave aparece em volta. Nas outras pistas, tudo volta ao normal.
  applyTrackGlow() {
    // A pista acende o unicórnio (Noite, Espaço) — e o Sombra acende sozinho
    // em qualquer pista, porque brilhar no escuro é o jeitão dele.
    //
    // A Lua é a própria unicórnia da noite: na pista Noite ela brilha mais
    // que o padrão da pista (`nightGlow`), não só o brilho que todo mundo
    // ganha lá. Nas outras pistas ela é uma unicórnia normal.
    const propria = this.track.id === 'noite' && this.character.nightGlow;
    const glow = propria
      ? { intensity: this.character.nightGlow, halo: this.track.glow.halo }
      : (this.track.glow || this.character.glow);
    this.unicorn.traverse((obj) => {
      // `ownGlow` é o chifre do Sol e da Lua: brilha sozinho, na própria
      // cor, e não deve virar o brilho-no-escuro genérico da pista.
      if (obj.userData.ownGlow) return;
      const material = obj.isMesh ? obj.material : null;
      if (!material || !material.emissive || material === this.nightGlow.material) return;
      if (glow) material.emissive.copy(material.color).multiplyScalar(glow.intensity);
      else material.emissive.setHex(0x000000);
    });

    this.nightGlow.visible = !!glow;
    if (glow) this.nightGlow.material.color.setHex(glow.halo);

    // Debaixo d'água todo mundo ganha o capacete de ar — menos a Onda, que respira lá embaixo.
    this.headBubble.visible = !!this.track.helmet && this.character.id !== 'onda';
  }

  // A loja é a mesma para as duas coisas que se trocam por chaves — o
  // unicórnio e a pista. Só muda o que está sendo olhado.
  shopOf(kind) {
    return kind === 'track'
      ? {
        kind, guardados: 'tracks', lista: pistasAbertas(TRACK_LIST), slots: capituloAberto() >= 2 ? TRACK_SLOTS : 0,
        obter: (id) => TRACKS[id], preco: trackPrice,
        retratos: () => getTrackPortraits(TRACK_LIST),
        atual: () => this.track,
        aplicar: (id) => this.setTrack(id),
        voltar: () => this.showTrackPicker(),
        // A pista só tem uma frase (`tagline`), e ela vai na linha de baixo:
        // a de cima fica vazia em vez de repetir a mesma coisa.
        subtitulo: () => '',
        // Na ficha cabe a descrição longa; a `tagline` continua sendo a
        // linha curta da grade e do rodapé do menu, onde não cabe parágrafo.
        descricao: (item) => item.story || item.tagline,
        chamada: () => t('é para lá que a corrida vai'),
      }
      : {
        kind, guardados: 'characters', lista: unicorniosAbertos(CHARACTER_LIST), slots: capituloAberto() >= 2 ? CHARACTER_SLOTS : 0,
        obter: (id) => CHARACTERS[id], preco: characterPrice,
        retratos: () => this.retratosDosUnicornios(),
        atual: () => this.character,
        aplicar: (id) => this.setCharacter(id),
        voltar: () => this.showCharacterPicker(),
        subtitulo: (item) => item.title,
        descricao: (item) => item.story,
        chamada: (item) => t('{nome} vem correr com você', { nome: item.name }),
      };
  }

  // A posição guardada da grade. Não se apaga ao ser lida: escolher um
  // unicórnio na ficha redesenha a grade duas vezes (uma pelo `setCharacter`,
  // outra pelo `voltar`), e apagar na primeira fazia a segunda pular de
  // volta para o escolhido. Quem apaga é o `showHome`: chegar pela tela
  // inicial começa a grade do zero.
  gridScrollOrNull() {
    return this.gridScroll ?? null;
  }

  // Sem `price` vem liberado (só a Uni e o Campo); o resto, depois de trocado.
  // No modo teste tudo está liberado — sem escrever nada na loja, então
  // desligar o modo devolve as compras de verdade.
  isOwned(kind, id) {
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    if (!item) return false;
    if (isTestMode()) return true;
    // O Eco não tem preço, mas também não vem de graça: ele aparece quando
    // os outros forem todos libertados. Sem este caso ele contaria como
    // "sem preço, logo é seu" e estaria disponível desde o primeiro dia.
    if (item.earned) return this.storyEndUnlocked;
    if (!loja.preco(item)) return true;
    return (this.save.shop?.[loja.guardados] || []).includes(id);
  }

  get wallet() {
    return this.save.stats.keys || 0;
  }

  // A carteira dos enfeites: corações (ver storage.js, `enfeites`).
  get coracoes() {
    return this.save.enfeites?.coracoes || 0;
  }

  // Os retratos de perfil, cada um com os enfeites que está usando. Só o
  // retrato de quem trocou de enfeite é tirado de novo (portraits.js).
  retratosDosUnicornios() {
    return getPortraits(CHARACTER_LIST, 220, (id) => this.vestindoDe(id));
  }

  // O progresso das fases é por pista: cada uma tem as suas doze. A entrada
  // nasce na primeira vez que a pista é jogada.
  trackLevels(trackId = this.track.id) {
    const levels = this.save.levels;
    if (!levels[trackId]) levels[trackId] = { unlocked: 1, done: {} };
    return levels[trackId];
  }

  setCharacter(id) {
    if (!CHARACTERS[id] || id === this.character.id) return;
    if (!this.isOwned('character', id)) return;
    this.character = CHARACTERS[id];
    update((save) => { save.choices.character = id; });
    this.buildCharacter();
    sfx.pick();
    speak(this.character.name);
    if (this.state !== STATE.PLAYING) this.render();
  }

  // Setas do teclado passeiam pela grade que estiver aberta. Como a grade é
  // redesenhada a cada troca, o destaque nunca fica para trás.
  cycleMode(dir) {
    const lista = Object.values(MODES);
    const index = lista.findIndex((m) => m.id === this.mode.id);
    this.pickMode(lista[(index + dir + lista.length) % lista.length].id);
  }

  // As setas passeiam só pelo que já é seu: o trancado se pega tocando nele,
  // que é o que abre a troca.
  cycleItem(kind, dir) {
    const loja = this.shopOf(kind);
    const meus = loja.lista.filter((item) => this.isOwned(kind, item.id));
    if (meus.length < 2) return;
    const index = meus.findIndex((item) => item.id === loja.atual().id);
    loja.aplicar(meus[(index + dir + meus.length) % meus.length].id);
  }

  cycleCharacter(dir) { this.cycleItem('character', dir); }
  cycleTrack(dir) { this.cycleItem('track', dir); }

  // Cada unicórnio tem as suas pistas (ver `fast` em characters.js): nelas
  // ele corre mais rápido, se a criança apertar o ⚡.
  isFastHere() {
    return isFastOn(this.character, this.track.id);
  }

  toggleRush() {
    if (!this.isFastHere()) return;
    this.rush = !this.rush;
    this.ui.showRush(true, this.rush);
    sfx.pick();
    this.ui.toast(this.rush ? t('⚡ Disparou!') : t('Voltou ao normal'));
    // Na lição, a aula do ⚡ só passa quando ele é **ligado** — desligar não
    // ensina nada.
    if (this.rush) this.lessonAction('rapido');
  }

  // Relâmpago da Tempestade: de vez em quando o céu clareia de uma vez e
  // volta ao normal em meio segundo. Mexe só na luz, então não custa nada —
  // e é o que faz a pista parecer viva sem mudar uma regra do jogo.
  applyLightning(dt) {
    if (!this.track.lightning) {
      if (this.flashBoost) { this.flashBoost = 0; this.applyTrackLook(); }
      return;
    }
    this.nextBolt = (this.nextBolt ?? 3) - dt;
    if (this.nextBolt <= 0) {
      this.nextBolt = 2.5 + Math.random() * 5;
      this.flashBoost = 1;
      this.world.flashBolt();     // o risco no céu
      sfx.thunder();
    }
    if (!this.flashBoost) return;

    this.flashBoost = Math.max(0, this.flashBoost - dt * 2.2);
    const f = this.flashBoost;
    this.hemisphere.intensity = this.track.hemisphere.intensity * (1 + f * 1.6);
    this.sun.intensity = this.track.sun.intensity * (1 + f * 2.2);
    if (f === 0) this.applyTrackLook();
  }

  // Com o ⚡ ligado as asas crescem e acendem; com a 🪶 Pena Mágica elas
  // também mudam de cor, para a cor dela — o aviso, no próprio personagem,
  // de que o próximo pulo vai bem mais alto e mais longo. As transições são
  // suaves nos dois sentidos (`rushLook` e `featherLook` vão de 0 a 1), senão
  // o unicórnio "pula de tamanho" ou de cor no meio da corrida.
  //
  // Os dois se somam quando acontecem juntos: o brilho soma ao da pista (na
  // Noite todo mundo já é aceso, e aqui as asas ficam ainda mais), e a cor
  // que acende é a que a Pena deixou nas asas, não a original.
  applyWingEffects(dt) {
    const alvoRush = this.state === STATE.PLAYING && this.rush && this.isFastHere() ? 1 : 0;
    const alvoFeather = this.state === STATE.PLAYING && this.powers.feather > 0 ? 1 : 0;
    const antes = this.rushLook + this.featherLook;
    this.rushLook += (alvoRush - this.rushLook) * Math.min(1, 7 * dt);
    this.featherLook += (alvoFeather - this.featherLook) * Math.min(1, 7 * dt);
    if (Math.abs(alvoRush - this.rushLook) < 0.002) this.rushLook = alvoRush;
    if (Math.abs(alvoFeather - this.featherLook) < 0.002) this.featherLook = alvoFeather;
    // Nada mudou e não há o que desfazer: não gasta o quadro.
    if (this.rushLook + this.featherLook === antes && this.rushLook === 0 && this.featherLook === 0) return;

    const r = this.rushLook;
    const f = this.featherLook;
    const wings = this.unicorn.userData.wings;
    if (!wings) return;
    // `this.character.wing.scale` é o tamanho que o personagem já tinha em
    // repouso (ver makeWing, em unicorn.js) — sem ele aqui, a asa bem
    // pequena da Lulu (ou bem grande do Brasa) voltava ao tamanho padrão
    // assim que o Rápido ou a Pena Mágica ligavam uma vez, e ficava presa
    // nesse tamanho errado depois.
    // Cada asa guarda o próprio tamanho de repouso (`userData.escala`, ver
    // makeWing): é o do personagem — e o do enfeite de asa, se ele estiver
    // usando um.
    const cresce = 1 + 0.5 * r + 0.18 * f;
    const brilho = (this.track.glow?.intensity || 0) + 0.8 * r + 0.6 * f;
    const corPena = new THREE.Color(POWERUPS.feather.color);

    for (const wing of wings.children) {
      wing.scale.setScalar((wing.userData.escala ?? WING_SCALE) * cresce);
      wing.traverse((obj) => {
        const material = obj.isMesh ? obj.material : null;
        if (!material || !material.emissive) return;
        // A asa que acende sozinha (a de fogo) fica com o brilho dela.
        if (obj.userData.ownGlow) return;
        // A cor original de cada pena fica guardada uma vez só: é dela que
        // se parte a cada quadro, senão a mistura ia acumulando em cima de
        // si mesma e as asas convergiam todas para a cor da Pena.
        if (!material.userData.corBase) material.userData.corBase = material.color.clone();
        material.color.copy(material.userData.corBase).lerp(corPena, f);
        material.emissive.copy(material.color).multiplyScalar(brilho);
      });
    }
  }

  // Botãozinho de som no canto do HUD.
  setupMuteButton() {
    const button = document.querySelector('#mute');
    if (!button) return;
    const refresh = () => {
      button.innerHTML = withIcons(music.isMuted() ? '🔇' : '🔊');
      button.setAttribute('aria-pressed', String(music.isMuted()));
    };
    button.addEventListener('click', () => {
      music.setMuted(!music.isMuted());
      refresh();
    });
    refresh();
  }

  addLights() {
    this.hemisphere = new THREE.HemisphereLight(0xffffff, 0xffc3e6, 1.05);
    this.scene.add(this.hemisphere);

    this.sun = new THREE.DirectionalLight(0xfff3d6, 1.5);
    this.sun.position.set(8, 18, 10);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.handheld ? 512 : 1024, this.handheld ? 512 : 1024);
    const c = this.sun.shadow.camera;
    c.left = -18; c.right = 18; c.top = 18; c.bottom = -18; c.near = 1; c.far = 60;
    this.scene.add(this.sun);
  }

  // A tela pode ser larga (computador) ou alta e estreita (celular em pé).
  // Em pé, a câmera abre o campo de visão e afasta um pouco para as três
  // pistas continuarem cabendo na tela.
  resize() {
    // A altura de verdade da tela, para o CSS não confiar só no `dvh`.
    //
    // O `dvh` já resolveu a barra de endereço escondendo e mostrando (ver o
    // comentário de `.card` no style.css), mas em alguns aparelhos ele não
    // atualiza sozinho quando a barra muda — o cartão fica com uma altura
    // velha, acha que cabe, não rola, e os botões de baixo saem cortados.
    // `visualViewport.height` é a tela que existe **agora**, sempre; guardar
    // 1% dela numa variável CSS dá ao `.card` uma segunda fonte de altura,
    // que o style.css usa por cima do `dvh` (a última declaração vale).
    document.documentElement.style.setProperty(
      '--vh1', `${(window.visualViewport?.height ?? innerHeight) * 0.01}px`
    );

    const w = innerWidth;
    const h = innerHeight;
    const aspect = w / h;

    this.renderer.setSize(w, h);
    this.camera.aspect = aspect;
    this.portrait = aspect < 1;
    this.baseFov = this.portrait ? 64 : CAMERA.fov;
    this.camera.fov = this.baseFov;

    const zoom = THREE.MathUtils.clamp(1.25 / Math.max(aspect, 0.42), 1, 1.55);
    this.camView.distance = CAMERA.distance * zoom;
    this.camView.height = CAMERA.height * (1 + (zoom - 1) * 0.75);
    this.camera.updateProjectionMatrix();
  }

  // O recorde é **a distância**, e é **de cada pista em cada brincadeira**.
  //
  // Antes o painel "Recorde" mostrava pontos por modo enquanto a faixa no
  // chão marcava distância por modo: duas contas diferentes com o mesmo
  // nome, e a que a criança via na pista não era a que via no HUD. Agora é
  // a mesma, e na mesma unidade da caixinha "Distância" ao lado — dá para
  // comparar as duas de relance, correndo.
  //
  // Pista **e** modo, e não só pista: a marca é um lugar, mas o quanto se
  // corre nele depende da brincadeira. Uma partida de Desafio no Campo vai
  // muito mais longe que uma do Livre, que acaba assim que a meta de itens
  // fecha — com uma marca só por pista, a do Livre nunca mais apareceria.
  // As doze fases dividem um recorde só (`levels`), e não um por fase: o
  // recorde é da brincadeira, não de cada etapa dela.
  get best() {
    return this.save.stats.distances?.[this.recordKey] || 0;
  }

  // `campo:baby`, `oceano:levels`… Saves antigos guardavam só o modo, e
  // depois só a pista; nenhuma das duas formas casa com esta, então os
  // recordes recomeçam do zero em vez de quebrar.
  get recordKey() {
    return `${this.track.id}:${this.mode.id}`;
  }

  saveBest() {
    update((save) => {
      // Os pontos continuam guardados por modo — eles aparecem nas
      // estatísticas, mas não são mais "o recorde".
      if (this.score > (save.stats.bests[this.mode.id] || 0)) {
        save.stats.bests[this.mode.id] = Math.floor(this.score);
      }
      // A maior distância de cada pista, em cada brincadeira, vira a faixa
      // dourada da próxima vez que se correr ali daquele jeito.
      save.stats.distances ??= {};
      if (this.distance > (save.stats.distances[this.recordKey] || 0)) {
        save.stats.distances[this.recordKey] = Math.floor(this.distance);
      }
    });
  }

  // Meta do modo Livre: começa no `target` do modo e cresce a cada vitória.
  goalFor(mode) {
    if (!mode.target) return null;
    const step = (mode.targetStep || 0) * (this.save.babyLevel - 1);
    return Math.min(mode.targetMax || Infinity, mode.target + step);
  }

  get goal() {
    return this.goalFor(this.mode);
  }

  // O modo Fases usa os números da fase escolhida.
  levelMode(number) {
    return { ...MODES.levels, ...levelData(number), level: number };
  }

  startLevel(number) {
    this.level = Math.min(Math.max(1, number), LEVEL_COUNT);
    this.mode = this.levelMode(this.level);
    sfx.resume();
    music.play(this.track.id);
    update((save) => {
      save.choices.mode = 'levels';
      save.stats.runs += 1;
      save.stats.plays[this.track.id] = (save.stats.plays[this.track.id] || 0) + 1;
      save.stats.chars[this.character.id] = (save.stats.chars[this.character.id] || 0) + 1;
    });
    this.reset();
    this.world.placeStart();     // o portal de partida, em toda corrida
    this.state = STATE.PLAYING;
    this.ui.hideOverlay();
    // O ⚡ vale nas Fases também: correr mais rápido junta as chaves antes,
    // ao preço de mais obstáculo por segundo. E ele **atravessa a troca de
    // fase**: quem escolheu correr rápido não aperta de novo a cada fase —
    // só perde se o unicórnio não for rápido na pista.
    this.rush = this.rush && this.isFastHere();
    if (!this.rush) this.rushLook = 0;
    this.ui.showRush(this.isFastHere(), this.rush);

    this.largar(() => this.ui.showPause(true));
  }

  levelComplete() {
    this.ui.showPause(false);
    // A música sai e a fanfarra toca sozinha, na tonalidade da pista.
    music.cut();
    sfx.win();
    this.comemorando = true;
    this.world.burst(this.unicorn.position.clone().setY(1.6), COLORS.star);
    const number = this.level;
    const trackId = this.track.id;
    // Guardado antes do `update`: é o que diz se a pista **já** estava
    // com as doze fases feitas antes desta vitória — sem isso, repetir a
    // última fase rendia outras 10 chaves de presente a cada vez.
    const jaTinhaVencido = !!this.save.levels[trackId]?.done[LEVEL_COUNT];
    update((save) => {
      const fases = save.levels[trackId] || (save.levels[trackId] = { unlocked: 1, done: {} });
      fases.done[number] = true;
      fases.unlocked = Math.max(fases.unlocked, Math.min(number + 1, LEVEL_COUNT));
      save.stats.wins += 1;
    });
    this.contarMissao('vitoria');

    const hasNext = number < LEVEL_COUNT;
    this.state = STATE.OVER;
    this.saveBest();
    this.ui.setBest(this.best);

    // O resumo é tirado agora: a comemoração não mexe nele, mas o que vem
    // depois dela (outra corrida) zeraria tudo.
    const resumo = { coracoes: this.hearts, chaves: this.keys, tempo: this.tempoCorrida };
    this.festejar(() => (hasNext
      ? this.cartaoDaFase(number, resumo)
      : this.trackComplete(number, jaTinhaVencido, resumo)));
  }

  // A comemoração antes do cartão: o unicórnio pula e gira sozinho no meio
  // da pista parada (ver noPalcoDoResultado), com confete. Só depois de
  // FESTA.segundos o cartão aparece. Começar outra corrida ou sair no meio
  // (tudo passa por `reset`) cancela o cartão.
  festejar(depois) {
    this.festa = true;
    this.ui.confetti();
    // A chuva dura a comemoração inteira e mais um tiquinho, para ainda
    // estar caindo quando o cartão entra.
    this.ui.chuvaDeConfete(FESTA.segundos + 1);
    clearTimeout(this.festaTimer);
    this.festaTimer = setTimeout(() => {
      if (!this.festa) return;
      this.festa = false;
      depois();
    }, FESTA.segundos * 1000);
  }

  // O resumo da corrida, para o cartão do fim da fase: corações, chaves e o
  // tempo, cada um entrando um pouco depois do outro (ver .resumo-corrida
  // no CSS). O tempo é só o de corrida de verdade: sem a contagem da
  // largada e sem o tempo pausado.
  resumoDaCorrida({ coracoes, chaves, tempo }) {
    const segundos = Math.max(0, Math.round(tempo));
    const relogio = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
    const item = (emoji, valor, rotulo, i) => `<div class="resumo-item" style="animation-delay:${(0.2 + i * 0.45).toFixed(2)}s">`
      + `<span class="resumo-icone">${emoji}</span><b class="resumo-valor">${valor}</b>`
      + `<span class="resumo-rotulo">${rotulo}</span></div>`;
    return `<div class="resumo-corrida">${item('💗', coracoes, t('corações'), 0)}`
      + `${item('🔑', chaves, t('chaves'), 1)}${item('⏱️', relogio, t('tempo'), 2)}</div>`;
  }

  cartaoDaFase(number, resumo) {
    this.ui.showOverlay({
      title: t('Fase {n} completa! 🎉', { n: number }),
      text: t('A fase {proxima} abriu!', { proxima: number + 1 }),
      html: this.resumoDaCorrida(resumo),
      esperaBotoes: FESTA.botoes,
      buttons: [
        { label: t('▶️ Próxima fase'), onClick: () => this.showLevels({ caminhar: { de: number, para: number + 1 } }) },
        { label: t('🔁 Jogar de novo'), onClick: () => this.startLevel(number), secondary: true },
        { label: t('🗺️ Escolher fase'), onClick: () => this.showLevels(), secondary: true },
      ],
    });
  }

  // As doze fases de uma pista, de uma vez: o único troféu do jogo que não
  // é por pontuação, e sim por terminar tudo. Ganha tratamento à parte —
  // cartão diferente (`vitoria`, ver .card.vitoria no CSS), uma fanfarra
  // própria por cima do som de sempre, um presente de chaves e um
  // "parabéns" falado, para quem ainda não lê saber que a pista acabou sem
  // precisar decifrar o texto.
  //
  // `jaTinhaVencido` é repetir a última fase depois de já ter ganhado o
  // presente uma vez: a festa continua (a criança pediu "🔁 Jogar de
  // novo" desta mesma tela, é natural ela aparecer de novo), só sem as
  // chaves — sem isso dava para juntar 10 chaves de graça repetindo uma
  // fase só.
  trackComplete(number, jaTinhaVencido = false, resumo = null) {
    const BONUS_KEYS = 10;
    if (!jaTinhaVencido) {
      // Junto das chaves, um baú arco-íris — o mesmo dos 7 dias de missão.
      update((save) => {
        save.stats.keys = (save.stats.keys || 0) + BONUS_KEYS;
        save.baus = (save.baus || 0) + 1;
      });
      this.ui.setWallet(this.wallet, true);
    }
    music.play('vitoria');
    speak(falaVitoria(this.track));

    this.ui.showOverlay({
      title: t('🏆 Pista vencida!'),
      text: jaTinhaVencido
        ? t('{nome} terminou as {total} fases do {pista} de novo! 🎉',
          { nome: this.character.name, total: LEVEL_COUNT, pista: this.track.name })
        : t('{nome} terminou as {total} fases do {pista}! De presente, {chaves} chaves mágicas e um baú arco-íris. 🎁',
          { nome: this.character.name, total: LEVEL_COUNT, pista: this.track.name, chaves: BONUS_KEYS }),
      html: (resumo ? this.resumoDaCorrida(resumo) : '') + (jaTinhaVencido ? '' : this.chuvaDeChaves(BONUS_KEYS)),
      esperaBotoes: resumo ? FESTA.botoes : 0,
      vitoria: true,
      buttons: [
        ...(jaTinhaVencido ? [] : [{ label: t('🌈 Abrir o baú'), huge: true, onClick: () => this.abrirBau() }]),
        { label: t('🌈 Escolher outra pista'), huge: jaTinhaVencido, secondary: !jaTinhaVencido, onClick: () => this.showTrackPicker() },
        { label: t('🔁 Jogar de novo'), onClick: () => this.startLevel(number), secondary: true },
        { label: t('🗺️ Escolher fase'), onClick: () => this.showLevels(), secondary: true },
      ],
    });
  }

  // A chuva de chaves do presente: uma por chave ganha, caindo do topo do
  // cartão com um atraso e uma posição meio aleatórios, para não parecer
  // uma fileira certinha (ver .chaves-presente no CSS). É só decoração —
  // sem `data-pick`, ninguém toca nela — por isso pode ir puro emoji: o
  // `withIcons` troca pela imagem sozinho, e não há atributo para quebrar.
  chuvaDeChaves(quantas) {
    const chaves = Array.from({ length: quantas }, (_, i) => {
      const esquerda = (6 + (i / Math.max(1, quantas - 1)) * 88 + (Math.random() * 8 - 4)).toFixed(1);
      const atraso = (Math.random() * 0.9).toFixed(2);
      return `<span class="chave-caindo" style="left:${esquerda}%; animation-delay:${atraso}s">🔑</span>`;
    }).join('');
    return `<div class="chaves-presente">${chaves}</div>`;
  }

  // Para quem ainda não lê: todo botão tocado nos menus (e na tela de
  // pintar) diz o próprio nome — "Pintar", depois "Livre" ou "Por números",
  // o nome do desenho… Escuta na fase de captura, antes do botão agir:
  // se a tela que ele abre tiver fala própria (a Missão do dia, o nome do
  // unicórnio), ela vem logo depois e corta esta.
  //
  // O nome sai do `aria-label` (botões só de ícone, as páginas de pintar) ou
  // da primeira linha do texto visível — os emoji já viraram <img> e não
  // entram. As bolinhas de cor da pintura e as setas ficam de fora: "1",
  // "2" e "mais cores" não guiam ninguém. Só fala com a voz ligada.
  guiarPelaVoz() {
    const telas = ['overlay', 'pintura'].map((id) => document.getElementById(id));
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('button');
      if (!b || !telas.some((tela) => tela?.contains(b))) return;
      if (b.closest('.pintura-cor, .pintura-seta') || b.disabled) return;
      const rotulo = b.getAttribute('aria-label')
        || (b.innerText || '').split('\n').map((l) => l.trim()).find(Boolean);
      if (rotulo) speak(rotulo);
    }, true);
  }

  reset() {
    this.score = 0;
    this.hearts = 0;
    this.collected = 0;
    this.keys = 0;
    this.distance = 0;
    this.recordDistance = this.best;
    this.beatRecord = false;
    // `extraLives` é a Lulu, que é bebê e corre com uma vida a mais.
    this.lives = START_LIVES + (this.character.extraLives ?? 0);
    this.chancesUsadas = 0;      // a nova chance paga com corações (ver chance.js)
    this.chanceAberta = false;
    this.speed = this.mode.startSpeed;
    // `firstHitFree` é o Coco: a casca dura aguenta a primeira trombada.
    this.hitShield = !!this.character.firstHitFree;
    this.elapsed = 0;
    this.tempoCorrida = 0;      // só o tempo correndo de verdade (o resumo da fase)
    this.festa = false;
    clearTimeout(this.festaTimer);
    this.ui.pararConfete();
    this.player = { lane: 1, x: 0, y: 0, vy: 0, grounded: true, invulnerable: 0, jumps: 0, flip: 0 };
    // De frente para a pista, e não para onde o menu tiver parado.
    //
    // Nas telas de menu o unicórnio gira devagar, para se mostrar (ver o
    // `state === READY` no fim do tick). O `rotation.y` ficava com o ângulo
    // do giro, e quem começava uma corrida via o bicho de lado — ou de
    // costas — durante toda a contagem, até o primeiro comando endireitá-lo.
    this.unicorn.rotation.x = 0;
    this.unicorn.rotation.y = 0;
    this.unicorn.position.y = 0;
    this.comemorando = false;
    this.truque = null;
    // Segundos restantes de cada efeito (`flash` é só o brilho da vida extra).
    // `startShield` é a Chiclete, que começa dentro da bolha de chiclete.
    this.powers = { shield: this.character.startShield ?? 0, magnet: 0, boost: 0, clone: 0, double: 0, flash: 0 };
    this.disposeClone();
    // Quanto cada efeito ativo durava **no total**, ao ligar — é contra isto
    // (e não o `duration` de tabela) que a barrinha do HUD mede o que falta.
    // Sem isto, quem tem powerTime (o Sol) ou nível evoluído via chaves via
    // um poder mais comprido que o de tabela, e a barra ficava parada em
    // 100% até o tempo que sobrava cair dentro do `duration` de tabela — só
    // aí ela "destravava" e começava a andar.
    this.powerDurations = { shield: this.powers.shield };
    music.setSparkle(false);
    // Quem cada faixa está entregando para a Lua agora — ver `attractNearby`.
    this.laneMagnetTargets = new Array(LANES.length).fill(null);
    this.ui.setPowers([]);
    this.unicorn.position.set(0, 0, 0);
    this.unicorn.visible = true;
    this.setBodyVisible(true);
    resetRainbowTrail(this.trail, 0, 0);
    // `keyLuck` é a Pérola: com ela a chave nasce mais vezes. Vai por aqui
    // porque quem sorteia é o mundo, que não conhece o personagem.
    this.world.keyLuck = this.character.keyLuck ?? 1;
    // A figurinha que nasce é sempre uma que ainda falta (ver
    // sortearFigurinhaDaCorrida); com tudo colado, não nasce mais nenhuma.
    this.world.figurinhaQueFalta = () => this.sortearFigurinhaDaCorrida();
    this.world.reset(this.mode);
    this.ui.setMode(this.mode);
    this.licao = null;
    this.ui.setLesson('');
    this.ui.setLessonHint(null);
    this.ui.setLessonProgress(0, 0);
    this.ui.setScore(0);
    this.ui.setHearts(0);
    this.ui.setGoal(0, this.goal);
    this.ui.setKeys(0, this.mode.keys || 0);
    this.ui.setDistance(0);
    this.world.resetMarkers(this.recordDistance);
    this.ui.setLevel(this.level);
    this.ui.setLives(this.lives);
    this.ui.setBest(this.best);
  }

  // ---- Telas de escolha ------------------------------------------------
  //
  // Não é mais uma fila de passos obrigatórios. O hub mostra em três figuras
  // o que já está escolhido, com um botão de jogar enorme: quem quer jogar
  // joga com um toque; quem quer trocar toca na figura do que quer trocar.

  // Redesenha a tela de escolha aberta agora, para o destaque acompanhar o
  // que acabou de mudar no 3D.
  render() {
    if (this.screen === 'character') return this.showCharacterPicker();
    if (this.screen === 'track') return this.showTrackPicker();
    if (this.screen === 'mode') return this.showModePicker();
    if (this.screen === 'home') return this.showHome();
    if (this.screen === 'story') return this.showStory(this.storyPage);
    return undefined;
  }

  // O cantinho de onde tudo sai e para onde tudo volta.
  showHome() {
    // O tempo do dia acabou: o lobby não abre (ver telas/tempo.js).
    if (this.bloqueado) return this.bloquearPorTempo();
    this.fecharViewer();
    this.pararContagem();
    this.state = STATE.READY;
    this.screen = 'home';
    // A vitória e o fim de jogo calam a música (`music.cut`); toda tela de
    // escolha a traz de volta. Se o tema já está tocando, não reinicia.
    music.play(this.track.id);
    music.setSparkle(false);    // fora da corrida não há poder valendo
    this.ui.showPause(false);
    // Quem sai da lição pela pausa passa por aqui: as escolhas voltam
    // também nesse caminho, não só ao terminar.
    this.restoreAfterTutorial();
    this.gridScroll = null;      // a grade recomeça do zero vinda daqui
    // A tela dos enfeites troca o selo para corações; aqui ele volta a ser
    // de chaves, que é a moeda de todo o resto.
    this.ui.setWallet(this.wallet);
    this.ui.setCoracoes(this.coracoes);
    this.reset();

    const retratos = this.retratosDosUnicornios();
    const cenarios = getTrackPortraits(TRACK_LIST);
    const modo = MODES[this.mode.id] || MODES[DEFAULT_MODE];
    // Só o Desafio tem velocidade para mostrar; nas outras a figura basta.
    const selo = modo.difficulties
      ? `<span class="pick-badge">${this.difficulty.emoji}</span>`
      : '';

    const perfil = activeProfile();

    // A tela inicial é um lobby, e não um cartão: o unicórnio 3D escolhido
    // fica no meio do palco (a câmera enquadra ele ali, ver `update`), e o
    // resto se arruma em volta — logo em cima, bolhas nas laterais, as três
    // figurinhas e o JOGAR embaixo. Antes um cartão branco tampava justamente
    // o personagem que a criança acabou de escolher.
    const letras = [...'Unicorn']
      .map((letra, i) => `<span style="--i:${i}">${letra}</span>`).join('');
    const brilhos = [[8, 14, 0], [86, 8, 0.7], [16, 62, 1.3], [90, 54, 0.4], [30, 30, 1.8], [74, 76, 1]]
      .map(([x, y, d]) => `<i class="lobby-brilho" style="left:${x}%;top:${y}%;animation-delay:${d}s"></i>`)
      .join('');
    // Quantas figurinhas chegaram desde a última vez que ela abriu o álbum:
    // vira o número no selo da bolha 📒. A fitinha "Nova!" de dentro do
    // álbum vale só até ela voltar para cá.
    const novasNoAlbum = (this.save.figurinhasNovas || []).length;
    this.novasNoAlbum = null;
    const bolha = (pick, emoji, nome, extra = '', selo = '') => (
      `<button class="bolha ${extra}" data-pick="${pick}">`
      + `<span class="bolha-icone">${emoji}${selo ? `<span class="bolha-selo">${selo}</span>` : ''}</span>`
      + `<span class="bolha-nome">${nome}</span></button>`
    );

    this.ui.showOverlay({
      home: true,
      arrows: false,        // no hub as setas não têm o que percorrer
      html: `
        <div class="lobby">
          ${perfil ? `
          <button class="perfil-chip lobby-chip" data-pick="perfil" aria-label="${t('Trocar de quem está jogando')}">
            <span class="perfil-chip-avatar">${perfil.avatar}</span>
            <span class="perfil-chip-nome">${nomeDoPerfil(perfil)}</span>
            <span class="perfil-chip-trocar">🔀</span>
          </button>` : ''}
          <div class="lobby-logo" role="img" aria-label="UnicornRush">
            <span class="lobby-logo-uni" aria-hidden="true">${letras}</span>
            <span class="lobby-logo-rush" aria-hidden="true">Rush</span>
          </div>
          <div class="lobby-cantinho">
            <button class="cantinho" data-pick="stats" aria-label="${t('Estatísticas')}">📊</button>
            <button class="cantinho" data-pick="about" aria-label="${t('Sobre')}">ℹ️</button>
          </div>
          <div class="lobby-rail esq">
            ${bolha('story', '📖', t('A história'), `historia${this.storyEndNew ? ' nova' : ''}`, this.storyEndNew ? '✨' : '')}
            ${bolha('enfeites', '🎀', t('Loja'), 'mini enfeites')}
            ${bolha('album', '📒', t('Álbum'), `mini album${novasNoAlbum ? ' nova' : ''}`, novasNoAlbum ? String(novasNoAlbum) : '')}
          </div>
          <div class="lobby-palco">
            ${brilhos}
            <h1 class="lobby-fala">${t('Vamos correr?')}</h1>
          </div>
          <div class="lobby-rail dir">
            ${bolha('pintar', '🎨', t('Pintar'), 'pintar')}
            ${this.bolhaDaMissao(bolha)}
            ${this.bolhaDosBaus(bolha)}
            ${bolha('tutorial', '👆', t('Aprender'), 'mini aprender')}
            ${hasUpdate() ? bolha('update', '🔄', t('Atualizar'), 'mini nova') : ''}
          </div>
          <div class="picks">
            <button class="pick figurinha unicornio" data-pick="character" aria-label="${t('Trocar de unicórnio')}">
              <img class="pick-face" src="${retratos[this.character.id]}" alt="" />
              <span class="pick-name">${this.character.name}</span>
              <span class="pick-troca" aria-hidden="true">🔄</span>
            </button>
            <button class="pick figurinha pista" data-pick="track" aria-label="${t('Trocar de pista')}">
              <img class="pick-face" src="${cenarios[this.track.id]}" alt="" />
              <span class="pick-name">${this.track.name}</span>
              <span class="pick-troca" aria-hidden="true">🔄</span>
            </button>
            <button class="pick figurinha modo" data-pick="mode" aria-label="${t('Trocar de brincadeira')}">
              <span class="pick-emoji">${modo.emoji}${selo}</span>
              <span class="pick-name">${modo.name}</span>
              <span class="pick-troca" aria-hidden="true">🔄</span>
            </button>
          </div>
        </div>
      `,
      buttons: [{ label: t('▶️ JOGAR'), huge: true, arcoiris: true, onClick: () => this.playNow() }],
      grown: () => this.showGrownUps(),
    });
    // O palco do lobby escuta o toque: em cima do unicórnio, ele faz um
    // truque (ver tocarNoUnicornio).
    document.querySelector('#overlay-extra .lobby-palco')
      ?.addEventListener('pointerdown', (evento) => this.tocarNoUnicornio(evento));
    this.ui.bindExtra((qual) => {
      sfx.tap();
      if (qual === 'character') return this.showCharacterPicker();
      if (qual === 'track') return this.showTrackPicker();
      if (qual === 'story') return this.showStory(0);
      if (qual === 'tutorial') return this.startTutorial();
      if (qual === 'stats') return this.showStats();
      if (qual === 'enfeites') return this.showLoja();
      if (qual === 'album') return this.showAlbum();
      if (qual === 'pintar') return this.showPinturaModos();
      if (qual === 'missao') return this.showMissao();
      if (qual === 'baus') return this.abrirBau();
      if (qual === 'about') return this.showAbout();
      if (qual === 'update') return this.applyUpdate();
      if (qual === 'perfil') return this.showProfileSwitcher();
      return this.showModePicker();
    });

    // Se a versão nova chegou no meio de uma corrida, o convite esperou até
    // aqui: só se oferece troca com o jogo parado no menu.
    this.maybeOfferUpdate();
  }

  // O botão grande: joga já, com o que estiver escolhido. No modo Fases
  // escolher a fase é parte da brincadeira, então abre a grade.
  playNow() {
    if (this.mode.id === 'levels') return this.showLevels();
    return this.start(this.mode.id);
  }

  // Sem isto cada abertura deixaria um contexto WebGL para trás — e o
  // navegador, ao estourar o limite, descarta os antigos, inclusive o do
  // jogo que está rodando atrás do cartão.
  fecharViewer() {
    this.viewer?.dispose();
    this.viewer = null;
  }

  // O provador: na ficha de um unicórnio que não é o escolhido, quem fica no
  // palco é **ele** — girando, com os enfeites que tiver, para a criança ver
  // de corpo inteiro antes de escolher ou de juntar as chaves. O escolhido
  // sai de cena enquanto isso, e volta quando a ficha fecha (o provador some
  // sozinho em qualquer outra tela).
  //
  // Também saem do palco: todo mundo no 3D (a figura já gira na bandeja, e
  // seriam dois) e no mistério — o Eco ainda não pode ser visto.
  atualizarProvador(preview) {
    const ficha = preview && this.screen === 'sheet' ? this.fichaAberta : null;
    const quem = ficha && ficha.kind === 'character' && !ficha.oculto && ficha.id !== this.character.id
      ? ficha.id : null;

    if (this.provador && this.provador.userData.id !== quem) {
      this.scene.remove(this.provador);
      disposeObject(this.provador);
      this.provador = null;
    }
    if (quem && !this.provador) {
      this.provador = createUnicorn(CHARACTERS[quem]);
      this.provador.rotation.order = 'YXZ';
      vestirEnfeites(this.provador, this.vestindoDe(quem));
      this.provador.userData.id = quem;
      this.scene.add(this.provador);
    }
    if (this.provador) {
      // Gira junto com o escolhido, para a troca não dar um pulo de ângulo.
      this.provador.rotation.y = this.unicorn.rotation.y;
      animateUnicorn(this.provador, this.elapsed, this.mode.startSpeed * 0.35 * 0.14, true);
    }

    const sai = preview && (this.screen === 'viewer' || this.screen === 'bau'
      || (this.screen === 'sheet' && (!!this.provador || !!ficha?.oculto)));
    this.unicorn.visible = !sai;
  }

  // O resultado no palco: a pista parou, e o unicórnio vem para o meio dela,
  // girando devagar para se mostrar. Quem venceu (fase, pista, a meta do
  // Livre, o fim da aula) comemora aos pulinhos e gira mais rápido.
  noPalcoDoResultado(dt) {
    const p = this.player;
    p.x += (0 - p.x) * Math.min(1, 3 * dt);
    // A batida pode ter deixado o corpo no meio da piscada.
    if (this.bodyVisible === false) this.setBodyVisible(true);
    const pulinho = this.comemorando ? Math.abs(Math.sin(this.elapsed * 4.2)) * 0.9 : 0;
    this.unicorn.position.set(p.x, pulinho, 0);
    this.unicorn.rotation.x = 0;
    this.unicorn.rotation.z = 0;
    this.unicorn.rotation.y += dt * (this.comemorando ? 1.6 : 0.7);
  }

  // Tocar no unicórnio do lobby: ele faz um truque. O toque vale só em cima
  // dele (um raio da câmera até o modelo), e não no palco inteiro — senão
  // um toque perto das bolhas também o faria pular.
  tocarNoUnicornio(evento) {
    if (this.screen !== 'home' || this.state !== STATE.READY) return;
    const tela = this.renderer.domElement.getBoundingClientRect();
    const ponto = new THREE.Vector2(
      ((evento.clientX - tela.left) / tela.width) * 2 - 1,
      -((evento.clientY - tela.top) / tela.height) * 2 + 1
    );
    this.raio ??= new THREE.Raycaster();
    this.raio.setFromCamera(ponto, this.camera);
    if (!this.raio.intersectObject(this.unicorn, true).length) return;
    this.fazerTruque();
  }

  fazerTruque() {
    if (this.truque) return;      // um de cada vez: o toque no meio não corta o truque
    this.proximoTruque = this.proximoTruque ?? 0;
    const truque = TRUQUES[this.proximoTruque % TRUQUES.length];
    this.proximoTruque += 1;
    this.truque = { ...truque, t: 0 };
    truque.som();
    haptics.power();
  }

  // O truque em andamento, quadro a quadro. Os três sobem e descem num arco
  // (seno de 0 a π); o que muda é o que o corpo faz no alto.
  animarTruque(dt) {
    const truque = this.truque;
    if (!truque) return;
    truque.t += dt;
    const k = Math.min(1, truque.t / truque.tempo);
    const arco = Math.sin(Math.PI * k);
    const u = this.unicorn;
    if (truque.tipo === 'pulo') {
      // A cambalhota do pulo duplo, para a frente — girando em volta do meio
      // do corpo. O modelo gira em volta das patas, e aí no meio da volta ele
      // parecia cair de cara no chão: o deslocamento abaixo devolve o meio do
      // corpo para onde ele estaria sem giro, já virado para onde ele olha.
      const giro = -k * Math.PI * 2;
      u.rotation.x = giro;
      const meio = MEIO_DO_CORPO * (CHARACTERS[this.character.id].scale || 1);
      const desvio = new THREE.Vector3(0, meio, 0)
        .sub(new THREE.Vector3(0, meio, 0).applyAxisAngle(EIXO_X, giro))
        .applyAxisAngle(EIXO_Y, u.rotation.y);
      u.position.set(desvio.x, 2.0 * arco + desvio.y, desvio.z);
    } else if (truque.tipo === 'empina') {
      // Sobe um pouco ao mesmo tempo, senão as patas de trás afundariam no
      // chão quando o corpo inclina.
      u.position.y = 0.45 * arco;
      u.rotation.x = 0.55 * arco;
    } else {
      u.position.y = 0.6 * arco;
      u.rotation.y += (Math.PI * 4 * dt) / truque.tempo;
    }
    if (k < 1) return;
    u.position.set(0, 0, 0);
    u.rotation.x = 0;
    this.truque = null;
    this.world.burst(u.position.clone().setY(1.6), COLORS.star);
  }

  // A câmera das telas em bandeja: põe o unicórnio no meio do pedaço de
  // palco que a bandeja deixa livre — em pé, a faixa entre os botões do topo
  // e a fita do título; deitado, a parte à esquerda da bandeja —, e longe o
  // bastante para ele caber ali. A conta parte de onde a bandeja está de
  // verdade (ver ui.palco): ela tem uma altura em cada tela, e números fixos
  // deixavam o unicórnio escondido atrás da grade de 22 retratos.
  enquadrarBandeja() {
    const palco = this.ui.palco();
    if (!palco) return null;
    const { height: h, topo, fita, preenche, perto, longe } = BANDEJA_CAMERA;
    const { top, left, largura, altura } = palco;
    const meiaV = Math.tan(THREE.MathUtils.degToRad(this.baseFov / 2));
    const meiaH = meiaV * this.camera.aspect;
    // Quem está no palco: o do provador, na ficha de outro unicórnio.
    const escala = (this.provador ? CHARACTERS[this.provador.userData.id].scale : this.character.scale) || 1;

    const emPe = this.portrait;
    const faixaV = emPe ? Math.max(40, top - fita - topo) : altura;
    const faixaH = emPe ? largura : left;
    const cy = emPe ? topo + faixaV / 2 : altura / 2;
    const cx = emPe ? largura / 2 : left / 2;

    // Meia altura do unicórnio (com o chifre) e meia largura — de lado, com
    // a cauda e as asas, ele passa de 4 de comprimento.
    const pelaAltura = (1.15 * escala) / ((preenche * faixaV / altura) * meiaV);
    const pelaLargura = (2.1 * escala) / ((preenche * faixaH / largura) * meiaH);
    const distancia = THREE.MathUtils.clamp(Math.max(pelaAltura, pelaLargura), perto, longe);

    // Do ponto da tela (cx, cy) para o ângulo da câmera: quanto ela olha
    // para baixo e quanto anda para o lado.
    const ny = 1 - (2 * cy) / altura;
    const nx = (2 * cx) / largura - 1;
    const abaixo = Math.atan((h - 1) / distancia) + Math.atan(ny * meiaV);
    return {
      height: h,
      distance: distancia,
      look: h - (distancia + 3) * Math.tan(abaixo),
      lado: -nx * distancia * meiaH,
    };
  }

  // Quantos unicórnios ainda faltam libertar (para a ficha do Eco).
  get missingFriends() {
    return unicorniosAbertos(CHARACTER_LIST).filter((c) => !c.earned && !c.extra && !this.isOwned('character', c.id)).length;
  }

  // As duas últimas páginas do livro — a resposta de "quem trancou?" — só
  // existem quando **todos os unicórnios estiverem livres**. É a própria
  // história que pede isso: o Eco só sente alegria quando não sobrou nenhum
  // amigo trancado.
  //
  // As pistas não entram na conta de propósito: elas são lugares, não
  // amigos. Quem já libertou os 21 merece o fim do livro mesmo que ainda
  // vá comprar a Caverna depois.
  get storyEndUnlocked() {
    // Sem o capítulo 2 aberto o Eco e o fim não existem (ver capitulos.js).
    if (capituloAberto() < 2) return false;
    // `!c.earned` evita a volta em círculo: o Eco é conquistado *por* esta
    // condição, então ele não pode fazer parte dela.
    // Os extras (`extra`) ficam de fora: são bônus, a história não os pede.
    return CHARACTER_LIST.filter((c) => !c.earned && !c.extra)
      .every((c) => this.isOwned('character', c.id));
  }

  // Ganhou o fim do livro e ainda não leu: o botão da tela inicial chama.
  // O capítulo 1 acabou: sem o capítulo 2 aberto, todos os amigos que
  // existem estão livres — o livro ganha a página da interrogação.
  get storyCap1Unlocked() {
    if (capituloAberto() >= 2) return false;
    return unicorniosAbertos(CHARACTER_LIST).filter((c) => !c.earned && !c.extra)
      .every((c) => this.isOwned('character', c.id));
  }

  get storyEndNew() {
    return (this.storyEndUnlocked && !this.save.storyEndSeen)
      || (this.storyCap1Unlocked && !this.save.storyCap1Seen);
  }

  get storyBook() {
    return storyPages(this.storyEndUnlocked, this.storyCap1Unlocked);
  }

  // Pausa: congela a pista e abre as opções. Volta com o mesmo botão, com
  // Esc/P ou tocando em "Continuar".
  togglePause() {
    if (this.state === STATE.PAUSED) { this.resume(); return; }
    // Pausar no meio da contagem deixaria os tempos dela rodando por trás
    // do cartão, e a corrida largaria sozinha.
    if (this.state !== STATE.PLAYING || this.contando) return;
    this.pause();
  }

  pause() {
    this.state = STATE.PAUSED;
    music.setPaused(true);      // abafada, como se viesse do outro cômodo
    this.ui.showPause(false);
    const naFase = this.mode.id === 'levels';
    this.ui.showOverlay({
      title: t('Pausa ⏸️'),
      text: naFase
        ? t('Fase {n} · 🔑 {tem}/{precisa}', { n: this.level, tem: this.keys, precisa: this.mode.keys })
        : `${this.track.emoji} ${this.track.name} · ${this.character.emoji} ${this.character.name}`,
      buttons: [
        { label: t('▶️ Continuar'), onClick: () => this.resume() },
        {
          label: t('🔁 Começar de novo'),
          onClick: () => (naFase ? this.startLevel(this.level) : this.start(this.mode.id)),
          secondary: true,
        },
        { label: t('🏠 Sair para o menu'), onClick: () => this.showHome(), secondary: true },
      ],
    });
  }

  resume() {
    if (this.state !== STATE.PAUSED) return;
    this.state = STATE.PLAYING;
    music.setPaused(false);
    this.ui.hideOverlay();
    this.ui.showRush(this.isFastHere(), this.rush);
    this.clock.getDelta();       // descarta o tempo parado

    // Volta com contagem, como a largada. Quem pausou para atender alguém
    // larga de novo com a pista já andando e um obstáculo em cima — a
    // contagem devolve o mesmo instante de se preparar que a corrida teve
    // no começo.
    //
    // Mas aqui, ao contrário da largada, nada se mexe durante a contagem:
    // nem a pista nem o unicórnio (ver `congelado` no tick). Na largada o
    // mundo escorre devagar para a criança ver o caminho; na volta ela já
    // está no meio da corrida, e a pista andando sem colisão deixava um
    // obstáculo chegar perto enquanto ela ainda não podia desviar.
    this.largar(() => this.ui.showPause(true), { retomando: true });
  }

  start(modeId = this.mode.id, difficultyId = this.difficulty.id) {
    // As fotos que alguma tela ainda estava tirando (álbum, enfeites) param:
    // o quadro agora é da corrida.
    pararFotos();
    sfx.resume();
    music.play(this.track.id);
    this.difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES[DEFAULT_DIFFICULTY];
    this.mode = modeId === 'tutorial' ? TUTORIAL_MODE
      : modeId === 'adventure' ? this.adventureMode(this.difficulty)
        : MODES[modeId] || MODES[DEFAULT_MODE];
    // A lição não entra nas contas: não é uma corrida, e ver "1 corrida" só
    // por ter aberto o tutorial confunde quem olha as estatísticas.
    if (this.mode.id !== 'tutorial') {
      update((save) => {
        save.choices.mode = this.mode.id;
        save.choices.difficulty = this.difficulty.id;
        save.stats.runs += 1;
        save.stats.plays[this.track.id] = (save.stats.plays[this.track.id] || 0) + 1;
        save.stats.chars[this.character.id] = (save.stats.chars[this.character.id] || 0) + 1;
      });
      this.contarMissao('corrida');
    }
    this.reset();
    this.world.placeStart();     // o portal de partida, em toda corrida
    this.state = STATE.PLAYING;
    this.ui.hideOverlay();
    // O ⚡ só aparece se este unicórnio for rápido nesta pista.
    this.rush = false;
    this.rushLook = 0;
    this.ui.showRush(this.isFastHere(), false);

    this.largar(() => {
      this.ui.showPause(true);
      // No Livre não tem obstáculo nem vida: o que a criança precisa saber é
      // quantos itens juntar para vencer.
      if (this.mode.id === 'baby') {
        this.ui.toast(t('🎯 Seu objetivo: colecionar {n} itens!', { n: this.goal }), 3800);
      }
      // A lição começa aqui: a aula do ⚡ só entra se o botão existir nesta
      // combinação de unicórnio e pista.
      if (this.mode.scripted) {
        this.lessons = lessonsFor({ rapido: this.isFastHere() });
        this.startLesson(0);
      }
    });
  }

  // Corta a contagem no meio (voltar ao menu, recomeçar).
  pararContagem() {
    clearTimeout(this.timerContagem);
    this.contando = false;
    this.retomando = false;
    this.ui.setCountdown(null);
  }

  // 3, 2, 1, Vai! — antes de toda corrida.
  //
  // A pista já corre devagar por baixo (é o mesmo mundo parado das telas de
  // menu), então a criança vê para onde vai antes de precisar reagir. O que
  // a contagem impede é o movimento: sem ela, quem largava com o dedo já na
  // seta trocava de faixa antes de ver o primeiro obstáculo.
  //
  // O botão de pausa e a lição só entram depois — pausar no meio da contagem
  // deixaria os tempos rodando por trás do cartão.
  //
  // `retomando` é a contagem da volta da pausa: nela o mundo fica parado.
  largar(aoTerminar, { retomando = false } = {}) {
    const passos = ['3', '2', '1', t('Vai!')];
    let i = 0;
    this.contando = true;
    this.retomando = retomando;
    clearTimeout(this.timerContagem);

    const passo = () => {
      // Saiu da corrida no meio da contagem (voltou para o menu): abandona.
      if (this.state !== STATE.PLAYING) {
        this.contando = false;
        this.retomando = false;
        this.ui.setCountdown(null);
        return;
      }
      const ultimo = i === passos.length - 1;
      this.ui.setCountdown(passos[i]);
      if (ultimo) sfx.vai(); else sfx.contagem();
      i += 1;

      this.timerContagem = setTimeout(() => {
        if (i < passos.length) return passo();
        this.ui.setCountdown(null);
        this.contando = false;
        this.retomando = false;
        if (this.state === STATE.PLAYING) aoTerminar?.();
        return undefined;
      }, ultimo ? 420 : 520);
    };

    passo();
  }


  endRun({ title, text, html = '', botoesExtras = [] }) {
    this.state = STATE.OVER;
    this.ui.showPause(false);
    this.saveBest();
    this.ui.setBest(this.best);
    this.ui.showOverlay({
      title,
      text,
      html,
      buttons: [
        ...(botoesExtras),
        { label: t('🔁 Jogar de novo'), huge: !botoesExtras.length, onClick: () => this.start() },
        { label: t('🏠 Início'), onClick: () => this.showHome(), secondary: true },
      ],
    });
  }

  // Nova chance: com corações na carteira, o fim da corrida ganha um botão
  // que continua de onde parou (ver chance.js). Devolve o botão, ou `[]`.
  botaoDaChance() {
    if (!podeComprarChance(this.save, this.chancesUsadas)) return [];
    return [{
      label: t('💗 Mais uma chance ({n})', { n: CHANCE.preco }),
      huge: true,
      onClick: () => this.usarChance(),
    }];
  }

  // Paga e volta: vida cheia, escudo ligado e a contagem 3, 2, 1 — com a
  // pista parada, como na volta da pausa. O unicórnio sai exatamente de onde
  // caiu; o que bateu nele já foi pelos ares (ver `knockAway`).
  usarChance() {
    if (this.state !== STATE.OVER || !this.chanceAberta) return;
    let pagou = false;
    update((save) => { pagou = comprarChance(save, this.chancesUsadas); });
    if (!pagou) return;
    this.chancesUsadas += 1;
    this.chanceAberta = false;

    this.lives = CHANCE.vidas;
    this.ui.setLives(this.lives);
    const escudo = POWERUPS.shield.duration;
    this.powers.shield = escudo;
    this.powerDurations.shield = escudo;
    this.player.invulnerable = 0;
    this.setBodyVisible(true);
    this.ui.setPowers([{ id: 'shield', emoji: POWERUPS.shield.emoji, ratio: 1 }]);
    music.setSparkle(true);

    this.state = STATE.PLAYING;
    this.ui.hideOverlay();
    this.ui.showRush(this.isFastHere(), this.rush);
    music.play(this.track.id);
    this.clock.getDelta();
    sfx.star();
    this.largar(() => this.ui.showPause(true), { retomando: true });
  }

  gameOver() {
    music.cut();
    sfx.gameOver();
    // Com a bandeja da nova chance aberta, a pista fica parada (ver `parada`
    // no tick) e o resto da corrida espera pela resposta.
    this.chanceAberta = this.botaoDaChance().length > 0;

    if (this.mode.id === 'levels') {
      this.state = STATE.OVER;
      this.ui.showPause(false);
      this.saveBest();
      this.ui.showOverlay({
        title: t('Quase!'),
        text: t(this.mode.keys - this.keys === 1
          ? 'Faltou 1 chave na fase {fase}.'
          : 'Faltaram {n} chaves na fase {fase}.',
        { n: this.mode.keys - this.keys, fase: this.level }),
        buttons: [
          ...this.botaoDaChance(),
          { label: t('🔁 Tentar de novo'), onClick: () => this.startLevel(this.level) },
          { label: t('🗺️ Escolher fase'), onClick: () => this.showLevels(), secondary: true },
        ],
      });
      return;
    }

    this.endRun({
      title: t('Fim da corrida!'),
      text: t('{nome} correu {passos} passos, juntou {coracoes} coração(ões) e fez {pontos} pontos.', {
        nome: this.character.name,
        passos: Math.floor(this.distance),
        coracoes: this.hearts,
        pontos: Math.floor(this.score),
      }),
      botoesExtras: this.botaoDaChance(),
    });
  }

  victory() {
    sfx.star();
    this.comemorando = true;
    this.world.burst(this.unicorn.position.clone().setY(1.6), COLORS.star);

    const done = this.goal;
    // As estatísticas da corrida, como no fim das Fases: corações, chaves e tempo.
    const resumo = { coracoes: this.hearts, chaves: this.keys, tempo: this.tempoCorrida };
    update((save) => {
      save.stats.wins += 1;
      save.babyLevel += 1;      // da próxima vez a meta é maior
    });
    this.contarMissao('vitoria');
    const next = this.goal;

    this.endRun({
      title: t('Você conseguiu! 🎉'),
      text: t('{nome} juntou os {itens} itens da pista mágica!', { nome: this.character.name, itens: done })
        + `<br><span class="muted">${t('Nível {nivel}: a próxima meta é {meta} itens.', { nivel: this.save.babyLevel, meta: next })}</span>`,
      html: this.resumoDaCorrida(resumo),
    });
  }

  moveLane(dir) {
    // Nas telas de escolha as setas passeiam pelas opções da grade aberta.
    if (this.state === STATE.READY) {
      if (this.screen === 'track') this.cycleTrack(dir);
      else if (this.screen === 'character') this.cycleCharacter(dir);
      else if (this.screen === 'mode') this.cycleMode(dir);
      else if (this.screen === 'story') this.turnPage(dir);
      return;
    }
    if (this.state !== STATE.PLAYING || this.contando) return;
    const antes = this.player.lane;
    this.player.lane = THREE.MathUtils.clamp(this.player.lane + dir, 0, this.faixas().length - 1);
    // Só conta como movimento se ele realmente saiu do lugar: bater na
    // parede da pista não é ter aprendido a mudar de faixa.
    if (this.player.lane !== antes) this.lessonAction(dir < 0 ? 'esquerda' : 'direita');
  }

  // Pulo duplo: o primeiro sai do chão, o segundo é no ar mesmo — a asa
  // bate de novo. Passou de MAX_JUMPS, só depois de encostar no chão.
  jump() {
    if (this.state !== STATE.PLAYING || this.contando) return;
    if (this.powers.boost > 0) return;      // já está voando
    const p = this.player;
    // `extraJump` é o Cometa, que não sabe parar: pula uma terceira vez.
    if (p.jumps >= MAX_JUMPS + (this.character.extraJump ?? 0)) return;

    const primeiro = p.jumps === 0;
    // `jumpBoost` é o Limão, que é miúdo e elétrico: pula mais alto que os
    // outros, nos dois saltos. A Pena Mágica soma o dela por cima, para
    // quem já pula mais alto continuar pulando mais alto que os outros.
    const impulso = (this.character.jumpBoost ?? 1) * (this.powers.feather > 0 ? POWERUPS.feather.jumpBoost : 1);
    p.vy = (primeiro ? JUMP_VELOCITY : DOUBLE_JUMP_VELOCITY) * impulso;
    p.grounded = false;
    p.jumps += 1;
    // O segundo salto é um comando diferente do primeiro, e a lição precisa
    // saber qual dos dois aconteceu.
    this.lessonAction(p.jumps >= 2 ? 'pulo-duplo' : 'pular');
    this.contarMissao('pulo');

    if (primeiro) {
      sfx.jump();
      return;
    }
    // O segundo pulo se anuncia: cambalhota, brilho e um som mais agudo.
    p.flip = FLIP_TIME;
    sfx.doubleJump();
    this.world.burst(this.unicorn.position.clone().setY(this.unicorn.position.y + 0.3), COLORS.star);
  }

  // O quanto a corrida já acelerou (0 a 1) — usado para apertar o ritmo.
  get progress() {
    const range = this.mode.maxSpeed - this.mode.startSpeed;
    return range > 0 ? THREE.MathUtils.clamp((this.speed - this.mode.startSpeed) / range, 0, 1) : 0;
  }

  // Modo Desafio montado com a dificuldade escolhida.
  adventureMode(difficulty) {
    const base = MODES.adventure;
    return {
      ...base,
      obstacleChance: difficulty.obstacleChance,
      barrierChance: difficulty.barrierChance,
      overheadChance: difficulty.overheadChance,
      startSpeed: difficulty.startSpeed,
      maxSpeed: difficulty.maxSpeed,
      speedRamp: difficulty.speedRamp,
      difficultyId: difficulty.id,
      // O Devagarinho deixa a Bomba Arco-Íris tão comum quanto os outros.
      powerWeights: difficulty.powerWeights,
    };
  }

  // As faixas de agora: as três de sempre, ou as cinco da Ponte de
  // Arco-Íris enquanto o unicórnio corre nela (ver TRECHO, em world.js).
  faixas() {
    return this.world?.ponteLarga ? LANES_PONTE : LANES;
  }

  updatePlayer(dt) {
    const p = this.player;
    const faixas = this.faixas();
    const targetX = faixas[Math.min(p.lane, faixas.length - 1)];
    // `laneGrip` < 1 deixa a troca de faixa preguiçosa e > 1 a deixa ligeira.
    // A pista e o personagem se multiplicam: o chão escorregadio da Geada
    // atrapalha todo mundo, e por cima disso a Cereja é rápida e o Vovô é
    // lento. Sem os campos, tudo vale 1.
    // `steady` é o Floco: chão escorregadio não o atrapalha, então o
    // `laneGrip` da pista não conta para ele.
    const gripPista = this.character.steady ? 1 : (this.track.laneGrip ?? 1);
    const grip = gripPista * (this.character.laneGrip ?? 1);
    p.x += (targetX - p.x) * Math.min(1, LANE_CHANGE_SPEED * grip * dt);

    // `sideWind` é a Tempestade: o vento empurra devagar para um lado e troca
    // de direção de vez em quando, então não dá para simplesmente compensar.
    // Ele mexe na posição, não na faixa escolhida — a criança continua no
    // controle, só tem de segurar o rumo.
    // `windproof` é o Relâmpago: nasceu no raio, o vento não o desvia.
    if (this.track.sideWind && !this.character.windproof) {
      const lado = Math.sin(this.elapsed * 0.22) > 0 ? 1 : -1;
      const empurrao = this.track.sideWind * lado * dt;
      p.x = THREE.MathUtils.clamp(p.x + empurrao, faixas[0] - 0.9, faixas[faixas.length - 1] + 0.9);
    }

    if (this.powers.boost > 0) {
      // Turbo: o unicórnio decola e passa voando por cima de tudo.
      p.grounded = false;
      p.vy = 0;
      p.y += (FLY_HEIGHT - p.y) * Math.min(1, 6 * dt);
    } else if (!p.grounded) {
      // `gravity` da pista é o pulo flutuante do Espaço; `airGlide` do
      // personagem é a Violeta, que é meio feita de fumaça e demora a descer.
      // O da Pena Mágica soma o dela por cima: o pulo não fica só mais alto
      // (isso já é o `jumpBoost` do power-up, no impulso inicial), fica
      // também mais longo — demora mais para voltar ao chão.
      const arGlide = (this.character.airGlide ?? 1) * (this.powers.feather > 0 ? POWERUPS.feather.airGlide : 1);
      // `hover` é o Elfo: no ápice do segundo pulo ele para de subir e paira
      // por um tempo — maior quanto mais rápida a corrida (ver `hoverTime`).
      // Só uma vez por pulo; encostar no chão rearma.
      if (this.character.hover && p.jumps >= 2 && !p.hoverUsado && p.vy <= 0) {
        p.hoverUsado = true;
        p.hover = hoverTime(this.character, this.progress);
      }
      if (p.hover > 0) {
        p.hover -= dt;
        p.vy = 0;
        p.y += Math.sin(this.elapsed * 9) * 0.35 * dt;     // boiando de leve
      } else {
        p.vy -= GRAVITY * (this.track.gravity ?? 1) * arGlide * dt;
        p.y += p.vy * dt;
      }
      if (p.y <= 0) { p.y = 0; p.vy = 0; p.grounded = true; p.jumps = 0; p.hover = 0; p.hoverUsado = false; }
    }

    if (this.powers.shield > 0) p.invulnerable = 0;
    if (p.invulnerable > 0) {
      p.invulnerable -= dt;
      this.setBodyVisible(Math.floor(p.invulnerable * 12) % 2 === 0);
      if (p.invulnerable <= 0) this.setBodyVisible(true);
    }

    // A cambalhota do pulo duplo: uma volta inteira no tempo de FLIP_TIME.
    if (p.flip > 0) {
      p.flip = Math.max(0, p.flip - dt);
      this.unicorn.rotation.x = -(1 - p.flip / FLIP_TIME) * Math.PI * 2;
    } else if (this.unicorn.rotation.x !== 0) {
      this.unicorn.rotation.x = 0;
    }

    this.unicorn.position.set(p.x, p.y, 0);
    this.unicorn.rotation.z = (targetX - p.x) * -0.12;
    this.unicorn.rotation.y = (targetX - p.x) * -0.08;
  }

  // Piscar depois da batida esconde só o corpinho — as estrelinhas de
  // tontura e o brilho continuam à mostra.
  setBodyVisible(visible) {
    this.bodyVisible = visible;
    const { torso, legs } = this.unicorn.userData;
    torso.visible = visible;
    for (const leg of legs) leg.visible = visible;
  }

  checkCollisions() {
    const p = this.player;
    for (let i = this.world.entities.length - 1; i >= 0; i--) {
      const e = this.world.entities[i];
      if (Math.abs(e.position.z) > 1.0) continue;
      // A barreira ocupa as três pistas; o resto pega só a faixa em volta.
      //
      // `reach` é o Eco: o eco dele corre na faixa vizinha e pega o que tem
      // lá. Vale só para o que se **pega** — obstáculo continua com o
      // alcance normal, senão ele apanharia da pista do lado.
      const alcance = e.userData.halfWidth
        ?? (e.userData.kind === 'obstacle' ? 1.1 : 1.1 * (this.character.reach ?? 1));
      // O clone (power-up) pega o que se coleta na faixa dele, mas é
      // intangível: obstáculo só olha para o unicórnio de verdade.
      const naFaixa = (x) => Math.abs(e.position.x - x) <= alcance;
      const ehObstaculo = e.userData.kind === 'obstacle';
      if (!naFaixa(p.x) && (ehObstaculo || !this.clone || !naFaixa(this.clone.x))) continue;

      if (ehObstaculo) {
        if (e.userData.knocked) continue;      // esse já foi lá para cima
        // A onda da Bomba Arco-Íris já o pegou: ele está encolhendo e subindo,
        // não machuca mais ninguém.
        if (e.userData.dissolving !== undefined) continue;
        if (p.invulnerable > 0 || this.powers.shield > 0 || this.powers.boost > 0) continue;
        // A cortina no alto é o contrário: no chão passa por baixo, e
        // qualquer pulo já encosta o chifre nela — menos o super pulo da
        // Pena Mágica, que leva os cascos acima da trave e passa por cima.
        if (e.userData.alto) {
          if (p.y < ALTO_BATE) continue;
          if (this.powers.feather > 0 && p.y > ALTO_POR_CIMA) continue;
        } else if (p.y > 1.1) continue;
        this.hit(e);
      } else if (e.userData.kind === 'powerup') {
        this.takePower(e, i);
      } else if (e.userData.kind === 'key') {
        this.collectKey(e, i);
      } else if (e.userData.kind === 'bau') {
        this.collectBau(e, i);
      } else if (e.userData.kind === 'sticker') {
        // Pega-se como os outros itens: no chão ou pulando.
        this.collectSticker(e, i);
      } else {
        // Corações e estrelas são generosos: pegam mesmo no meio do pulo.
        this.collect(e, i);
      }
    }
  }

  collect(entity, index) {
    const isStar = entity.userData.kind === 'star';
    // `starValue` é a Estrela: as estrelinhas da pista são parentes dela.
    // `heartValue` é a Pipoca, o par que faltava: ela dobra os corações.
    const valorEstrela = 5 * (this.character.starValue ?? 1);
    // O Dobro (power-up) vale por cima de tudo, até da Pipoca e da Estrela.
    const dobro = this.powers.double > 0 ? POWERUPS.double.multiplier : 1;
    const vale = (isStar ? valorEstrela : (this.character.heartValue ?? 1)) * dobro;
    this.hearts += vale;
    this.collected += 1;
    this.score += HEART_POINTS * vale;
    this.world.burst(entity.position, isStar ? COLORS.star : COLORS.heart);
    isStar ? sfx.star() : sfx.collect();
    this.world.group.remove(entity);
    this.world.entities.splice(index, 1);
    this.ui.setHearts(this.hearts);
    this.ui.setScore(this.score);
    this.ui.setGoal(this.collected, this.goal);
    this.ui.pop();

    const ganho = vale;
    let ganhou = 0;
    update((save) => {
      save.stats.items += 1;
      save.stats.hearts += ganho;
      // O mesmo coração também vai para a carteira dos enfeites: não é
      // tirado da conta da chave, é somado nas duas.
      save.enfeites.coracoes = (save.enfeites.coracoes || 0) + ganho;
      // Cada 50 corações viram uma chave. O `while` cobre a estrela, que
      // vale 5 e pode passar do corte de uma vez.
      save.stats.heartsToKey = (save.stats.heartsToKey || 0) + ganho;
      while (save.stats.heartsToKey >= HEARTS_PER_KEY) {
        save.stats.heartsToKey -= HEARTS_PER_KEY;
        save.stats.keys = (save.stats.keys || 0) + 1;
        ganhou += 1;
      }
    });
    if (ganhou) this.rewardKey(ganhou);
    this.contarMissao(isStar ? 'estrela' : 'coracao');

    if (this.goal && this.collected >= this.goal) this.victory();
  }

  // Chave mágica: o objetivo do modo Fases.
  // Os 50 corações se juntando e virando chave. A animação é o que explica
  // a regra sem texto, então ela roda mesmo que a criança não esteja olhando
  // o HUD.
  rewardKey(quantas = 1) {
    this.ui.setWallet(this.wallet, false);
    sfx.key();
    this.ui.toast(quantas > 1 ? t('🔑 +{n} chaves!', { n: quantas }) : t('🔑 Mais uma chave!'));
    this.showHeartsToKey();
  }

  // Só a animação, sem creditar nada. A lição usa isto para mostrar a regra
  // dos 50 pontos sem ter de fazer a criança juntar 50 corações antes.
  showHeartsToKey() {
    if (this.keyFx) {
      this.scene.remove(this.keyFx);
      disposeHeartsToKey(this.keyFx);
    }
    this.keyFx = createHeartsToKey();
    // Acima e um pouco à frente do unicórnio: aparece sem cobrir a pista.
    this.keyFx.position.set(this.player.x, 2.7, -1.6);
    this.scene.add(this.keyFx);
  }

  collectKey(entity, index) {
    this.keys += 1;
    this.score += HEART_POINTS * 3;
    this.world.burst(entity.position, 0xffd166);
    sfx.key();
    this.world.group.remove(entity);
    this.world.entities.splice(index, 1);
    this.ui.setKeys(this.keys, this.mode.keys);
    this.ui.setScore(this.score);
    this.ui.pop();
    // As chaves são guardadas para sempre: no futuro elas destravam conteúdo.
    update((save) => { save.stats.keys = (save.stats.keys || 0) + 1; });
    this.ui.setWallet(this.save.stats.keys);
    this.contarMissao('chave');

    // Só nas Fases a chave é meta; no Desafio ela é só a moeda.
    if (this.mode.id === 'levels' && this.keys >= this.mode.keys) this.levelComplete();
  }

  // O álbum: uma página por pista, quatro figurinhas em cada. Abre na
  // página da pista escolhida, que é onde a próxima figurinha vai nascer.
  //
  // A que falta aparece como sombra, com um ?: dá para ver o contorno do
  // que procurar, mas não o que é.

  // Pegou um power-up: guarda o tempo dele e avisa na tela.
  takePower(entity, index) {
    const power = POWERUPS[entity.userData.power];
    this.world.burst(entity.position, power.color);
    this.world.group.remove(entity);
    this.world.entities.splice(index, 1);
    // A bomba tem estouro próprio; os outros power-ups compartilham o arpejo.
    if (power.id === 'bomb') { sfx.bomb(); haptics.bomb(); } else { sfx.power(); haptics.power(); }
    this.ui.toast(`${power.emoji} ${power.message}`);
    update((save) => {
      save.stats.powers[power.id] = (save.stats.powers[power.id] || 0) + 1;
    });
    this.contarMissao('poder');

    if (power.id === 'life') {
      this.powers.flash = FLASH_TIME;
      if (this.lives < START_LIVES + (this.character.extraLives ?? 0)) {
        this.lives += 1;
        this.ui.setLives(this.lives);
      } else {
        this.score += 100;      // já estava com tudo cheio: vira ponto
      }
      return;
    }

    // O nível de evolução (comprado com chaves em Game.showPowerShop) soma
    // por cima do resto — ver POWER_LEVEL_PERCENT em models/powerups.js. A
    // Vida extra, tratada acima, não evolui (ver Game.showPowerShop).
    const nivel = this.save.powerLevels?.[power.id] ?? 0;
    const bonusNivel = powerLevelMultiplier(nivel);

    // Bomba Arco-Íris: a onda sai varrendo a pista e o mundo pisca colorido.
    // Efeito na hora, sem tempo correndo no HUD — o que dura é a onda. O
    // nível não estende a onda em si (ela já limpa tudo o que está visível):
    // soma linhas livres de obstáculo pista adentro, no que ainda vai nascer.
    if (power.id === 'bomb') {
      this.world.rainbowBlast(Math.round(power.graceRowsPerLevel * nivel));
      this.ui.rainbowFlash();
      this.ui.shake();
      // A onda nasce atrás do unicórnio e leva uns instantes para varrer o
      // que está bem na frente dele. Sem esta carência, um obstáculo colado
      // ainda batia no intervalo entre pegar a bomba e a onda chegar nele.
      this.player.invulnerable = Math.max(this.player.invulnerable, BOMB_GRACE);
      // Sem `sfx.win()` aqui de propósito: aquela fanfarra é a de fase
      // concluída, e ouvi-la no meio da corrida faria a criança achar que
      // acabou. O estouro visual já é o "uau"; o som é o de power-up mesmo.
      return;
    }

    if (power.id === 'clone') this.startClone();

    // `powerTime` é o Sol: o dia dele é mais longo.
    this.powers[power.id] = power.duration * (this.character.powerTime ?? 1) * bonusNivel;
    this.powerDurations[power.id] = this.powers[power.id];
    if (power.id === 'shield') this.player.invulnerable = 0;   // para de piscar
  }

  // Clone: uma cópia translúcida do unicórnio que se separa dele, vai para
  // uma faixa sorteada (outra que não a de agora), corre lá pegando o que se
  // coleta — sem nunca bater em obstáculo, ver `checkCollisions` — e, no
  // fim do tempo, volta e some dentro do original. É um unicórnio de
  // verdade, como os ecos (`buildEchoes`), só que pintado de um material só.
  startClone() {
    if (this.clone) return;        // pegou outro: o tempo é renovado, o clone fica
    const p = this.player;
    const faixas = this.faixas();
    const opcoes = faixas.map((_, i) => i).filter((i) => i !== p.lane);
    const lane = opcoes[Math.floor(Math.random() * opcoes.length)] ?? p.lane;

    const material = new THREE.MeshBasicMaterial({
      color: 0xcfe6ff, transparent: true, opacity: 0, depthWrite: false, fog: false,
    });
    const mesh = createUnicorn(this.character);
    mesh.traverse((o) => {
      if (!o.isMesh) return;
      const antigo = o.material;
      Array.isArray(antigo) ? antigo.forEach((m) => m.dispose()) : antigo.dispose();
      o.material = material;
      o.castShadow = false;
      o.receiveShadow = false;
    });
    mesh.renderOrder = 1;
    mesh.position.copy(this.unicorn.position);
    this.scene.add(mesh);
    this.clone = { mesh, material, x: p.x, alvoX: faixas[lane], saida: 0 };
    this.world.burst(new THREE.Vector3(p.x, p.y + 1, 0), POWERUPS.clone.color);
  }

  disposeClone() {
    if (!this.clone) return;
    this.scene.remove(this.clone.mesh);
    this.clone.mesh.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    this.clone.material.dispose();
    this.clone = null;
  }

  updateClone(dt, worldSpeed, playing) {
    const c = this.clone;
    if (!c) return;
    const p = this.player;
    if (playing) c.saida += dt;
    const cfg = POWERUPS.clone;
    // Acabou o tempo (ou a corrida): o clone já voltou, não há mais o que mostrar.
    if (this.powers.clone <= 0 && playing) { this.disposeClone(); return; }

    const suave = (k) => { const a = THREE.MathUtils.clamp(k, 0, 1); return a * a * (3 - 2 * a); };
    const indo = suave(c.saida / cfg.leaveTime);
    const voltando = suave(this.powers.clone / cfg.returnTime);
    const k = Math.min(indo, voltando);          // 0 = dentro do unicórnio, 1 = na faixa
    c.x = THREE.MathUtils.lerp(p.x, c.alvoX, k);
    c.material.opacity = cfg.opacity * Math.min(1, k * 3);

    const visivel = this.state === STATE.PLAYING || this.state === STATE.PAUSED;
    c.mesh.visible = visivel && k > 0.02;
    if (!visivel) return;
    c.mesh.position.set(c.x, this.unicorn.position.y, this.unicorn.position.z);
    c.mesh.rotation.x = this.unicorn.rotation.x;
    animateUnicorn(c.mesh, this.elapsed - 0.12, worldSpeed * 0.14, p.grounded);
  }

  // Ímã ligado: os corações e estrelas por perto vêm voando até o unicórnio.
  attractCollectibles(dt) {
    const p = this.player;
    const alvo = new THREE.Vector3(p.x, p.y + 1.15, 0);

    for (const e of this.world.entities) {
      if (e.userData.kind === 'obstacle') continue;
      if (e.position.z < -16 || e.position.z > 9) continue;

      const rumo = alvo.clone().sub(e.position);
      const distancia = rumo.length();
      if (distancia < 0.001) continue;

      // A pista empurra tudo para trás a `speed` por segundo. Se o ímã puxasse
      // mais devagar que isso, o item ficava só acompanhando o unicórnio sem
      // nunca encostar — era o que acontecia com o que ficava para trás.
      const velocidade = Math.max(this.speed + 8, distancia * 9);
      e.position.addScaledVector(rumo.divideScalar(distancia), Math.min(distancia, velocidade * dt));
    }
  }

  updatePowers(dt) {
    let changed = false;
    for (const id of Object.keys(this.powers)) {
      if (this.powers[id] <= 0) continue;
      this.powers[id] = Math.max(0, this.powers[id] - dt);
      changed = true;
    }
    if (!changed) return;

    // A harpinha do poder (ver music.setSparkle): toca enquanto houver um
    // poder com tempo valendo — os mesmos que têm barrinha no HUD.
    music.setSparkle(Object.entries(this.powers).some(([id, tempo]) => tempo > 0 && POWERUPS[id]?.duration > 0));

    this.ui.setPowers(
      Object.entries(this.powers)
        .filter(([id, time]) => time > 0 && POWERUPS[id]?.duration > 0)
        .map(([id, time]) => ({ id, emoji: POWERUPS[id].emoji, ratio: time / (this.powerDurations[id] || POWERUPS[id].duration) }))
    );
    if (this.powers.magnet > 0) this.attractCollectibles(dt);
  }

  // `laneMagnet` é a Lua: sem power-up nenhum, o item mais perto de cada
  // faixa vem até ela — nas três ao mesmo tempo, e não só o que já está
  // quase do lado dela. Ela ainda precisa **coletar** o que vem: isto só
  // traz o item para perto, quem pega de verdade é `checkCollisions`, como
  // sempre. É bem mais fraco que o ímã de verdade, que puxa a pista
  // inteira: aqui é sempre um por faixa, e a uma velocidade constante, não
  // a toda-força do power-up.
  attractNearby(dt) {
    const alcance = this.character.laneMagnet;
    if (!alcance) return;
    const p = this.player;
    const alvo = new THREE.Vector3(p.x, p.y + 1.15, 0);

    LANES.forEach((faixa, i) => {
      // Uma vez escolhido, o alvo da faixa continua sendo puxado até ser
      // coletado (ou sumir da pista) — ele mesmo sai do x de nascença ao
      // ser puxado, então checar "ainda está na faixa `faixa`" a cada
      // quadro perderia o alvo no meio do caminho.
      let alvoDaFaixa = this.laneMagnetTargets[i];
      if (alvoDaFaixa && !this.world.entities.includes(alvoDaFaixa)) alvoDaFaixa = null;

      if (!alvoDaFaixa) {
        // O mais perto é o de maior z: o item nasce em z bem negativo e se
        // aproxima de 0, então quem já andou mais é quem chega primeiro.
        // Só concorre quem ainda está no x de nascença — quem já é alvo de
        // outra faixa não é roubado.
        for (const e of this.world.entities) {
          if (e.userData.kind === 'obstacle') continue;
          if (Math.abs(e.position.x - faixa) > 0.15) continue;
          if (e.position.z < -alcance || e.position.z > 4) continue;
          if (!alvoDaFaixa || e.position.z > alvoDaFaixa.position.z) alvoDaFaixa = e;
        }
        this.laneMagnetTargets[i] = alvoDaFaixa;
      }
      if (!alvoDaFaixa) return;

      const rumo = alvo.clone().sub(alvoDaFaixa.position);
      const distancia = rumo.length();
      if (distancia < 0.001) return;
      alvoDaFaixa.position.addScaledVector(rumo.divideScalar(distancia), Math.min(distancia, 4 * dt));
    });
  }

  // O obstáculo atingido sai voando e girando, com poeira na cor dele. Vale
  // tanto para a batida que custa vida quanto para a que a casca do Coco
  // aguenta — a trombada é a mesma, só o preço é diferente.
  knockAway(entity) {
    entity.userData.knocked = true;
    entity.userData.knock = new THREE.Vector3(
      (entity.position.x - this.player.x) * 2.5 + (Math.random() - 0.5) * 2,
      7 + Math.random() * 2,
      6 + Math.random() * 3
    );

    const cor = entity.children.find((c) => c.isMesh)?.material?.color?.getHex() ?? 0xffffff;
    // A cortina no alto se desfaz lá em cima, onde o chifre bateu — em cima
    // do unicórnio, e não no meio dela, que numa cortina de duas ou três
    // pistas pode ser bem longe dele.
    const onde = entity.userData.alto
      ? new THREE.Vector3(this.player.x, ALTO_LIVRE, entity.position.z)
      : entity.position;
    this.world.burst(onde, cor);
    this.world.burst(onde.clone().setY(onde.y + 1.2), 0xffffff);
  }

  hit(entity) {
    this.player.invulnerable = INVULNERABLE_TIME;
    music.bump();               // a música afunda meio segundo com a trombada
    // A casca do Coco: a primeira trombada da corrida não custa vida. Ela
    // ainda dói (piscada, tremida, o obstáculo sai voando), só não tira vida.
    if (this.hitShield) {
      this.hitShield = false;
      this.powers.dizzy = INVULNERABLE_TIME;
      this.knockAway(entity);
      sfx.hit();
      haptics.hit();
      this.ui.flash();
      this.ui.shake();
      this.ui.toast(t('🥥 A casca aguentou!'));
      return;
    }
    // No modo Aprender ninguém perde: a trombada ainda pisca e sacode, para
    // a criança entender que bateu, mas a lição continua.
    if (this.mode.friendly) {
      this.powers.dizzy = INVULNERABLE_TIME;
      this.knockAway(entity);
      sfx.hit();
      haptics.hit();
      this.ui.flash();
      this.ui.shake();
      // Numa aula de desviar ou pular, bater é errar: não adianta ter
      // apertado o botão se apertou na hora errada. A aula recomeça.
      const reprovou = this.lessonMissed();
      this.ui.toast(reprovou ? t('Bateu! Vamos de novo 💗') : t('Ops! Aqui não dói 💗'));
      return;
    }

    this.powers.dizzy = INVULNERABLE_TIME;     // estrelinhas em volta da cabeça
    this.lives -= 1;
    this.speed = Math.max(this.mode.startSpeed, this.speed - 3);

    this.knockAway(entity);

    sfx.hit();
    haptics.hit();
    this.ui.setLives(this.lives);
    this.ui.flash();
    this.ui.shake();
    if (this.lives <= 0) this.gameOver();
  }

  // Numa tela de escolha (enfeites, unicórnios, pistas, álbum…) a pista fica
  // parada e nada nela é urgente: só o unicórnio girando no palco. No celular
  // isso roda a 30 quadros por segundo em vez de 60 — metade do trabalho da
  // GPU, que ainda está dividindo o aparelho com a lista que rola por cima.
  // O lobby (sem bandeja) e a corrida continuam no ritmo cheio.
  emTelaDeEscolha() {
    return this.state === STATE.READY && !!this.ui.palco();
  }

  quadro(agora) {
    if (this.handheld && this.emTelaDeEscolha() && agora - (this.ultimoQuadro || 0) < 30) return;
    this.ultimoQuadro = agora;
    this.tick();
  }

  tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    // Durante a contagem o mundo escorre devagar (o mesmo passo das telas de
    // menu) mas nada é simulado: sem tempo correndo, sem colisão, sem
    // pontuação.
    const playing = this.state === STATE.PLAYING && !this.contando;
    this.elapsed += dt;

    if (playing) {
      // `speedRamp` do personagem é o ritmo (Brasa acelera rápido, Musgo
      // devagar) e `topSpeed` é o teto (a Onda passa do limite da pista).
      const teto = this.mode.maxSpeed * (this.character.topSpeed ?? 1);
      const ritmo = this.mode.speedRamp * (this.character.speedRamp ?? 1);
      this.speed = Math.min(teto, this.speed + ritmo * dt);
      this.score += this.speed * dt * 0.6;
      this.tempoCorrida += dt;
      this.ui.setScore(this.score);
      this.updatePowers(dt);
      this.attractNearby(dt);
      this.updatePlayer(dt);
      this.checkCollisions();
      if (this.mode.scripted) this.updateLesson();
    }

    const boosting = playing && this.powers.boost > 0;
    const rushing = playing && this.rush && this.isFastHere();
    const paused = this.state === STATE.PAUSED;
    // Pausado, ou contando para voltar da pausa: a pista para e o unicórnio
    // fica exatamente onde estava, na mesma pose — sem galope, sem crina
    // balançando, sem rastro andando.
    const congelado = paused || (this.contando && this.retomando);
    // Fim de corrida com a bandeja do resultado aberta: a pista para e o
    // unicórnio vem para o palco (ver noPalcoDoResultado).
    const resultado = this.state === STATE.OVER && (!!this.ui.palco() || this.festa);
    // Abrindo o baú a pista também para: o baú é o centro da tela, e a
    // pista rolando atrás dele tirava a atenção da tampa abrindo.
    // E com uma tela de escolha aberta: a pista corria atrás da lista, sem
    // ninguém olhar, só gastando bateria e quadros.
    const parada = congelado || resultado || (this.chanceAberta && this.state === STATE.OVER) || this.screen === 'bau' || this.emTelaDeEscolha();
    const worldSpeed = playing
      ? this.speed * (boosting ? POWERUPS.boost.speed : rushing ? RUSH_SPEED : 1)
      : parada ? 0 : this.mode.startSpeed * 0.35;

    // No turbo a câmera abre um pouco: dá sensação de velocidade. No ⚡ ela
    // abre menos, porque ali o unicórnio continua no chão.
    const wantedFov = this.baseFov + (boosting ? 7 : rushing ? 4 : 0);
    if (Math.abs(this.camera.fov - wantedFov) > 0.05) {
      this.camera.fov += (wantedFov - this.camera.fov) * Math.min(1, 5 * dt);
      this.camera.updateProjectionMatrix();
    }
    if (playing) {
      // O teto inclui o empurrão do ⚡: sem isso a barra grudaria no fim.
      const teto = this.mode.maxSpeed * RUSH_SPEED;
      const piso = this.mode.startSpeed * 0.6;
      this.ui.setSpeed(worldSpeed, (worldSpeed - piso) / (teto - piso));
      this.distance += worldSpeed * dt;
      this.ui.setDistance(this.distance);
      this.world.spawnMarkers(this.distance);

      if (this.recordDistance && !this.beatRecord && this.distance > this.recordDistance) {
        this.beatRecord = true;
        sfx.star();
        this.ui.toast(t('🏁 Novo recorde!'));
      }
    }

    // Em **todo** menu a pista corre vazia: sem obstáculo, coração, estrela,
    // power-up, chave, figurinha nem placa passando pelo unicórnio — o palco
    // é só dele. Vale para o lobby e para qualquer tela aberta dele (pistas,
    // unicórnios, enfeites, álbum, loja…) e para a bandeja do resultado.
    // Antes só a tela inicial ficava vazia, e nas outras a pista voltava a
    // encher de itens atrás do cartão.
    //
    // O que sobrou de uma corrida some na hora (quem chega a um menu vindo
    // do fim da corrida, sem passar pelo `reset`, trazia a pista junto). Na
    // batida, antes do resultado abrir, nada novo nasce, mas o obstáculo em
    // que ele bateu continua ali.
    const pistaDeMenu = this.state === STATE.READY || resultado;
    if (pistaDeMenu) this.world.esvaziarPista();
    // Com a pista parada (pausa, contagem para voltar, baú) também não nasce
    // nada: o relógio das linhas continuava correndo, e cada linha nova
    // nascia no mesmo ponto lá na frente, empilhando itens e obstáculos
    // uns dentro dos outros até a pista voltar a andar.
    const semItens = pistaDeMenu || this.state === STATE.OVER || parada;
    // Com o Dobro valendo, os corações e estrelas da pista crescem (World.update).
    this.world.dobro = playing && this.powers.double > 0;
    this.world.update(dt, worldSpeed, playing ? this.progress : 0, this.elapsed, { semItens });
    if (!congelado) {
      animateUnicorn(this.unicorn, this.elapsed, worldSpeed * 0.14, this.player.grounded, this.powers.feather > 0 || this.player.hover > 0);
      this.updateEchoes(worldSpeed);
      this.updateClone(dt, worldSpeed, playing);
      updateCharacterAura(this.charAura, dt, this.elapsed, worldSpeed);
    }
    updateAuras(this.auras, this.powers, this.elapsed);
    if (this.nightGlow.visible) {
      this.nightGlow.scale.setScalar(1.8 * (1 + Math.sin(this.elapsed * 2.2) * 0.05));
    }
    if (this.keyFx) {
      this.keyFx.position.x += (this.player.x - this.keyFx.position.x) * Math.min(1, 6 * dt);
      if (!updateHeartsToKey(this.keyFx, dt)) {
        this.scene.remove(this.keyFx);
        disposeHeartsToKey(this.keyFx);
        this.keyFx = null;
      }
    }

    this.applyLightning(playing ? dt : 0);
    this.applyWingEffects(dt);
    if (!congelado) updateRainbowTrail(this.trail, dt, worldSpeed, this.player.x, this.player.y, this.elapsed, rushing);
    this.trail.visible = this.bodyVisible !== false && this.state !== STATE.READY && !resultado;

    // Na tela inicial o personagem gira devagar, para dar para ver o modelo
    // inteiro antes de escolher.
    if (this.state === STATE.READY) this.unicorn.rotation.y += dt * 0.7;
    if (this.state === STATE.READY) this.animarTruque(dt);
    if (resultado) this.noPalcoDoResultado(dt);

    // Câmera segue o unicórnio com um atraso suave. Na tela inicial ela chega
    // mais perto, para o personagem escolhido aparecer bem.
    const preview = this.state === STATE.READY;
    const follow = Math.min(1, 4 * dt);
    // Em pé o cartão ocupa mais tela, então na pré-visualização a câmera se
    // afasta um pouco e mira mais alto — o personagem cai na faixa livre
    // embaixo do cartão.
    const previewZoom = preview ? (this.portrait ? 0.88 : 0.72) : 1;
    const previewLook = preview ? (this.portrait ? 5.0 : 3.4) : 1.5;
    // O lobby e as telas em bandeja têm enquadramento próprio (ver
    // LOBBY_CAMERA e enquadrarBandeja).
    let lobby = null;
    if (preview && this.screen === 'home') {
      const base = LOBBY_CAMERA[this.portrait ? 'portrait' : 'landscape'];
      const recuo = base.aspect ? THREE.MathUtils.clamp(base.aspect / this.camera.aspect, 1, 1.6) : 1;
      // O Brasa e o Vovô são maiores que os outros: a câmera recua na mesma
      // medida, senão as asas deles invadiam as bolhas das laterais.
      lobby = { ...base, distance: base.distance * recuo * (this.character.scale || 1) };
    } else if (this.festa) {
      const escala = this.character.scale || 1;
      lobby = { ...FESTA.camera, distance: FESTA.camera.distance * escala };
    } else if (preview || resultado) {
      lobby = this.enquadrarBandeja();
    }
    this.atualizarProvador(preview);
    this.animarBau(dt);
    const lado = lobby?.lado || 0;
    const alturaAlvo = lobby ? lobby.height : this.camView.height * (preview ? 0.95 : 1);
    const distanciaAlvo = lobby ? lobby.distance : this.camView.distance * previewZoom;
    // Na ponte larga (cinco faixas) a câmera acompanha mais de perto o
    // lado para onde ele vai: com o celular em pé, as faixas de fora
    // ficavam fora da tela.
    const ceu = this.world?.ceu ?? 0;
    this.camera.position.x += (this.player.x * (0.4 + 0.45 * ceu) + lado - this.camera.position.x) * follow;
    this.camera.position.y += (alturaAlvo + this.player.y * 0.35 - this.camera.position.y) * follow;
    this.camera.position.z += (distanciaAlvo - this.camera.position.z) * follow;
    this.camera.lookAt(this.player.x * (0.25 + 0.6 * ceu) + lado, (lobby ? lobby.look : previewLook) + this.player.y * 0.3, preview || resultado ? -3 : -8);

    this.esvaziarFundo(this.emTelaDeEscolha());
    this.renderer.render(this.scene, this.camera);
  }

  // Nas telas de escolha o palco fica vazio: sem pista, cenário, nuvens nem
  // céu pintado, só uma cor lisa atrás do unicórnio. É o que mais pesa no
  // celular — o cenário inteiro era desenhado a cada quadro atrás de uma
  // lista que cobre metade da tela. Ao sair, o céu da pista volta como estava.
  esvaziarFundo(vazio) {
    if (vazio === !!this.fundoVazio || !this.world) return;
    this.fundoVazio = vazio;
    this.world.root.visible = !vazio;
    if (vazio) {
      this.fundoGuardado = this.scene.background;
      this.scene.background = new THREE.Color(FUNDO_VAZIO);
    } else {
      this.scene.background = this.fundoGuardado;
      this.fundoGuardado = null;
    }
  }
}

// Os métodos que moram em src/game/telas/ (ver o comentário de cada arquivo).
Object.assign(
  Game.prototype,
  metodosDoAlbum,
  metodosDosEnfeites,
  metodosDaMissao,
  metodosDaLoja,
  metodosDaPintura,
  metodosDoTempo,
  metodosDaCopia,
  metodosDaTrilha,
  metodosDaHistoria,
  metodosDasBoasVindas,
  metodosDosPerfis,
  metodosDosAdultos,
  metodosDasEscolhas,
  metodosDaLicao,
);
