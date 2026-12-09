// Núcleo do jogo: cena, câmera, estado do jogador e laço principal.
import * as THREE from 'three';
import {
  LANES, LANES_PONTE, LANE_CHANGE_SPEED, MODES, DEFAULT_MODE, TUTORIAL_MODE,
  DIFFICULTIES, DIFFICULTY_LIST, DEFAULT_DIFFICULTY,
  JUMP_VELOCITY, DOUBLE_JUMP_VELOCITY, MAX_JUMPS, FLIP_TIME, RUSH_SPEED,
  GRAVITY, FLY_HEIGHT, START_LIVES, INVULNERABLE_TIME, HEART_POINTS,
  HEARTS_PER_KEY, COLORS,
} from './config.js';
import { createUnicorn, animateUnicorn, WING_SCALE } from '../models/unicorn.js';
import {
  CHARACTERS, CHARACTER_LIST, DEFAULT_CHARACTER, characterPrice, CHARACTER_SLOTS, isFastOn,
} from '../models/characters.js';
import {
  getPortraits, miniaturaDeEnfeite, pedirMiniaturas, getStickerPortraits, getChestPortrait, getModelPhotos, getAmbiencePhotos,
} from '../models/portraits.js';
import {
  FIGURINHAS, FIGURINHA, figurinhasDaPista, FIGURINHAS_PRATEADAS, colecaoDe, PREMIO, STICKERS_PER_PAGE, createStickerCard,
} from '../models/stickers.js';
import { ENFEITES, ENFEITE, vestirEnfeites, VAGAS, montarEnfeiteSozinho } from '../models/accessories.js';
import { createViewer3d } from '../models/viewer3d.js';
import { getTrackPortraits } from '../models/trackPortraits.js';
import { ALTO_LIVRE, ALTO_BATE, ALTO_POR_CIMA } from '../models/scenery.js';
import { TRACKS, TRACK_LIST, DEFAULT_TRACK, trackPrice, TRACK_SLOTS } from './tracks.js';
import { LEVEL_COUNT, levelData } from './levels.js';
import {
  missaoDeHoje, diasSeguidos, contarNaMissao, sortearPremio, aplicarPremio, DIAS_PARA_O_BAU,
} from './missao.js';
import { World } from './world.js';
import { createRainbowTrail, updateRainbowTrail, resetRainbowTrail } from '../models/rainbowTrail.js';
import { POWERUPS, POWERUP_LIST, powerLevelMultiplier, powerLevelCost, createPowerup, ARCO_IRIS } from '../models/powerups.js';
import { createGlow, createKey, createHeart } from '../models/collectibles.js';
import { createRainbowChest, colocarPremio, animarAbertura } from '../models/chest.js';
import { createHeartsToKey, updateHeartsToKey, disposeHeartsToKey } from '../models/keyReward.js';
import { createAuras, updateAuras, FLASH_TIME } from '../models/auras.js';
import { createCharacterAura, updateCharacterAura } from '../models/characterAura.js';
import { createInput } from './input.js';
import { sfx } from './audio.js';
import { haptics } from './haptics.js';
import {
  getSave, update, resetSave, isTestMode, setTestMode,
  listProfiles, activeProfile, createProfile, updateProfile, switchProfile, deleteProfile, MAX_PROFILES, resumoDoPerfil,
} from './storage.js';
import * as music from './music.js';
import {
  falaHistoria as montarFalaHistoria, falaPoder as montarFalaPoder,
  rapidasDaPista as rapidasDaPistaHtml, rapidasDoUnicornio,
  falaVitoria, falaEhSua, falaApresentacao, falaLigou, falaPagina,
} from './falas.js';
import { canInstall, needsManualInstall, promptInstall, watchInstall } from './install.js';
import {
  speak, canSpeak, isOn as speechOn, setOn as setSpeech, stop as stopSpeech,
  vozesDoIdioma, nomeDaVoz, escolherVoz, restaurarVozes,
} from './speech.js';
import { withIcons, iconUrl } from './icons.js';
import { storyPages, STORY_END } from './story.js';
import { IDIOMAS, idioma, idiomaInfo, idiomaSugerido, setIdioma, t } from './i18n.js';
import { lessonsFor } from './tutorial.js';
import { DESENHOS, DESENHO } from './pintura.js';
import { criarTelaPintura, miniatura, amostraDoModo } from './telaPintura.js';
import { VERSION } from './version.js';
import { hasUpdate, applyUpdate, onUpdate, updateVersion } from './update.js';

const STATE = { READY: 'ready', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };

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

// Quanto tempo o portal fica aberto antes de sair sozinho. Cabe a
// animação inteira (cadeado, portas, retrato, nome) e mais um respiro.
const REVEAL_TIME = 4600;

// Os ecos do Eco: a que distância de lado eles correm (uma faixa), o quanto
// ficam para trás e o atraso do galope deles.
const LANE_WIDTH = 2.2;
const ECHO_LAG_Z = 0.35;
const ECHO_LAG = 0.12;

// Carência depois da Bomba Arco-Íris: o tempo que a onda leva para sair de
// trás do unicórnio e cobrir o campo próximo.
const BOMB_GRACE = 0.6;

// Segundos para a tela de evoluir poderes: "9s" quando fecha redondo, "12,8s"
// quando não — a vírgula (ou o ponto, em inglês) só aparece quando precisa.
function formatSegundos(s) {
  const arredondado = Math.round(s * 10) / 10;
  if (Number.isInteger(arredondado)) return String(arredondado);
  const separador = idioma() === 'en' ? '.' : ',';
  return arredondado.toFixed(1).replace('.', separador);
}

// O nome de um perfil é digitado por quem joga (ou por um adulto, por ele) —
// diferente do resto do texto do jogo, que já nasce seguro. Usado no
// atributo `value` do campo de nome e na grade de perfis do trocador.
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}

// O que a lição diz quando a mesma aula já falhou umas vezes. Menos "tente
// de novo" e mais "faça isto".
const RETRY_HELP = {
  esquerda: '⬅️ Toque na seta da esquerda',
  direita: '➡️ Toque na seta da direita',
  lado: '⬅️ ➡️ Toque numa das setas',
  pular: '⬆️ Toque na seta de cima para pular',
  'pulo-duplo': '⬆️ Pule e, no ar, toque de novo',
  rapido: '⚡ Toque no botão RÁPIDO, no canto de cima',
  chao: '⚠️ Não toque em ⬆️: fique no chão e passe por baixo',
};

// Libera a memória da GPU ao trocar de personagem.
// O tamanho do baú arco-íris no palco (ver animarBau). Os tempos e a
// subida do prêmio ficam em ABERTURA, em models/chest.js.
const BAU = { escala: 1.15 };

function disposeObject(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry.dispose();
    const material = obj.material;
    Array.isArray(material) ? material.forEach((m) => m.dispose()) : material.dispose();
  });
}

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
    this.renderer.setAnimationLoop(() => this.tick());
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
    this.scene.background?.dispose?.();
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
        kind, guardados: 'tracks', lista: TRACK_LIST, slots: TRACK_SLOTS,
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
        kind, guardados: 'characters', lista: CHARACTER_LIST, slots: CHARACTER_SLOTS,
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

  // O que um unicórnio está vestindo: { cabeca, rosto, pescoco }.
  vestindoDe(id) {
    return this.save.enfeites?.vestindo?.[id] || {};
  }

  temEnfeite(id) {
    return isTestMode() || (this.save.enfeites?.meus || []).includes(id);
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

  // Grade das doze fases. A que ainda não abriu fica do mesmo tamanho das
  // outras (criança mira mal: tile pequeno colado num grande vira toque
  // errado) e responde ao toque com uma chacoalhada — toque que não faz
  // nada parece defeito.
  // `caminhar`: { de, para } — vindo do "Próxima fase", a trilha abre com o
  // unicórnio na fase que acabou e ele anda até a próxima, que começa
  // sozinha quando ele chega (ver caminharNaTrilha). Vale mesmo para quem
  // escolheu ver em grade.
  showLevels({ caminhar = null } = {}) {
    this.state = STATE.READY;
    // A vitória e o fim de jogo calam a música (`music.cut`); toda tela de
    // escolha a traz de volta. Se o tema já está tocando, não reinicia.
    music.play(this.track.id);
    music.setSparkle(false);    // fora da corrida não há poder valendo
    this.ui.showPause(false);
    this.screen = 'levels';
    this.mode = this.levelMode(this.level);
    this.reset();

    const { unlocked, done } = this.trackLevels();
    const vista = caminhar || this.save.choices.vistaFases !== 'grade' ? 'trilha' : 'grade';
    // A fase da vez, onde o unicórnio fica parado na trilha: a próxima a
    // abrir; com a pista toda feita, a última que ela jogou.
    const atual = caminhar ? caminhar.para : done[unlocked] ? Math.min(this.level, unlocked) : unlocked;

    // As duas formas de ver as fases, lado a lado no alto. A escolha fica
    // guardada no save de cada criança.
    const alternar = ['trilha', 'grade'].map((v) => (
      `<button class="vista-fases-botao${v === vista ? ' ativa' : ''}" data-pick="vista:${v}"`
      + ` aria-pressed="${v === vista}">${v === 'trilha' ? `🗺️ ${t('Trilha')}` : `🔢 ${t('Grade')}`}</button>`
    )).join('');

    const corpo = vista === 'trilha'
      ? this.trilhaDasFases(unlocked, done, atual, caminhar?.de)
      : `<div class="levels-grid">${Array.from({ length: LEVEL_COUNT }, (_, i) => {
        const number = i + 1;
        const open = number <= unlocked;
        const state = done[number] ? 'done' : open ? 'open' : 'locked';
        return `<button class="level-tile ${state}" data-pick="${number}">`
          + `<span class="level-number">${open ? number : '🔒'}</span>`
          + `<span class="level-keys">${open ? `🔑 ${levelData(number).keys}` : ''}</span>`
          + `${done[number] ? '<span class="level-done">⭐</span>' : ''}</button>`;
      }).join('')}</div>`;

    this.ui.showOverlay({
      // O nome da pista no título: cada pista tem o seu caminho de fases, e
      // é preciso ficar claro em qual delas a criança está.
      title: t('Fases · {emoji} {pista}', { emoji: this.track.emoji, pista: this.track.name }),
      html: `<div class="vista-fases">${alternar}</div>${corpo}`,
      back: () => this.showModePicker(),
      // Na trilha quem rola é a gente, logo abaixo: a fase da vez no meio.
      scroll: vista === 'trilha' ? 0 : null,
    });
    // Na caminhada, centra entre as duas fases: as duas ficam à vista.
    if (vista === 'trilha') this.rolarTrilhaAteAVez(caminhar ? 48 : 0);
    if (caminhar) this.caminharNaTrilha(caminhar.de, caminhar.para);
    this.ui.bindExtra((escolha, tile) => {
      if (escolha.startsWith('vista:')) {
        const nova = escolha.slice(6);
        if (nova === vista) return;
        sfx.pick();
        update((save) => { save.choices.vistaFases = nova; });
        this.save = getSave();
        this.showLevels();
        return;
      }
      const n = Number(escolha);
      if (n > unlocked) {
        sfx.deny();
        this.ui.shakeElement(tile);
        this.ui.toast(t('Essa ainda não abriu 🔒'));
        return;
      }
      sfx.pick();
      this.startLevel(n);
    });
  }

  // O cenário da trilha é o da própria pista, com os modelos dela
  // fotografados (ver getModelPhotos e getAmbiencePhotos, em portraits.js):
  // os enfeites da beira e os obstáculos dos dois lados do caminho, e os
  // bichinhos — borboletas, vagalumes, bolhas, neve… — passando por cima,
  // cada um com o seu jeito de se mexer.
  //
  // As fotos vão uma vez só, em variáveis CSS no quadro da trilha
  // (`this.fotosDaTrilha`), e cada peça só aponta para a sua: com a foto
  // repetida em cada uma, o HTML da tela passava de meio mega.
  cenarioDaTrilha(altura, PASSO, TOPO) {
    const pista = this.track;
    const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const entre = (a, b) => a + Math.random() * (b - a);
    const enfeites = pista.decorations || [];
    const obstaculos = (pista.obstacles || []).filter((o) => o !== 'jumpBar');
    const fotos = getModelPhotos([...enfeites, ...obstaculos]);
    const tipos = (pista.ambience || []).map((a) => a.kind);
    const bichos = getAmbiencePhotos(tipos);

    const variavel = (nome) => `--m-${nome}`;
    this.fotosDaTrilha = [...new Set([...enfeites, ...obstaculos])]
      .map((n) => `${variavel(n)}:url(${fotos[n]})`)
      .concat([...new Set(tipos)].map((k) => `${variavel(k)}:url(${bichos[k].url})`))
      .join(';');

    // Onde a estrada passa numa altura qualquer: a mesma curva das fases.
    const estradaEm = (y) => 50 + 28 * Math.sin(((y - TOPO) / PASSO) * 0.95);
    const pecas = [];
    // De cima a baixo, uma fileira a cada ~58px: um enfeite no lado que tem
    // mais chão e, de vez em quando, um obstáculo no outro.
    let fileira = 0;
    for (let y = 26; y < altura - 10; y += 58, fileira++) {
      const x = estradaEm(y);
      const esquerda = x - 17 - 3;     // o chão livre de cada lado, em %
      const direita = 97 - (x + 17);
      const lados = esquerda > direita ? ['esq', 'dir'] : ['dir', 'esq'];
      const lugarNo = (lado, folga) => (lado === 'esq'
        ? entre(3 + folga, Math.max(3 + folga, x - 17 - folga))
        : entre(Math.min(97 - folga, x + 17 + folga), 97 - folga));
      if (enfeites.length && Math.max(esquerda, direita) > 12) {
        const tam = Math.round(entre(58, 80));
        pecas.push({ nome: sorteia(enfeites), x: lugarNo(lados[0], 9), y: y + entre(-10, 10), tam, classe: 'trilha-enfeite' });
      }
      if (obstaculos.length && fileira % 2 === 1 && Math.min(esquerda, direita) > 10) {
        const tam = Math.round(entre(36, 46));
        pecas.push({ nome: sorteia(obstaculos), x: lugarNo(lados[1], 6), y: y + entre(-8, 8), tam, classe: 'trilha-obstaculo' });
      }
    }
    // Quem está mais embaixo fica na frente, como no chão de verdade.
    const cenario = pecas.map((p) => (
      `<span class="${p.classe}" style="left:${p.x.toFixed(1)}%;top:${Math.round(p.y)}px;`
      + `width:${p.tam}px;height:${p.tam}px;z-index:${Math.round(p.y / 10)};`
      + `background-image:var(${variavel(p.nome)})${Math.random() < 0.5 ? ';scale:-1 1' : ''}"></span>`
    )).join('');

    // Os bichinhos: quantos cada pista tem na corrida, em escala de trilha.
    const JEITO = {
      snow: 'cai', rain: 'cai', leaf: 'cai', confetti: 'cai',
      bubble: 'sobe', spark: 'sobe', smoke: 'sobe', note: 'sobe',
      meteorite: 'risca', ant: 'anda',
    };
    const TAMANHO = {
      butterfly: 36, bee: 28, fly: 20, bird: 42, parrot: 46, seagull: 50, fish: 40, ant: 22,
      firefly: 26, snow: 20, rain: 16, leaf: 28, confetti: 16, bubble: 26, spark: 18, smoke: 56,
      note: 28, meteorite: 44,
    };
    const DURACAO = { cai: [6, 10], sobe: [6, 11], risca: [5, 8], anda: [7, 11], voa: [5, 9] };
    const voando = (pista.ambience || []).flatMap(({ kind, count }) => {
      const quantos = Math.min(12, Math.max(3, Math.round(count / 3)));
      const foto = bichos[kind];
      const jeito = JEITO[kind] || 'voa';
      return Array.from({ length: quantos }, () => {
        const [d0, d1] = DURACAO[jeito];
        const tam = Math.round(TAMANHO[kind] * entre(0.85, 1.15));
        const quadros = foto.quadros > 1
          ? `;--fim:${((foto.quadros / (foto.quadros - 1)) * 100).toFixed(2)}%`
            + `;--batida:${foto.periodo.toFixed(2)}s;background-size:${foto.quadros * 100}% 100%`
          : '';
        return `<span class="trilha-bicho ${jeito}" style="left:${entre(4, 96).toFixed(1)}%;`
          + `top:${Math.round(entre(20, altura - 30))}px;width:${tam}px;height:${tam}px;`
          + `animation-duration:${entre(d0, d1).toFixed(1)}s;animation-delay:-${entre(0, 10).toFixed(1)}s;`
          + `animation-direction:${Math.random() < 0.5 ? 'normal' : 'reverse'}">`
          + `<i class="${foto.quadros > 1 ? 'bate' : ''}" style="background-image:var(${variavel(kind)})${quadros}"></i></span>`;
      });
    }).join('');

    // Em duas camadas: o chão (enfeites e obstáculos) fica embaixo da
    // estrada; os bichinhos, em cima dela e embaixo das fases.
    return {
      chao: `<div class="trilha-camada">${cenario}</div>`,
      ar: `<div class="trilha-camada">${voando}</div>`,
    };
  }

  // O unicórnio da trilha anda de uma fase até a outra pela curva da
  // estrada (a mesma Bézier do SVG), pulando de leve, e a fase começa
  // sozinha logo depois que ele chega. Tocar em qualquer fase aberta no
  // meio do caminho joga na hora; sair da tela cancela (o `vez` muda).
  caminharNaTrilha(de, para) {
    const uni = document.querySelector('.trilha-uni');
    const { pontos, PASSO } = this.trilhaPontos || {};
    if (!uni || !pontos?.[para - 1]) return;
    const a = pontos[de - 1];
    const b = pontos[para - 1];
    const vez = (this.caminhada = (this.caminhada || 0) + 1);
    const aindaAqui = () => this.caminhada === vez && this.screen === 'levels' && this.state === STATE.READY;
    const bezier = (t, p0, p1, p2, p3) => {
      const u = 1 - t;
      return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    };
    const devagar = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ESPERA = 450;                      // um respiro antes de sair andando
    const DURACAO = devagar ? 300 : 1500;
    uni.dataset.pick = String(para);
    setTimeout(() => {
      if (!aindaAqui()) return;
      uni.classList.add('andando');
      const inicio = performance.now();
      const passo = (agora) => {
        if (!aindaAqui()) return;
        const t = Math.min(1, (agora - inicio) / DURACAO);
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;   // sai e chega devagar
        const x = bezier(e, a.x, a.x, b.x, b.x);
        const y = bezier(e, a.y, a.y + PASSO / 2, b.y - PASSO / 2, b.y);
        uni.style.left = `${x.toFixed(2)}%`;
        uni.style.top = `${y.toFixed(1)}px`;
        if (t < 1) { requestAnimationFrame(passo); return; }
        // Chegou: para de pular, brilha a fase e começa.
        uni.classList.remove('andando');
        uni.classList.toggle('vira', (pontos[para]?.x ?? b.x) > b.x);
        sfx.pick();
        setTimeout(() => { if (aindaAqui()) this.startLevel(para); }, devagar ? 300 : 750);
      };
      requestAnimationFrame(passo);
    }, ESPERA);
  }

  // Rola a trilha até a fase da vez, com o unicórnio em cima dela, no meio
  // do pedaço que sobra abaixo dos botões Trilha/Grade (eles ficam presos
  // no alto; centrar na tela toda escondia o unicórnio atrás deles quando
  // o celular está deitado).
  rolarTrilhaAteAVez(subir = 0) {
    const no = document.querySelector('.trilha-no.atual');
    const area = no?.closest('.trilha')?.parentElement;
    if (!area) return;
    const botoes = area.querySelector('.vista-fases')?.offsetHeight || 0;
    const caixa = area.getBoundingClientRect();
    const bola = no.getBoundingClientRect();
    // O meio do conjunto unicórnio + bolinha fica uns 30px acima do centro
    // da bolinha (o unicórnio sobe 104px; a plaquinha das chaves desce).
    const meio = bola.top + bola.height / 2 - 30 - subir - caixa.top + area.scrollTop;
    area.scrollTop = Math.max(0, meio - (botoes + area.clientHeight) / 2);
  }

  // As doze fases como um caminho que serpenteia de cima para baixo, da 1
  // até a bandeira. O pedaço já andado fica pontilhado de rosa, e o
  // unicórnio da criança (o retrato, com os enfeites) espera parado em cima
  // da fase da vez, balançando de leve. Tocar nele ou na bolinha joga.
  //
  // O desenho é um SVG esticado na largura (viewBox de 100 de largura, em
  // pixels na altura): as bolinhas ficam em % na horizontal e em px na
  // vertical, e caem em cima da linha em qualquer largura de bandeja.
  trilhaDasFases(unlocked, done, atual, de = atual) {
    const PASSO = 96;          // distância vertical entre duas fases
    const TOPO = 78;           // espaço do unicórnio em cima da fase 1
    const altura = TOPO + (LEVEL_COUNT - 1) * PASSO + 56;
    const pontos = Array.from({ length: LEVEL_COUNT }, (_, i) => ({
      x: 50 + 28 * Math.sin(i * 0.95),
      y: TOPO + i * PASSO,
    }));

    const trechos = pontos.slice(1).map((b, i) => {
      const a = pontos[i];
      const meio = PASSO / 2;
      const d = `M${a.x.toFixed(1)} ${a.y} C${a.x.toFixed(1)} ${a.y + meio} ${b.x.toFixed(1)} ${b.y - meio} ${b.x.toFixed(1)} ${b.y}`;
      return { d, andado: i + 2 <= unlocked };
    });
    const linha = (classe, d) => `<path class="${classe}" d="${d}" vector-effect="non-scaling-stroke"/>`;
    const svg = `<svg class="trilha-caminho" viewBox="0 0 100 ${altura}" preserveAspectRatio="none" aria-hidden="true">`
      + trechos.map((tr) => linha('trilha-borda', tr.d)).join('')
      + trechos.map((tr) => linha('trilha-chao', tr.d)).join('')
      + trechos.map((tr) => linha(tr.andado ? 'trilha-passos andado' : 'trilha-passos', tr.d)).join('')
      + '</svg>';

    const nos = pontos.map((p, i) => {
      const numero = i + 1;
      const aberta = numero <= unlocked;
      const estado = done[numero] ? 'done' : aberta ? 'open' : 'locked';
      const lugar = `left:${p.x.toFixed(1)}%;top:${p.y}px`;
      return `<button class="trilha-no ${estado}${numero === atual ? ' atual' : ''}" data-pick="${numero}"`
        + ` style="${lugar}" aria-label="${t('Fase {n}', { n: numero })}">`
        + `<span class="trilha-numero">${aberta ? numero : '🔒'}</span>`
        + `${done[numero] ? '<span class="trilha-estrela">⭐</span>' : ''}`
        + `${aberta ? `<span class="trilha-chaves">🔑 ${levelData(numero).keys}</span>` : ''}`
        + '</button>';
    }).join('');

    const cenario = this.cenarioDaTrilha(altura, PASSO, TOPO);

    // As cores da própria pista: o céu no alto, o chão no resto, e a
    // estrada com o chão e o meio-fio dela.
    const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
    const pista = this.track;
    const cores = `--ceu1:${pista.sky[0]};--ceu2:${pista.sky[1]};`
      + `--chao:${pista.ground == null ? pista.sky[1] : hex(pista.ground)};`
      + `--estrada:${hex(pista.path)};--meio-fio:${hex(pista.kerb)}`;

    const fim = pontos[LEVEL_COUNT - 1];
    const bandeira = `<span class="trilha-bandeira" style="left:${(fim.x > 50 ? fim.x - 24 : fim.x + 24).toFixed(1)}%;top:${fim.y}px">🏁</span>`;
    // Guardado para a caminhada (ver caminharNaTrilha), que segue a mesma
    // curva da estrada.
    this.trilhaPontos = { pontos, PASSO };
    const p = pontos[de - 1];
    const retrato = this.retratosDosUnicornios()[this.character.id];
    // O retrato olha para a esquerda; vira quando a próxima fase fica à
    // direita, para o unicórnio olhar para onde vai.
    const proxima = pontos[de] || p;
    const vira = proxima.x > p.x ? ' vira' : '';
    const unicornio = `<span class="trilha-uni${vira}" data-pick="${atual}" style="left:${p.x.toFixed(1)}%;top:${p.y}px">`
      + `<img src="${retrato}" alt="${this.character.name}" /></span>`;

    return `<div class="trilha" style="height:${altura}px;${cores};${this.fotosDaTrilha}">`
      + `${cenario.chao}${svg}${cenario.ar}${nos}${bandeira}${unicornio}</div>`;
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

  // ---- Missão do dia e baú arco-íris (ver missao.js) ---------------------

  // Conta um acontecimento para a missão de hoje. A lição do Aprender não
  // conta: ela é o caminho até as brincadeiras, não uma delas.
  contarMissao(evento, quanto = 1) {
    if (this.mode?.scripted || this.mode?.id === 'tutorial') return;
    let resultado = null;
    update((save) => { resultado = contarNaMissao(save, evento, quanto); });
    if (!resultado?.cumpriu) return;
    sfx.correct();
    this.ui.toast(resultado.bau
      ? t('🌈 {n} dias seguidos! Você ganhou um baú arco-íris', { n: resultado.dias })
      : t('🎯 Missão do dia cumprida!'));
  }

  // A bolha do lobby: o selo diz se há baú para abrir (🌈) ou se a missão
  // de hoje já foi (✅). Com baú guardado ela pulsa, como a da história nova.
  bolhaDaMissao(bolha) {
    const baus = this.save.baus || 0;
    const cumprida = missaoDeHoje(this.save).cumprida;
    const selo = baus ? '🌈' : cumprida ? '✅' : '';
    return bolha('missao', '🎯', t('Missão'), `mini missao${baus ? ' nova' : ''}`, selo);
  }

  // A tela da missão: a de hoje com o quanto falta, e a fileira dos 7 dias
  // até o baú. Quem tem baú guardado abre daqui.
  showMissao() {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'missao';
    this.ui.showPause(false);

    const hoje = missaoDeHoje(this.save);
    const { missao } = hoje;
    const texto = t(missao.texto, { n: missao.n });
    const dias = diasSeguidos(this.save);
    const baus = this.save.baus || 0;
    const porcento = Math.round((100 * hoje.feito) / missao.n);
    // Uma casa por dia; a sétima é o baú. As cumpridas ganham estrela.
    const casas = Array.from({ length: DIAS_PARA_O_BAU }, (_, i) => {
      const bau = i === DIAS_PARA_O_BAU - 1;
      const feita = i < dias;
      const miolo = bau ? `<img class="bau" src="${getChestPortrait()}" alt="" />` : feita ? '⭐' : String(i + 1);
      return `<span class="missao-dia${feita ? ' feita' : ''}${bau ? ' bau' : ''}">${miolo}</span>`;
    }).join('');
    const avisoBaus = baus === 1 ? t('Você tem um baú arco-íris para abrir!')
      : baus > 1 ? t('Você tem {n} baús arco-íris para abrir!', { n: baus }) : '';

    this.ui.showOverlay({
      title: t('🎯 Missão do dia'),
      html: `
        <div class="missao">
          <div class="missao-cartao${hoje.cumprida ? ' cumprida' : ''}">
            <span class="missao-emoji">${missao.emoji}</span>
            <p class="missao-texto">${texto}</p>
            <div class="missao-barra"><i style="width:${porcento}%"></i></div>
            <p class="missao-conta">${hoje.cumprida
              ? t('✅ Cumprida! Amanhã tem outra.')
              : `${hoje.feito} / ${missao.n}`}</p>
          </div>
          <p class="missao-sequencia">${t('Cumpra a missão {n} dias seguidos e ganhe um baú arco-íris!', { n: DIAS_PARA_O_BAU })}</p>
          <div class="missao-dias">${casas}</div>
          ${avisoBaus ? `<p class="missao-baus">${avisoBaus}</p>` : ''}
        </div>`,
      buttons: baus
        ? [{ label: t('🌈 Abrir o baú'), huge: true, arcoiris: true, onClick: () => this.abrirBau() }]
        : [{ label: t('▶️ JOGAR'), huge: true, onClick: () => this.playNow() }],
      back: () => this.showHome(),
    });
    // O nome da tela primeiro, depois qual é a missão de hoje.
    speak(`${t('🎯 Missão do dia')}. ${hoje.cumprida ? t('Missão cumprida!') : texto}`);
  }

  // Abre um baú guardado: sorteia o prêmio e entrega na hora. Quem mostra
  // é o palco: o baú 3D toma o lugar do unicórnio, chacoalha, abre a tampa
  // e o prêmio sobe de dentro dele, girando (ver animarBau). A bandeja de
  // baixo só traz o nome do prêmio e os botões.
  abrirBau() {
    if (!(this.save.baus > 0)) return this.showMissao();
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'bau';
    this.ui.showPause(false);

    const premio = sortearPremio(this.save, { enfeites: ENFEITES, poderes: POWERUP_LIST, figurinhas: this.figurinhasParaOBau() });
    update((save) => {
      save.baus -= 1;
      aplicarPremio(save, premio);
    });
    this.save = getSave();
    this.ui.setWallet(this.wallet, premio.tipo === 'chaves');
    // Figurinha que fecha uma coleção dá as chaves dela também.
    const chavesDaColecao = premio.tipo === 'figurinha' ? this.premiarColecao(FIGURINHA[premio.id], true) : 0;
    if (chavesDaColecao) this.ui.toast(this.fraseDeColecaoCompleta(FIGURINHA[premio.id], chavesDaColecao));
    const { modelo, nome } = this.descreverPremio(premio);
    this.montarBau(modelo, nome);
    sfx.power();

    const restam = this.save.baus || 0;
    this.ui.showOverlay({
      title: t('🌈 Baú arco-íris!'),
      html: `<p class="bau-premio-nome">${nome}</p>`,
      buttons: [
        ...(restam ? [{ label: t('🌈 Outro baú ({n})', { n: restam }), huge: true, arcoiris: true, onClick: () => this.abrirBau() }] : []),
        ...(premio.tipo === 'enfeite' ? [{ label: t('🎀 Ver os enfeites'), huge: !restam, onClick: () => this.showEnfeites() }] : []),
        ...(premio.tipo === 'poder' ? [{ label: t('⬆️ Ver os poderes'), huge: !restam, onClick: () => this.showPowerShop() }] : []),
        ...(premio.tipo === 'figurinha' ? [{ label: t('📒 Ver o álbum'), huge: !restam, onClick: () => this.showAlbum() }] : []),
        { label: t('🏠 Início'), secondary: true, onClick: () => this.showHome() },
      ],
      back: () => this.showMissao(),
    });
  }

  // O modelo 3D e a frase de cada prêmio.
  descreverPremio(premio) {
    if (premio.tipo === 'enfeite') {
      const enfeite = ENFEITE[premio.id];
      return {
        modelo: montarEnfeiteSozinho(premio.id),
        nome: t('{emoji} Ganhou: {nome}!', { emoji: enfeite.emoji, nome: enfeite.name }),
      };
    }
    if (premio.tipo === 'poder') {
      const poder = POWERUPS[premio.id];
      return {
        // Só o objeto do power-up, sem o halo e o brilho que ele tem na pista.
        modelo: createPowerup(premio.id).children[0],
        nome: t('{nome} subiu para o nível {n}!', { nome: poder.name, n: this.save.powerLevels?.[premio.id] ?? 1 }),
      };
    }
    if (premio.tipo === 'figurinha') {
      const figurinha = FIGURINHA[premio.id];
      return { modelo: createStickerCard(figurinha), nome: t('📒 Ganhou a figurinha: {nome}!', { nome: figurinha.name }) };
    }
    if (premio.tipo === 'chaves') {
      return { modelo: createKey(), nome: t('+{n} chaves mágicas!', { n: premio.quantos }) };
    }
    return { modelo: createHeart(), nome: t('+{n} corações para os enfeites!', { n: premio.quantos }) };
  }

  // Põe o baú no palco, com o prêmio escondido dentro dele.
  montarBau(modelo, nome) {
    this.tirarBau();
    const bau = createRainbowChest();
    bau.scale.setScalar(BAU.escala);
    colocarPremio(bau, modelo);
    this.scene.add(bau);
    this.bau = { modelo: bau, t: 0, nome };
  }

  tirarBau() {
    if (!this.bau) return;
    // Só a geometria do baú é dele; os materiais são do módulo, e o prêmio
    // (coração, chave, power-up) divide geometria com os itens da pista.
    const { modelo } = this.bau;
    this.scene.remove(modelo);
    modelo.userData.balanco.traverse((o) => { if (o.isMesh && o !== modelo.userData.luz) o.geometry.dispose(); });
    this.bau = null;
  }

  // A cena do baú, quadro a quadro (a abertura em si é animarAbertura, em
  // models/chest.js, a mesma da página de modelos). Saiu da tela do baú,
  // ele sai do palco.
  animarBau(dt) {
    if (!this.bau) return;
    if (this.screen !== 'bau') { this.tirarBau(); return; }
    const b = this.bau;
    const antes = b.t;
    b.t += dt;
    const x = this.player.x;
    b.modelo.position.set(x, 0, 0);
    b.modelo.rotation.y = Math.sin(this.elapsed * 0.8) * 0.25 - 0.15;
    if (animarAbertura(b.modelo, b.t, this.elapsed, antes)) {
      const topo = new THREE.Vector3(x, b.modelo.userData.altura * BAU.escala + 0.3, 0);
      this.world.burst(topo, 0xffd166);
      this.world.burst(topo, COLORS.heart);
      sfx.win();
      speak(b.nome);
    }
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
    this.powers = { shield: this.character.startShield ?? 0, magnet: 0, boost: 0, flash: 0 };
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
            <span class="perfil-chip-nome">${perfil.name ? escapeHtml(perfil.name) : t('Amiguinho')}</span>
            <span class="perfil-chip-trocar">🔀</span>
          </button>` : ''}
          <div class="lobby-logo" role="img" aria-label="UnicornRush">
            <span class="lobby-logo-uni" aria-hidden="true">${letras}</span>
            <span class="lobby-logo-rush" aria-hidden="true">Rush</span>
          </div>
          <div class="lobby-rail esq">
            ${bolha('story', '📖', t('A história'), `historia${this.storyEndNew ? ' nova' : ''}`, this.storyEndNew ? '✨' : '')}
            ${bolha('powers', '⬆️', t('Poderes'), 'poderes')}
            ${bolha('enfeites', '🎀', t('Enfeites'), 'mini enfeites')}
            ${bolha('album', '📒', t('Álbum'), 'mini album')}
          </div>
          <div class="lobby-palco">
            ${brilhos}
            <h1 class="lobby-fala">${t('Vamos correr?')}</h1>
          </div>
          <div class="lobby-rail dir">
            ${bolha('pintar', '🎨', t('Pintar'), 'pintar')}
            ${this.bolhaDaMissao(bolha)}
            ${bolha('stats', '📊', t('Estatísticas'), 'mini')}
            ${bolha('about', 'ℹ️', t('Sobre'), 'mini')}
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
      if (qual === 'powers') return this.showPowerShop();
      if (qual === 'enfeites') return this.showEnfeites();
      if (qual === 'album') return this.showAlbum();
      if (qual === 'pintar') return this.showPinturaModos();
      if (qual === 'missao') return this.showMissao();
      if (qual === 'about') return this.showAbout();
      if (qual === 'update') return this.applyUpdate();
      if (qual === 'perfil') return this.showProfileSwitcher();
      return this.showModePicker();
    });

    // Se a versão nova chegou no meio de uma corrida, o convite esperou até
    // aqui: só se oferece troca com o jogo parado no menu.
    this.maybeOfferUpdate();
  }

  // Versão nova esperando: vale a pena interromper para perguntar?
  //
  // Só no menu — nunca no meio de uma corrida, nem por cima de uma escolha
  // de unicórnio —, e só uma vez por versão: quem disse "agora não" não é
  // perguntado de novo pela mesma, nem depois de fechar e abrir o jogo. O
  // botão 🔄 do menu continua ali para quem mudar de ideia.
  maybeOfferUpdate() {
    if (!hasUpdate() || this.screen !== 'home') return false;
    const versao = updateVersion();
    // Ainda não sabemos qual versão é (a resposta do worker vem por
    // mensagem). Quando chegar, o `onUpdate` chama isto de novo.
    if (!versao || this.save.updateIgnorada === versao) return false;
    this.showUpdateOffer(versao);
    return true;
  }

  showUpdateOffer(versao) {
    this.state = STATE.READY;
    this.screen = 'update';
    this.ui.showPause(false);
    this.ui.showOverlay({
      title: t('✨ Chegou versão nova!'),
      text: t('O jogo recarrega num instante e volta para cá. Nada do que você juntou se perde.'),
      buttons: [
        { label: t('🔄 Atualizar agora'), huge: true, onClick: () => this.applyUpdate() },
        {
          label: t('Agora não'),
          secondary: true,
          onClick: () => {
            update((save) => { save.updateIgnorada = versao; });
            this.save = getSave();
            this.showHome();
          },
        },
      ],
    });
  }

  // O botão grande: joga já, com o que estiver escolhido. No modo Fases
  // escolher a fase é parte da brincadeira, então abre a grade.
  playNow() {
    if (this.mode.id === 'levels') return this.showLevels();
    return this.start(this.mode.id);
  }

  // As três brincadeiras, em figuras: cada card mostra como é a pista, e a
  // velocidade do Desafio sai no próprio card, sem abrir outra tela.
  showModePicker() {
    this.state = STATE.READY;
    this.screen = 'mode';
    this.ui.showPause(false);
    this.reset();

    const { unlocked, done } = this.trackLevels();
    // Mini-mapa das fases da pista escolhida: cheio = feita, contornada =
    // aberta, apagada = ainda não.
    const mapa = Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const numero = i + 1;
      const estado = done[numero] ? 'done' : numero <= unlocked ? 'open' : 'locked';
      return `<i class="map-dot ${estado}"></i>`;
    }).join('');

    const vitrine = {
      baby: '<span class="mode-strip">💗 ✨ 💗 ✨</span>',
      levels: `<span class="mode-strip">${mapa}</span>`,
      adventure: '<span class="mode-strip">🌵 💗 🪨 ⭐</span>',
    };
    const legenda = {
      baby: t('sem nada no caminho'),
      levels: t('{pista}: {feitas} de {total} fases',
        { pista: this.track.name, feitas: unlocked, total: LEVEL_COUNT }),
      adventure: t('com coisas no caminho e 3 vidas'),
    };

    const cards = Object.values(MODES).map((m) => {
      const escolhido = m.id === this.mode.id;
      const card = `<button class="mode-card${escolhido ? ' escolhido' : ''}"`
        + ` data-pick="modo:${m.id}" aria-pressed="${escolhido}">`
        + `<span class="mode-emoji">${m.emoji}</span>`
        + `<span class="mode-body">`
        + `<span class="mode-name">${m.name}</span>`
        + `${vitrine[m.id] || ''}`
        + `<span class="mode-hint">${legenda[m.id] || m.tagline}</span>`
        + `</span></button>`;
      // A velocidade abre dentro do próprio card escolhido — uma tela a menos.
      if (!m.difficulties || !escolhido) return card;
      const bolhas = DIFFICULTY_LIST.map((nivel) => (
        `<button class="speed${nivel.id === this.difficulty.id ? ' escolhido' : ''}"`
        + ` data-pick="vel:${nivel.id}" aria-pressed="${nivel.id === this.difficulty.id}">`
        + `<b>${nivel.emoji}</b>${t(nivel.name)}</button>`
      )).join('');
      return `${card}<div class="speeds">${bolhas}</div>`;
    }).join('');

    this.ui.showOverlay({
      hint: true,
      title: t('Como vamos brincar?'),
      html: `<div class="mode-list">${cards}</div>`,
      buttons: [{ label: t('▶️ JOGAR'), huge: true, arcoiris: true, onClick: () => this.playNow() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((valor) => {
      const [tipo, id] = valor.split(':');
      return tipo === 'vel' ? this.pickDifficulty(id) : this.pickMode(id);
    });
  }

  pickMode(id) {
    const modo = MODES[id];
    if (!modo) return;
    if (modo.id === this.mode.id) { sfx.tap(); return; }
    this.mode = modo;
    update((save) => { save.choices.mode = modo.id; });
    sfx.pick();
    speak(modo.name);
    this.showModePicker();
  }

  pickDifficulty(id) {
    const nivel = DIFFICULTIES[id];
    if (!nivel || nivel.id === this.difficulty.id) return;
    this.difficulty = nivel;
    update((save) => { save.choices.difficulty = nivel.id; });
    sfx.pick();
    speak(t(nivel.name));
    this.showModePicker();
  }

  // Cantinho dos adultos: o que é de configuração sai da pilha de botões da
  // criança e fica atrás de um toque longo no 👑.
  // O cantinho dos adultos: idioma, voz, instalar — e as duas ferramentas
  // perigosas, o modo teste e o apagar tudo.
  //
  // Elas moravam na tela de estatísticas, que é uma tela de olhar: a criança
  // entra ali para ver quantas corridas fez, e encontrava, na mesma fileira
  // de botões, um que apaga o progresso inteiro. Aqui atrás do toque longo na
  // coroa, ninguém chega sem querer.
  showGrownUps({ confirmandoApagar = false } = {}) {
    this.state = STATE.READY;
    this.screen = 'grown';
    this.ui.showPause(false);

    // Uma lista de ajustes, e não sete botões-pílula.
    //
    // Com um botão grande para cada coisa, a fileira passava da tela do
    // celular e os últimos ficavam cortados. Fazer a fileira rolar resolvia
    // o alcance mas não o problema: ajuste cortado parece defeito, e quem
    // abre esta tela quer ver **tudo o que dá para mexer** de uma vez.
    //
    // Linha compacta é também o que esta tela é: aqui não se joga, se
    // configura — e quem configura é um adulto, com o dedo de adulto. Os
    // botões grandes ficam onde há decisão de criança.
    const linhas = [
      canSpeak() && {
        id: 'voz',
        icone: speechOn() ? '🔊' : '🔈',
        nome: t('Voz'),
        valor: speechOn() ? t('ligada') : t('desligada'),
      },
      // Trocar a voz só faz sentido com ela ligada e com mais de uma
      // instalada — em aparelho que só tem uma, não há o que oferecer.
      canSpeak() && speechOn() && vozesDoIdioma().length > 1 && {
        id: 'trocar-voz', icone: '🗣️', nome: t('Trocar a voz'), valor: nomeDaVoz(),
      },
      // O idioma mora aqui, e não no menu: é escolha de quem instala o jogo,
      // feita uma vez. No menu da criança era um botão que trocava o jogo
      // inteiro de língua com um toque sem querer.
      {
        id: 'idioma',
        icone: idiomaInfo().bandeira,
        nome: t('Idioma'),
        valor: idiomaInfo().nome,
      },
      canInstall() && { id: 'instalar', icone: '📲', nome: t('Instalar'), valor: '' },
      {
        id: 'teste',
        icone: '🧪',
        nome: t('Modo teste'),
        valor: isTestMode() ? t('ligado') : t('desligado'),
        aviso: isTestMode(),
      },
      confirmandoApagar
        ? { id: 'apagar-mesmo', icone: '⚠️', nome: t('Apagar mesmo?'), valor: t('toque de novo'), aviso: true }
        : { id: 'apagar', icone: '🧹', nome: t('Recomeçar do zero'), valor: '' },
      { id: 'apagar-perfil', icone: '🗑️', nome: t('Apagar perfil'), valor: '' },
    ].filter(Boolean);

    const html = `<div class="ajustes">${linhas.map((l) => `
      <button class="ajuste${l.aviso ? ' aviso' : ''}" data-pick="${l.id}">
        <span class="ajuste-icone">${l.icone}</span>
        <span class="ajuste-nome">${l.nome}</span>
        <span class="ajuste-valor">${l.valor}</span>
      </button>`).join('')}</div>`;

    this.ui.showOverlay({
      title: t('👑 Dos adultos'),
      html,
      buttons: [{ label: t('⬅️ Voltar ao jogo'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });

    this.ui.bindExtra((qual) => {
      sfx.tap();
      if (qual === 'voz') return this.toggleSpeech();
      if (qual === 'trocar-voz') return this.showVoicePicker();
      if (qual === 'idioma') return this.showLanguagePicker({ voltarPara: 'grown' });
      if (qual === 'instalar') return this.installApp();
      if (qual === 'teste') return this.toggleTestMode();
      if (qual === 'apagar-perfil') return this.showDeleteProfile();
      if (qual === 'apagar') return this.showGrownUps({ confirmandoApagar: true });
      if (qual === 'apagar-mesmo') {
        resetSave();
        this.mode = MODES[this.save.choices.mode] || MODES[DEFAULT_MODE];
        this.character = CHARACTERS[this.save.choices.character];
        this.track = TRACKS[this.save.choices.track];
        this.buildWorld();
        this.buildCharacter();
        return this.showGrownUps();
      }
      return undefined;
    });
  }

  // Apagar um perfil — dos adultos, nunca da criança: é a única ação do
  // jogo que perde progresso para sempre, sem volta. Cada perfil pede dois
  // toques, o mesmo jeito de "Recomeçar do zero" (ver showGrownUps): tocar
  // de novo no mesmo perfil confirma; tocar em outro só troca qual está
  // armado, sem apagar nada ainda.
  showDeleteProfile({ confirmandoId = null } = {}) {
    this.state = STATE.READY;
    this.screen = 'apagar-perfil';
    this.ui.showPause(false);

    const perfis = listProfiles();
    const linhas = perfis.map((p) => {
      const armado = confirmandoId === p.id;
      return {
        id: p.id,
        icone: armado ? '⚠️' : p.avatar,
        nome: p.name ? escapeHtml(p.name) : t('Amiguinho'),
        valor: armado ? t('toque de novo') : t('apagar'),
        aviso: armado,
      };
    });

    const html = `<div class="ajustes">${linhas.map((l) => `
      <button class="ajuste${l.aviso ? ' aviso' : ''}" data-pick="${l.id}">
        <span class="ajuste-icone">${l.icone}</span>
        <span class="ajuste-nome">${l.nome}</span>
        <span class="ajuste-valor">${l.valor}</span>
      </button>`).join('')}</div>`;

    this.ui.showOverlay({
      title: t('🗑️ Apagar perfil'),
      text: t('Apaga o progresso todo desse perfil para sempre — não tem como desfazer.'),
      html,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showGrownUps() }],
      back: () => this.showGrownUps(),
    });

    this.ui.bindExtra((qual) => {
      sfx.tap();
      if (qual !== confirmandoId) return this.showDeleteProfile({ confirmandoId: qual });
      deleteProfile(qual);
      // Apagar troca (ou zera) quem está ativo — o mesmo motivo de
      // `switchProfile` pedir recarregamento de verdade, em storage.js.
      location.reload();
    });
  }

  // Escolher a voz, no cantinho dos adultos.
  //
  // A voz padrão de português costuma ser a pior instalada, e quase todo
  // aparelho tem mais de uma. A lista vem já ordenada pelo speech.js — a
  // primeira é a melhor aposta —, e tocar em qualquer uma a experimenta na
  // hora, com o nome do unicórnio escolhido: é ouvindo que se decide.
  showVoicePicker() {
    this.state = STATE.READY;
    this.screen = 'voz';
    this.ui.showPause(false);

    const lista = vozesDoIdioma();
    const atual = nomeDaVoz();
    const linhas = lista.map((v, i) => `
      <button class="voz-item${v.name === atual ? ' escolhida' : ''}" data-pick="${i}">
        <span class="voz-nome">${v.name}</span>
        <span class="voz-marca">${v.name === atual ? '✅' : (i === 0 ? '⭐' : '')}</span>
      </button>`).join('');

    this.ui.showOverlay({
      picker: true,
      title: t('🗣️ Trocar a voz'),
      html: `<div class="voz-lista">${linhas}</div>`
        + `<p class="viewer-dica">${t('toque numa voz para ouvir')}</p>`,
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showGrownUps() }],
      back: () => this.showGrownUps(),
    });

    this.ui.bindExtra((qual) => {
      const v = lista[Number(qual)];
      if (!v) return;
      sfx.tap();
      const nome = escolherVoz(v.name);
      update((save) => {
        save.vozes = { ...(save.vozes || {}), [idiomaInfo().fala]: nome };
      });
      this.save = getSave();
      // A amostra é o unicórnio escolhido: é a frase que a criança mais vai
      // ouvir, então é por ela que a voz tem de ser julgada.
      speak(falaApresentacao(this.character));
      this.showVoicePicker();
    });
  }

  toggleSpeech() {
    const ligado = setSpeech(!speechOn());
    update((save) => { save.speech = ligado; });
    if (ligado) speak(falaLigou());
    this.showGrownUps();
  }

  // A grade das duas escolhas, montada do mesmo jeito: o que é seu, o que
  // está à venda (desbotado, com cadeado e preço) e um espaço vazio para
  // cada item que ainda não foi criado — a criança vê que tem mais vindo.
  gridHtml(kind) {
    const loja = this.shopOf(kind);
    const retratos = loja.retratos();
    const atualId = loja.atual().id;

    const cartoes = loja.lista.map((item) => {
      const escolhido = item.id === atualId;
      const meu = this.isOwned(kind, item.id);
      const classes = ['cast-card', escolhido ? 'escolhido' : '', meu ? '' : 'trancado']
        .filter(Boolean).join(' ');
      // No trancado o preço ocupa o lugar do nome: é a informação que
      // importa nele, e o retrato continua à vista para dar vontade.
      const rodape = meu
        ? `${item.emoji} ${item.name}`
        // O que se conquista não mostra preço: mostra o troféu, senão
        // pareceria de graça (preço zero) para quem olha a grade.
        : item.earned
          ? '<span class="cast-price conquista">🏆</span>'
          : `<span class="cast-price">🔑 ${loja.preco(item)}</span>`;
      // Na grade de pistas, o ⚡ marca as que o unicórnio escolhido corre
      // mais rápido — inclusive nas trancadas, porque isso ajuda a decidir
      // qual comprar.
      const raio = kind === 'track' && isFastOn(this.character, item.id)
        ? `<span class="cast-fast" title="${this.character.name} corre mais rápido aqui">⚡</span>`
        : '';
      // Quem se conquista aparece como sombra: o Eco é invisível na
      // história, e a grade não pode entregar quem ele é antes da hora.
      const sombra = !meu && item.earned ? ' sombra' : '';
      return `<button class="${classes}" data-pick="${item.id}" aria-pressed="${escolhido}">`
        + `<img class="cast-face${sombra}" src="${retratos[item.id]}" alt="" />`
        + `${meu ? '' : '<span class="cast-lock">🔒</span>'}`
        + raio
        + `<span class="cast-name">${rodape}</span></button>`;
    });

    for (let i = loja.lista.length; i < loja.slots; i++) {
      cartoes.push(`<button class="cast-card vazio" data-pick="vazio" aria-label="${t('ainda não existe')}">`
        + '<span class="cast-soon">?</span>'
        + `<span class="cast-name">${t('em breve')}</span></button>`);
    }

    // O tipo vai na classe: no estilo do lobby a figurinha do unicórnio é
    // rosa e a da pista é azul, as mesmas cores das figurinhas da tela inicial.
    return `<div class="cast-grid ${kind}">${cartoes.join('')}</div>`;
  }

  // Um toque na grade abre a ficha — a mesma para quem já é seu e para quem
  // está à venda. Só o espaço vazio responde ali mesmo, porque não tem ficha
  // para abrir (e toque que não faz nada parece defeito).
  pickItem(kind, id, tile) {
    if (id === 'vazio') {
      sfx.deny();
      this.ui.shakeElement(tile);
      this.ui.toast(t('Esse ainda está sendo feito ✨'));
      return;
    }
    sfx.tap();
    // Onde a grade estava: quem fecha a ficha volta para a mesma fileira.
    this.gridScroll = this.ui.extraScroll();
    this.showItemSheet(kind, id);
  }

  // A linha abaixo do título, na grade de pistas: diz de quem é o ⚡ que
  // aparece nos cantinhos das miniaturas. A grade de unicórnios não tem
  // legenda — quem quiser saber quem é cada um abre a ficha dele.
  trackLegend() {
    return this.character.fast?.length
      ? t('⚡ {nome} corre mais rápido nas pistas marcadas', { nome: this.character.name })
      : this.track.tagline;
  }

  // Escolher unicórnio: uma tela só, com todos à vista. Tocar num retrato já
  // troca o modelo 3D atrás do cartão — sem ficha no meio do caminho e sem
  // confirmar: a escolha é a própria resposta.
  showCharacterPicker() {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'character';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);

    this.ui.showOverlay({
      picker: true,
      hint: true,
      title: t('Quem vai correr?'),
      html: this.gridHtml('character'),
      scroll: this.gridScrollOrNull(),
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id, tile) => this.pickItem('character', id, tile));
  }

  // A ficha de um unicórnio ou de uma pista. É a mesma tela nos dois casos —
  // o que muda é o botão embaixo:
  //
  //   já é seu ............ ✅ Escolher esse
  //   à venda, tem chaves .. 🔑 Trocar N chaves
  //   à venda, faltam ...... 🗺️ Buscar chaves (leva para onde elas nascem)
  //
  // É um momento, não um menu: retrato grande, a historinha inteira e um só
  // botão — que é onde a criança lê quem é aquele antes de escolher.
  showItemSheet(kind, id) {
    this.fecharViewer();
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    if (!item) return loja.voltar();

    this.state = STATE.READY;
    this.screen = 'sheet';
    this.ui.showPause(false);

    const meu = this.isOwned(kind, id);
    // Enquanto não for conquistado, ele é um mistério: nem nome, nem
    // história, nem poder, nem as pistas dele. É o que a história pede — na
    // página do livro ninguém sabe quem mora na torre.
    const oculto = !meu && !!item.earned;
    // Quem o palco mostra enquanto a ficha está aberta (ver atualizarProvador).
    this.fichaAberta = { kind, id, oculto };
    const preco = loja.preco(item);
    const tenho = this.wallet;
    const falta = preco - tenho;
    this.ui.setWallet(tenho, !meu);
    if (!oculto) speak(item.name);

    // Quem se conquista não tem botão de compra: tem o que falta fazer.
    const botao = !meu && item.earned
      ? {
        label: t('🏆 Liberte todos os amigos'),
        hint: t(this.missingFriends === 1
          ? 'falta 1 unicórnio para descobrir quem é'
          : 'faltam {n} unicórnios para descobrir quem é', { n: this.missingFriends }),
        huge: true,
        onClick: () => loja.voltar(),
      }
      : meu
      ? {
        label: t('✅ Escolher esse'),
        hint: item.id === loja.atual().id ? t('já é o escolhido') : loja.chamada(item),
        huge: true,
        onClick: () => { loja.aplicar(id); loja.voltar(); },
      }
      : falta > 0
        ? {
          label: t('🗺️ Buscar chaves'),
          hint: t(falta === 1
            ? 'ainda falta {n} · as chaves aparecem nas Fases'
            : 'ainda faltam {n} · as chaves aparecem nas Fases', { n: falta }),
          huge: true,
          onClick: () => this.goFindKeys(),
        }
        : {
          label: t('🔑 Trocar {preco} chaves', { preco }),
          hint: loja.chamada(item),
          huge: true,
          onClick: () => this.buyItem(kind, id),
        };

    // A característica especial dele. É o que responde "por que escolher
    // este?", então vem antes das pistas rápidas, que são o complemento.
    const poder = !oculto && kind === 'character' && item.power
      ? `<b>✨ ${item.power}</b>`
      : '';

    // As pistas em que ele corre mais rápido: é o que diferencia um
    // unicórnio do outro além da cor, então aparece na ficha.
    // (O parâmetro se chamava `t` e sombreava a função de tradução — foi por
    // isso que esta frase ficou em português no jogo em inglês.)
    // Na ficha da pista, o contrário: quem corre mais rápido **nela**. É a
    // mesma informação vista do outro lado, e é o que responde "por que
    // comprar esta?" — sem ela a pista era só uma paisagem.
    //
    // O Eco fica de fora enquanto for mistério: ele corre rápido na Bruma e
    // no Vilarejo, e o nome dele ali entregaria que existe um 22º.
    const possui = (c) => this.isOwned('character', c.id);
    const rapidasDaPista = kind === 'track' ? rapidasDaPistaHtml(item, possui) : '';

    const rapidas = !oculto && kind === 'character' ? rapidasDoUnicornio(item) : '';

    // O preço só aparece em quem ainda não é seu; na pista, o lugar dele é a
    // música, que é o outro jeito de reconhecer o cenário.
    const rodape = meu
      ? (kind === 'track' ? `<p class="shop-note">🎵 ${music.themeName(item.id)}</p>` : '')
      : item.earned
        ? `<p class="shop-price falta">${t('Ele não se compra: aparece quando <b>todos os amigos estiverem livres</b>')}</p>`
        : `<p class="shop-price${falta > 0 ? ' falta' : ''}">`
          + `${t('Custa <b>🔑 {preco}</b> · você tem <b>🔑 {tenho}</b>', { preco, tenho })}</p>`;

    // Ver de perto e girar: uma etiquetinha no canto do retrato, e não um
    // botão na fileira de baixo — ali embaixo mora a decisão da tela
    // (comprar, escolher, buscar chaves), e um segundo botão grande do lado
    // disputaria com ela. Não aparece para o mistério: o Eco não pode ser
    // examinado antes de ser encontrado.
    const ver3d = kind === 'character' && !oculto
      ? `<button class="ver3d" data-pick="ver3d" title="${t('Ver em 3D')}">🧊 3D</button>`
      : '';

    // Ouvir, para quem ainda não lê. Dois botões, porque são duas coisas
    // diferentes: quem é ele (a história) e o que ele faz (o poder e as
    // pistas). Quem já sabe a história e quer só saber o poder não precisa
    // ouvir tudo de novo.
    //
    // Só aparecem com a voz ligada — sem ela o botão não faria nada, e um
    // botão que não faz nada é pior que nenhum.
    //
    // As falas são montadas em falas.js (é lá também que saem os emoji e o
    // HTML).
    const falaHistoria = montarFalaHistoria(kind, item, oculto);
    const falaPoder = montarFalaPoder(kind, item, oculto, possui);

    const botaoOuvir = (qual) => `<button class="ouvir" data-pick="${qual}" title="${t('Ouvir')}">🔊</button>`;
    const ouvir = speechOn() ? botaoOuvir('ouvir') : '';
    const ouvirPoder = speechOn() && falaPoder ? botaoOuvir('ouvir-poder') : '';

    this.ui.showOverlay({
      picker: true,
      title: oculto ? '❓ ???' : `${item.emoji} ${item.name}`,
      html: `
        <div class="shop">
          <span class="shop-retrato">
            <img class="shop-face${oculto ? ' sombra' : ''}" src="${loja.retratos()[item.id]}" alt="" />
            ${ver3d}
          </span>
          ${!oculto && loja.subtitulo(item) ? `<p class="shop-title">${loja.subtitulo(item)}</p>` : ''}
          <p class="shop-story">${ouvir}${oculto
            ? t('Ninguém sabe quem é. Dizem que alguém espera na torre da neblina, e que só aparece no dia em que o último amigo sair de trás da porta dele.')
            : loja.descricao(item)}</p>
          ${poder ? `<p class="shop-power">${ouvirPoder}${poder}</p>` : ''}
          ${rapidas || rapidasDaPista
            ? `<p class="shop-fast">${poder ? '' : ouvirPoder}${rapidas || rapidasDaPista}</p>`
            : ''}
          ${rodape}
        </div>
      `,
      buttons: [botao],
      back: () => loja.voltar(),
    });

    this.ui.bindExtra((qual) => {
      if (qual === 'ver3d') { sfx.tap(); this.showItemViewer(kind, id); }
      if (qual === 'ouvir') { sfx.tap(); speak(falaHistoria); }
      if (qual === 'ouvir-poder') { sfx.tap(); speak(falaPoder); }
    });
  }

  // O unicórnio de perto, girando com o dedo.
  //
  // O retrato da ficha é sempre o mesmo perfil; aqui dá para ver o outro
  // lado da crina, a marca da anca e as asas por trás.
  showItemViewer(kind, id) {
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    if (!item || kind !== 'character') return this.showItemSheet(kind, id);

    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'viewer';
    this.ui.showPause(false);

    const voltar = () => this.showItemSheet(kind, id);

    this.ui.showOverlay({
      picker: true,
      title: `${item.emoji} ${item.name}`,
      html: '<div class="viewer-vaga"></div>'
        + `<p class="viewer-dica">${t('gire com o dedo ou o mouse')}</p>`,
      buttons: [{ label: t('⬅️ Voltar'), huge: true, onClick: voltar }],
      back: voltar,
    });

    // A tela 3D não cabe no `html` do cartão (é um <canvas> vivo, não texto),
    // então entra depois, na vaga deixada acima.
    const vaga = document.querySelector('#overlay-extra .viewer-vaga');
    if (!vaga) return;
    this.viewer = createViewer3d(item, {
      altura: Math.max(200, Math.min(340, Math.round(innerHeight * 0.4))),
    });
    vaga.appendChild(this.viewer.dom);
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
    return CHARACTER_LIST.filter((c) => !c.earned && !this.isOwned('character', c.id)).length;
  }

  // Faltou chave: em vez de um beco sem saída, leva direto para onde elas
  // nascem.
  goFindKeys() {
    this.mode = MODES.levels;
    update((save) => { save.choices.mode = 'levels'; });
    this.showLevels();
  }

  buyItem(kind, id) {
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    const preco = loja.preco(item);
    // Guardado *antes* da compra: é o que diz se foi esta que libertou o
    // último amigo.
    const faltavaAlguem = !this.storyEndUnlocked;
    // Confere de novo na hora de debitar: a tela pode ter ficado aberta.
    if (!item || this.isOwned(kind, id) || this.wallet < preco) {
      sfx.deny();
      return this.showItemSheet(kind, id);
    }

    update((save) => {
      save.stats.keys = (save.stats.keys || 0) - preco;
      save.shop[loja.guardados] = [...(save.shop[loja.guardados] || []), id];
    });
    this.ui.setWallet(this.wallet, true);

    // Festa: o que foi comprado já entra em cena, atrás do portal que abre.
    loja.aplicar(id);
    this.world.burst(this.unicorn.position.clone().setY(1.6), COLORS.star);
    // Esta compra fechou o elenco? Então a história ganhou o fim, e ele se
    // conta sozinho: o livro abre na página nova assim que o portal deste
    // fechar, e o Eco aparece quando o livro fechar.
    const fechouOElenco = faltavaAlguem && this.storyEndUnlocked;

    this.revealUnlock(kind, item, () => {
      this.ui.toast(`${item.emoji} ${falaEhSua(item, kind)}`);
      if (!fechouOElenco) return loja.voltar();
      this.aposLivro = () => this.revealEco();
      return this.showStory(this.storyBook.length - STORY_END.length);
    });
  }

  // O Eco chegando: o mesmo portal das outras conquistas, mas com confete —
  // é o último unicórnio do jogo, e o fim da história.
  revealEco() {
    const eco = CHARACTER_LIST.find((c) => c.earned);
    if (!eco) return this.showHome();
    // Já escolhido antes de o portal abrir: quando ele fechar, é o Eco que
    // está na pista.
    this.setCharacter(eco.id);
    this.ui.confetti();
    return this.revealUnlock('character', eco, () => {
      this.ui.toast(`${eco.emoji} ${t('{nome} veio correr com você!', { nome: eco.name })}`);
      this.showHome();
    });
  }

  // O portal se abrindo.
  //
  // Trocar chaves por um unicórnio ou uma pista é a maior conquista do jogo
  // — custa dezenas de corridas —, e antes disso era só um aviso passando na
  // tela. Agora é o portal do livro da história (a página "O segredo do
  // arco-íris") abrindo de verdade: o cadeado cede, as portas giram e lá
  // dentro está quem estava trancado, saindo do escuro para a cor.
  //
  // O desenho é todo CSS por cima do retrato que a grade já usa (ver
  // #reveal no style.css); aqui só se monta o quadro e se marca o tempo.
  revealUnlock(kind, item, aoFim) {
    const loja = this.shopOf(kind);
    const camada = document.getElementById('reveal');
    if (!camada) return aoFim();

    this.screen = 'reveal';
    this.ui.hideOverlay();

    // As faíscas saem do meio para fora, uma por direção.
    const faiscas = Array.from({ length: 10 }, (_, i) => {
      const angulo = (Math.PI * 2 * i) / 10 + 0.3;
      const raio = 120 + (i % 3) * 34;
      const atraso = 1.35 + (i % 5) * 0.05;
      return `<img class="portal-faisca" src="${iconUrl('✨')}" alt="" aria-hidden="true"`
        + ` style="--fx:${(Math.cos(angulo) * raio).toFixed(0)}px;`
        + `--fy:${(Math.sin(angulo) * raio).toFixed(0)}px;animation-delay:${atraso}s" />`;
    }).join('');

    camada.innerHTML = `
      <div class="portal">
        <div class="portal-arco"></div>
        <div class="portal-vao">
          <img class="portal-retrato${kind === 'track' ? ' lugar' : ''}" src="${loja.retratos()[item.id]}" alt="" />
          <div class="portal-luz"></div>
          <div class="portal-porta esq"></div>
          <div class="portal-porta dir"></div>
        </div>
        <div class="portal-selo">${withIcons(item.emoji)}</div>
        <svg class="portal-cadeado" viewBox="0 0 60 76" aria-hidden="true">
          <path class="cadeado-haste" d="M18 34 V22 a12 12 0 0 1 24 0 v12"
                fill="none" stroke="#e9a81c" stroke-width="8" stroke-linecap="round"/>
          <rect x="6" y="32" width="48" height="40" rx="9" fill="#ffd166" stroke="#c98f10" stroke-width="2.5"/>
          <circle cx="30" cy="48" r="6" fill="#a8760c"/>
          <path d="M30 52 l-3.5 12 h7 Z" fill="#a8760c"/>
        </svg>
        ${faiscas}
      </div>
      <p class="portal-nome">${withIcons(item.name)}<small>${loja.chamada(item)}</small></p>
    `;
    camada.hidden = false;
    camada.classList.remove('saindo');

    // O som acompanha o desenho: a chave girando quando o cadeado cede, a
    // fanfarra quando o retrato aparece.
    const chave = setTimeout(() => sfx.key(), 800);      // o cadeado cede
    const fanfarra = setTimeout(() => sfx.win(), 1450);   // o retrato aparece
    const fala = setTimeout(() => speak(falaEhSua(item, kind)), 2100);

    // Sai sozinho, ou no primeiro toque de quem já viu (e vai ver de novo a
    // cada compra — impaciência aqui é justa).
    let fechado = false;
    const fechar = () => {
      if (fechado) return;
      fechado = true;
      clearTimeout(chave);
      clearTimeout(fanfarra);
      clearTimeout(fala);
      clearTimeout(sozinho);
      camada.removeEventListener('click', fechar);
      removeEventListener('keydown', fechar);
      camada.classList.add('saindo');
      setTimeout(() => {
        camada.hidden = true;
        camada.innerHTML = '';
        camada.classList.remove('saindo');
        aoFim();
      }, 350);
    };
    const sozinho = setTimeout(fechar, REVEAL_TIME);
    // Um respiro antes de aceitar toque: senão o dedo que apertou "Trocar"
    // fecha o portal antes de ele abrir.
    setTimeout(() => {
      camada.addEventListener('click', fechar);
      addEventListener('keydown', fechar);
    }, 500);
  }

  // Escolher pista: a mesma tela da escolha de unicórnio, com o mesmo gesto
  // e a mesma grade. Repetir o padrão importa: a criança aprende uma vez e
  // usa nas duas.
  showTrackPicker() {
    this.state = STATE.READY;
    // A vitória e o fim de jogo calam a música (`music.cut`); toda tela de
    // escolha a traz de volta. Se o tema já está tocando, não reinicia.
    music.play(this.track.id);
    music.setSparkle(false);    // fora da corrida não há poder valendo
    this.screen = 'track';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);

    this.ui.showOverlay({
      picker: true,
      hint: true,
      title: t('Por onde vamos?'),
      // A legenda vai no `text`, que fica acima da grade e fora da área que
      // rola: embaixo de 15 miniaturas ela nunca seria lida.
      text: this.trackLegend(),
      html: this.gridHtml('track'),
      scroll: this.gridScrollOrNull(),
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id, tile) => this.pickItem('track', id, tile));
  }

  // Instalação: no Android o próprio navegador abre o convite; no iPhone
  // mostramos o passo a passo, porque lá é manual.
  installApp() {
    if (needsManualInstall()) {
      this.ui.showOverlay({
        title: t('📲 Instalar no iPhone'),
        html: `
          <div class="about">
            <p class="about-text">${t('No iPhone a instalação é pelo Safari, em dois toques:')}</p>
            <ol class="install-steps">
              <li>${t('Toque em <b>Compartilhar</b> {icone} na barra de baixo', { icone: '<span aria-hidden="true">􀈂</span>' })}</li>
              <li>${t('Escolha <b>Adicionar à Tela de Início</b>')}</li>
            </ol>
            <p class="about-note">
              Depois disso o jogo abre em tela cheia, com o ícone próprio e
              funciona sem internet.
            </p>
          </div>
        `,
        buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showGrownUps() }],
      });
      return;
    }

    promptInstall().then(() => this.showGrownUps());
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
    // `!c.earned` evita a volta em círculo: o Eco é conquistado *por* esta
    // condição, então ele não pode fazer parte dela.
    return CHARACTER_LIST.filter((c) => !c.earned)
      .every((c) => this.isOwned('character', c.id));
  }

  // Ganhou o fim do livro e ainda não leu: o botão da tela inicial chama.
  get storyEndNew() {
    return this.storyEndUnlocked && !this.save.storyEndSeen;
  }

  get storyBook() {
    return storyPages(this.storyEndUnlocked);
  }

  // ---- O livro da história ---------------------------------------------
  //
  // Por que a Uni corre sozinha atrás de chaves? A resposta é uma história,
  // e ela é contada como livro infantil: uma figura grande em cima, duas ou
  // três frases embaixo, e a página vira com um botão do tamanho da mão de
  // uma criança.
  //
  // Aparece sozinha na primeira vez que o jogo abre, e depois fica no botão
  // 📖 da tela inicial — para reler quantas vezes quiser.

  showStory(pagina = 0) {
    this.state = STATE.READY;
    this.screen = 'story';
    const livro = this.storyBook;
    this.storyPage = Math.min(Math.max(0, pagina), livro.length - 1);
    const indice = this.storyPage;
    const folha = livro[indice];
    const ultima = indice === livro.length - 1;
    this.ui.showPause(false);
    // O livro tem a música dele — mais lenta e mais quieta que a da pista,
    // porque aqui se lê (ou se ouve ler). Volta a da pista ao fechar.
    music.play(music.STORY_THEME);

    // As bolinhas embaixo: quantas páginas o livro tem e em qual estamos.
    // Também são botões — dá para pular direto para uma página.
    const bolinhas = livro.map((p, i) => (
      `<button class="page-dot${i === indice ? ' agora' : ''}${i < indice ? ' lida' : ''}"`
      + ` data-pick="ir:${i}" aria-label="${t('Página {n}', { n: i + 1 })}"`
      + ` aria-current="${i === indice}"></button>`
    )).join('');

    this.ui.showOverlay({
      book: true,
      wide: true,
      html: `
        <div class="book">
          <div class="book-art"${ultima ? '' : ' data-pick="proxima"'}>
            <img class="book-img" src="${folha.image}" alt="" draggable="false" />
            ${ultima ? '' : `<button class="book-skip" data-pick="pular">${t('Pular')}</button>`}
          </div>
          <div class="book-page">
            <h2 class="book-title">${folha.title}</h2>
            <p class="book-text">${folha.text}</p>
          </div>
          <div class="book-nav">
            <button class="page-arrow" data-pick="anterior"
                    ${indice === 0 ? 'disabled' : ''} aria-label="Página anterior">⬅️</button>
            <span class="page-dots">${bolinhas}</span>
            <button class="page-arrow" data-pick="proxima"
                    ${ultima ? 'disabled' : ''} aria-label="Próxima página">➡️</button>
          </div>
        </div>
      `,
      buttons: [ultima
        ? { label: t('▶️ VAMOS!'), huge: true, onClick: () => this.closeStory() }
        : { label: t('Virar a página'), huge: true, onClick: () => this.turnPage(1) }],
      back: () => this.closeStory(),
    });
    this.ui.bindExtra((valor) => {
      if (valor === 'proxima') return this.turnPage(1);
      if (valor === 'anterior') return this.turnPage(-1);
      if (valor === 'pular') return this.skipStory();
      const [tipo, numero] = valor.split(':');
      if (tipo === 'ir') return this.goToPage(Number(numero));
      return undefined;
    });

    // Faltou o arquivo da ilustração (deploy pela metade, cache estragado)?
    // A página cai no desenho em SVG que mora no próprio story.js, em vez de
    // ficar um buraco no meio do livro.
    const figura = document.querySelector('.book-img');
    figura?.addEventListener('error', () => {
      const moldura = figura.closest('.book-art');
      figura.remove();
      moldura?.insertAdjacentHTML('afterbegin', folha.art());
    }, { once: true });

    // A próxima página já vai chegando: a virada fica instantânea, sem o
    // quadro em branco enquanto a imagem baixa.
    if (!ultima) new Image().src = livro[indice + 1].image;

    // Para quem ainda não lê: a voz do aparelho conta a página em voz alta.
    speak(falaPagina(folha));
  }

  turnPage(dir) {
    const proxima = this.storyPage + dir;
    // Bateu na capa ou na contracapa: chacoalha em vez de não fazer nada.
    if (proxima < 0 || proxima >= this.storyBook.length) {
      sfx.deny();
      this.ui.shakeElement(document.querySelector('.book'));
      return;
    }
    sfx.pick();
    this.showStory(proxima);
  }

  goToPage(numero) {
    if (numero === this.storyPage) { sfx.tap(); return; }
    sfx.pick();
    this.showStory(numero);
  }

  // "Pular": para o adulto que já conhece a história, ou para a criança que
  // só quer correr. Vale o mesmo que ler até o fim — a história não volta a
  // aparecer sozinha, e o botão 📖 continua ali para quem mudar de ideia.
  skipStory() {
    sfx.tap();
    this.closeStory();
  }

  // Fechar o livro é o que marca a história como contada: quem viu até aqui
  // não precisa vê-la de novo toda vez que abrir o jogo.
  closeStory() {
    // Fechar no meio de uma página não deixa a voz terminando sozinha por
    // cima da tela seguinte.
    stopSpeech();
    if (!this.save.storySeen) update((save) => { save.storySeen = true; });
    // Leu até a última página do livro completo: o 📖 para de piscar.
    if (this.storyEndUnlocked && this.storyPage >= this.storyBook.length - 1
        && !this.save.storyEndSeen) {
      update((save) => { save.storyEndSeen = true; });
    }
    music.play(this.track.id);      // fechou o livro, volta o tema da pista
    // Alguém combinou o que vem depois do livro (hoje: o portal do Eco,
    // quando a história acabou de ganhar o fim).
    if (this.aposLivro) {
      const seguir = this.aposLivro;
      this.aposLivro = null;
      return seguir();
    }

    // Na primeira vez de todas, entre a história e o menu, o convite para a
    // lição. Só aqui: quem reabre o livro pelo 📖 já conhece o jogo e não
    // precisa ser perguntado de novo.
    if (this.primeiraVez) {
      this.primeiraVez = false;
      return this.inviteTutorial();
    }
    return this.showHome();
  }

  // O convite para o modo Aprender, uma vez só, logo depois da história.
  // Duas saídas do mesmo tamanho de importância: quem quer aprender aprende,
  // quem já sabe vai jogar — ninguém fica preso numa aula que não pediu.
  inviteTutorial() {
    this.state = STATE.READY;
    this.screen = 'invite';
    this.ui.showPause(false);
    this.ui.showOverlay({
      title: t('Quer aprender a correr?'),
      text: t('A Uni mostra os comandos e os poderes numa corrida curtinha — e aqui ninguém perde vida.'),
      buttons: [
        { label: t('👆 Vamos aprender!'), huge: true, onClick: () => this.startTutorial() },
        { label: t('▶️ Já sei jogar'), onClick: () => this.showHome(), secondary: true },
      ],
    });
  }

  // A primeira tela do jogo. Na primeira vez de todas é a história; depois
  // é o menu de sempre.
  // Em que idioma vamos brincar?
  //
  // Aparece sozinha na primeira abertura, antes da história — a história é
  // a primeira coisa que a criança lê, e não dá para contá-la no idioma
  // errado. Depois disso mora no botão 🌍 do menu.
  //
  // Os dois botões são escritos **cada um no seu idioma**, com a bandeira:
  // é a única tela do jogo que não pode depender de o leitor entender o
  // idioma em que ela está.
  showLanguagePicker({ primeira = false, voltarPara = 'home' } = {}) {
    this.state = STATE.READY;
    this.screen = 'idioma';
    this.ui.showPause(false);

    const escolher = (id) => {
      const seguir = () => (primeira ? this.showVoiceInvite()
        : voltarPara === 'grown' ? this.showGrownUps() : this.showHome());
      // O mesmo idioma que já está na tela não precisa de cortina, mas
      // precisa ser guardado: na primeira abertura o jogo só está *usando*
      // o que o aparelho sugere (main.js não grava), e sem gravar aqui a
      // escolha nunca ia para o save — a tela de idioma voltava em toda
      // abertura para quem escolhia o idioma sugerido.
      if (id === idioma()) {
        update((save) => { save.idioma = id; });
        return seguir();
      }

      // Trocar de idioma "recarrega" o jogo.
      //
      // A tela de carregamento volta por um instante e o jogo reaparece no
      // idioma novo. Não é enfeite: a troca reescreve os nomes dos 22
      // unicórnios, das 15 pistas e todos os textos de uma vez, e sem uma
      // cortina por cima isso acontece à vista, item por item. Com ela, a
      // criança vê o jogo "começar de novo" — que é exatamente o que
      // aconteceu, do ponto de vista dela.
      //
      // É de mentira de propósito: um `location.reload()` de verdade daria o
      // mesmo efeito, mas jogaria fora o service worker já aquecido e faria
      // o jogo baixar tudo outra vez em quem está no 3G.
      const cortina = document.getElementById('loading');
      cortina?.classList.remove('pronto');

      setTimeout(() => {
        setIdioma(id);
        this.save = getSave();
        // Remonta tudo: os nomes já saem no idioma novo.
        this.render();
        seguir();
        // Um quadro depois, para a tela nova estar pintada antes de a
        // cortina começar a abrir — senão dá para ver o menu antigo por
        // baixo, no meio da transição.
        requestAnimationFrame(() => cortina?.classList.add('pronto'));
      }, 620);
    };

    const sugerido = this.save.idioma || idiomaSugerido();
    this.ui.showOverlay({
      title: t('🌍 Idioma · Language'),
      buttons: Object.values(IDIOMAS).map((lang) => ({
        label: `${lang.bandeira} ${lang.nome}`,
        huge: true,
        secondary: lang.id !== sugerido,
        onClick: () => escolher(lang.id),
      })),
      back: primeira ? null : () => (voltarPara === 'grown' ? this.showGrownUps() : this.showHome()),
    });
  }

  // O convite para a leitura em voz alta, uma vez só, logo depois de
  // escolher o idioma na primeira abertura — e antes da história, para que
  // ela mesma já possa sair falada, para quem ainda não lê.
  //
  // Onde o aparelho não tem voz nenhuma (`canSpeak` falso) não há o que
  // perguntar: direto para a história.
  showVoiceInvite() {
    if (!canSpeak()) return this.showStory(0);
    this.state = STATE.READY;
    this.screen = 'voz-convite';
    this.ui.showPause(false);

    const escolher = (ligar) => {
      const ligado = setSpeech(ligar);
      update((save) => { save.speech = ligado; });
      if (ligado) speak(falaLigou());
      this.showStory(0);
    };

    this.ui.showOverlay({
      title: t('🔊 Quer que eu leia os textos em voz alta?'),
      text: t('É bom para quem ainda não lê. Dá para trocar isso depois, na coroa 👑, no cantinho dos adultos.'),
      buttons: [
        { label: t('🔊 Sim, por favor'), huge: true, onClick: () => escolher(true) },
        { label: t('🔈 Não, obrigada'), onClick: () => escolher(false), secondary: true },
      ],
    });
  }

  showFirstScreen() {
    // Os retratos do menu (os 22 unicórnios e as 15 pistas, fotografados
    // dos modelos 3D) saem aqui, ainda atrás da tela de carregamento — é o
    // trabalho mais pesado da abertura, e trava a tela por alguns segundos
    // no celular. Antes eles só eram feitos quando o menu aparecia pela
    // primeira vez: para quem já abre no menu dava no mesmo, mas na
    // primeira abertura (idioma → convite da voz → história → menu) o
    // travamento caía sem cortina nenhuma, logo depois de escolher o idioma.
    this.retratosDosUnicornios();
    getTrackPortraits(TRACK_LIST);

    // Guardado antes de a história marcar `storySeen`: é o que diferencia
    // "abriu o jogo pela primeira vez" de "reabriu a história pelo 📖".
    this.primeiraVez = !this.save.storySeen;
    // Idioma primeiro: sem ele a história sairia no idioma que o aparelho
    // adivinhou, que pode não ser o da casa.
    if (!this.save.idioma) return this.showLanguagePicker({ primeira: this.primeiraVez });
    return this.primeiraVez ? this.showStory(0) : this.showHome();
  }

  // Nome e avatar de quem vai jogar. O avatar é um emoji, e a lista é a
  // mesma dos 22 unicórnios: já existe, já é do jeitinho do jogo, e
  // escolher um não precisa liberar nada — é só um retrato, não um
  // personagem para jogar.
  //
  // Sem `perfil`, cria um perfil **novo** (um irmão) e recarrega de
  // verdade — ver o comentário de `createProfile`, em storage.js. Com
  // `perfil`, **edita** o nome e/ou o avatar dele no lugar: como isso não
  // mexe em save nenhum, basta voltar para onde se estava.
  showCreateProfile({ perfil = null, voltar = null } = {}) {
    this.state = STATE.READY;
    this.screen = 'novo-perfil';
    this.ui.showPause(false);

    const avatares = CHARACTER_LIST.map((c) => c.emoji);
    let escolhido = perfil?.avatar || avatares[0];

    const html = `
      <div class="perfil-form">
        <input id="perfil-nome" class="perfil-nome-input" type="text" maxlength="16"
          placeholder="${t('Como você se chama?')}" autocomplete="off" autocapitalize="words"
          value="${escapeHtml(perfil?.name || '')}" />
        <p class="perfil-sub">${t('Escolha um avatar')}</p>
        <div class="perfil-avatares">
          ${avatares.map((emoji, i) => `
            <button class="avatar-opcao${emoji === escolhido ? ' escolhido' : ''}" data-pick="avatar:${i}">${emoji}</button>
          `).join('')}
        </div>
      </div>
    `;
    this.ui.showOverlay({
      title: perfil ? t('✏️ Editar perfil') : t('👋 Quem vai brincar?'),
      html,
      buttons: [{
        label: t('✅ Pronto'),
        huge: true,
        onClick: () => {
          const campo = document.getElementById('perfil-nome');
          // Em branco: perfil novo ganha o nome-modelo na hora; um perfil
          // editado volta a não ter nome próprio (`null`), e a tela
          // continua mostrando o modelo — traduzido, e não congelado no
          // idioma de quando alguém apagou o campo.
          const digitado = (campo?.value || '').trim().slice(0, 16) || null;
          if (perfil) {
            updateProfile(perfil.id, { name: digitado, avatar: escolhido });
            (voltar || (() => this.showHome()))();
            return;
          }
          createProfile(digitado || t('Amiguinho'), escolhido);
          // Perfil novo é save novo por completo — idioma, progresso, tudo.
          // Um recarregamento de verdade garante que nada do que estava na
          // tela sobra por engano. Ver o comentário de `switchProfile`, em
          // storage.js.
          location.reload();
        },
      }],
      back: voltar,
    });
    this.ui.bindExtra((qual, el) => {
      if (!qual.startsWith('avatar:')) return;
      sfx.tap();
      // O índice (e não o emoji) vai no atributo: emoji ali dentro seria
      // trocado pelo <img> do withIcons e quebraria as aspas do atributo.
      escolhido = avatares[Number(qual.slice('avatar:'.length))];
      document.querySelectorAll('.avatar-opcao.escolhido').forEach((b) => b.classList.remove('escolhido'));
      el.classList.add('escolhido');
    });
  }

  // "Quem vai brincar?": um retrato por perfil, um lápis para editar cada
  // um e um "+" para criar mais um — o Netflix dos unicórnios. Só existe a
  // partir do hub (não faz sentido trocar de criança no meio de uma
  // corrida), e trocar de perfil recarrega o jogo de verdade (ver
  // `switchProfile`, em storage.js).
  showProfileSwitcher() {
    this.state = STATE.READY;
    this.screen = 'perfis';
    this.ui.showPause(false);

    const perfis = listProfiles();
    const atual = activeProfile();
    // Um cartão por criança: o avatar grande, o nome, as fases vencidas (🏁,
    // não ⭐, que na corrida são as estrelinhas do caminho) e as chaves
    // (é assim que um irmão reconhece o seu sem ler) e o selo de quem está
    // jogando agora. O lápis fica no canto do cartão, grande o bastante
    // para o dedo, mas fora do botão de jogar.
    const cartao = (p) => {
      const nome = p.name ? escapeHtml(p.name) : t('Amiguinho');
      const { fases, chaves } = resumoDoPerfil(p.id);
      const eAtual = p.id === atual?.id;
      return `
        <div class="perfil-cartao${eAtual ? ' atual' : ''}">
          ${eAtual ? `<span class="perfil-cartao-selo">${t('Jogando agora')}</span>` : ''}
          <button class="perfil-cartao-jogar" data-pick="ir:${p.id}" aria-label="${t('Jogar como {nome}', { nome })}">
            <span class="perfil-cartao-avatar">${p.avatar}</span>
            <span class="perfil-cartao-nome">${nome}</span>
            <span class="perfil-cartao-numeros"><span>🏁 ${fases}</span><span>🔑 ${chaves}</span></span>
          </button>
          <button class="perfil-cartao-editar" data-pick="editar:${p.id}" aria-label="${t('Editar perfil')}">✏️</button>
        </div>`;
    };
    const html = `<div class="perfis-cartoes">
      ${perfis.map(cartao).join('')}
      ${perfis.length < MAX_PROFILES ? `
      <div class="perfil-cartao novo">
        <button class="perfil-cartao-jogar" data-pick="novo" aria-label="${t('Novo perfil')}">
          <span class="perfil-cartao-avatar">➕</span>
          <span class="perfil-cartao-nome">${t('Novo perfil')}</span>
        </button>
      </div>` : ''}
    </div>`;

    this.ui.showOverlay({
      title: t('Quem vai brincar?'),
      html,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((qual) => {
      sfx.tap();
      if (qual === 'novo') return this.showCreateProfile({ voltar: () => this.showProfileSwitcher() });
      if (qual.startsWith('editar:')) {
        const alvo = perfis.find((p) => p.id === qual.slice('editar:'.length));
        if (alvo) this.showCreateProfile({ perfil: alvo, voltar: () => this.showProfileSwitcher() });
        return;
      }
      const id = qual.slice('ir:'.length);
      if (id === atual?.id) return this.showHome();
      if (!switchProfile(id)) return;
      location.reload();
    });
  }

  // Cartão "sobre": quem fez, com o quê, e os links.
  showAbout() {
    this.state = STATE.READY;
    this.screen = 'about';
    this.ui.showPause(false);
    this.ui.showOverlay({
      title: t('Sobre o jogo'),
      html: `
        <div class="about">
          <img class="about-logo" src="./assets/icons/icon-192.png" alt="" width="84" height="84" />
          <p class="about-text">${t('<b>UnicornRush</b> é um joguinho de corrida para crianças, feito em 3D com <b>three.js</b> — todos os unicórnios, pistas e enfeites são desenhados por código, sem nenhuma imagem pronta.')}</p>
          <p class="about-text">${t('Criado por <b>Adriano Maringolo</b>')}</p>
          <div class="about-links">
            <a class="about-link" href="https://adrianomaringolo.dev" target="_blank" rel="noopener">
              🌐 adrianomaringolo.dev
            </a>
            <a class="about-link" href="https://github.com/adrianomaringolo" target="_blank" rel="noopener">
              🐙 github.com/adrianomaringolo
            </a>
            <a class="about-link" href="https://github.com/adrianomaringolo/unicorn-rush" target="_blank" rel="noopener">
              🦄 ${t('código do jogo')}
            </a>
          </div>
          <p class="about-version">${t('versão {v}', { v: VERSION })}</p>
          <p class="about-note">${t('Feito com three.js · fonte Fredoka (SIL Open Font License) · ícones desenhados para o UnicornRush')}</p>
        </div>
      `,
      buttons: [
        // O botão de atualizar mora aqui, ao lado da versão: é onde já se
        // olha para saber o que está instalado.
        ...(hasUpdate() ? [{
          label: t('🔄 Atualizar o jogo'),
          hint: t('tem versão nova esperando — o jogo recarrega'),
          huge: true,
          onClick: () => this.applyUpdate(),
        }] : []),
        { label: t('⬅️ Voltar'), onClick: () => this.showHome() },
      ],
    });
  }

  // Troca para a versão nova. O recarregamento acontece quando o service
  // worker novo assume de verdade (ver src/game/update.js).
  applyUpdate() {
    this.ui.toast(t('🔄 Atualizando…'));
    if (!applyUpdate()) this.ui.toast(t('Já está na versão mais nova ✨'));
  }

  // Liga e desliga o modo teste. Recarrega de propósito: ao ligar, para a
  // sessão começar limpa; ao desligar, para jogar fora tudo o que aconteceu
  // durante o teste, que só existia na memória.
  toggleTestMode() {
    const ligado = setTestMode(!isTestMode());
    this.ui.toast(ligado ? t('🧪 Modo teste ligado') : t('🧪 Modo teste desligado'));
    setTimeout(() => location.reload(), 500);
  }

  // Quantas fases já foram concluídas somando todas as pistas.
  levelsDone() {
    return Object.values(this.save.levels)
      .reduce((total, fases) => total + Object.keys(fases.done || {}).length, 0);
  }

  // Tela de estatísticas: tudo o que está guardado no save, em números
  // grandes e barrinhas — dá para ver de longe.
  showStats() {
    this.state = STATE.READY;
    this.screen = 'stats';
    this.ui.showPause(false);
    const { stats } = this.save;

    const tile = (value, label, emoji) =>
      `<div class="stat"><span class="stat-emoji">${emoji}</span>`
      + `<span class="stat-value">${value}</span>`
      + `<span class="stat-label">${label}</span></div>`;

    const bars = (items, counts) => {
      const top = Math.max(1, ...items.map((i) => counts[i.id] || 0));
      return items.map((item) => {
        const value = counts[item.id] || 0;
        return `<div class="stat-row"><span class="stat-row-name">${item.emoji} ${item.name}</span>`
          + `<span class="stat-bar"><i style="width:${Math.round((value / top) * 100)}%"></i></span>`
          + `<span class="stat-row-value">${value}</span></div>`;
      }).join('');
    };

    const html = `
      <div class="stats-grid">
        ${tile(stats.wins, t('vitórias'), '🏆')}
        ${tile(this.save.babyLevel, t('nível · meta {meta}', { meta: this.goalFor(MODES.baby) }), '🍼')}
        ${tile(stats.runs, t('corridas'), '🏃')}
        ${tile(stats.hearts, t('corações'), '💗')}
        ${tile(stats.items, t('itens pegos'), '✨')}
        ${tile(Math.floor(stats.bests.adventure || 0), t('pontos na aventura'), '🥇')}
        ${tile(stats.keys || 0, t('chaves mágicas'), '🔑')}
        ${tile(Math.floor(Math.max(0, ...Object.values(stats.distances || { x: 0 }))), t('maior distância'), '🏁')}
        ${tile(`${this.levelsDone()}/${LEVEL_COUNT * TRACK_LIST.length}`, t('fases feitas'), '🗺️')}
      </div>
      <p class="stats-title">${t('Corridas em cada pista')}</p>
      <div class="stats-rows">${bars(TRACK_LIST, stats.plays)}</div>
      <p class="stats-title">${t('Corridas com cada unicórnio')}</p>
      <div class="stats-rows">${bars(CHARACTER_LIST, stats.chars)}</div>
      <p class="stats-title">${t('Power-ups pegos')}</p>
      <div class="stats-rows">${bars(POWERUP_LIST, stats.powers)}</div>
    `;

    this.ui.showOverlay({
      title: t('📊 Estatísticas'),
      html,
      buttons: [
        { label: t('⬅️ Voltar'), onClick: () => this.showHome() },
      ],
    });
  }

  // Evoluir os power-ups: para onde as chaves continuam servindo depois de
  // já ter todo mundo — todos os unicórnios, todas as pistas. Cada um tem o
  // próprio nível, guardado em `save.powerLevels`, e não tem teto: sempre
  // existe o próximo, custando mais um pouco (ver POWER_LEVEL_PERCENT e
  // `powerLevelCost` em models/powerups.js).
  //
  // A Vida extra fica de fora: não dura (o efeito é na hora, e já é só um
  // reforço — devolve uma vida ou vira ponto) e não tem um "mais forte" que
  // não distorça o jogo, diferente dos outros cinco.
  //
  // Uma lista, como o cantinho dos adultos — aqui não se joga, se evolui —,
  // mas fica no hub, não atrás da coroa: gastar chave é brincadeira da
  // criança, não ajuste de adulto.
  showPowerShop() {
    this.state = STATE.READY;
    this.screen = 'powers';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);

    const linhas = POWERUP_LIST.filter((power) => power.id !== 'life').map((power) => {
      const nivel = this.save.powerLevels?.[power.id] ?? 0;
      const custo = powerLevelCost(nivel);
      // Segundos e linhas, não porcentagem: "dura 9s" é o que uma criança
      // sente na corrida — "+12% de duração" pede conta que ela não faz. A
      // Bomba não dura (o efeito é na hora): o nível soma linhas livres de
      // obstáculo, e só aparece a partir do nível 1 (no zero não há bônus
      // nenhum para mostrar).
      const efeito = power.id === 'bomb'
        ? nivel === 0 ? '' : ` · ${t('+{n} linhas limpas', { n: Math.round(power.graceRowsPerLevel * nivel) })}`
        : ` · ${t('dura {s}s', { s: formatSegundos(power.duration * powerLevelMultiplier(nivel)) })}`;
      return {
        id: power.id,
        icone: power.emoji,
        nome: `${power.name} · ${t('nível {n}', { n: nivel })}${efeito}`,
        valor: `🔑 ${custo}`,
        aviso: this.wallet < custo,
      };
    });

    const html = `<div class="ajustes">${linhas.map((l) => `
      <button class="ajuste${l.aviso ? ' aviso' : ''}" data-pick="${l.id}">
        <span class="ajuste-icone">${l.icone}</span>
        <span class="ajuste-nome">${l.nome}</span>
        <span class="ajuste-valor">${l.valor}</span>
      </button>`).join('')}</div>`;

    this.ui.showOverlay({
      title: t('⬆️ Evoluir poderes'),
      text: t('Cada nível deixa o power-up mais forte para sempre — e sempre existe o próximo.'),
      html,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((qual, el) => this.levelUpPower(qual, el));
  }

  // Enfeitar o unicórnio escolhido. É uma tela em bandeja, como a escolha
  // de unicórnio: a grade embaixo e o próprio unicórnio 3D em cima, girando
  // — cada toque veste ou tira na hora, e a criança vê nele, não num ícone.
  //
  // A grade é a mesma das figurinhas: o que já é seu mostra o nome; o que
  // falta comprar mostra o preço em corações e o cadeado; o que ele está
  // usando fica aceso.
  showEnfeites({ scroll = null } = {}) {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'enfeites';
    this.ui.showPause(false);
    this.ui.setWallet(this.coracoes, true, '💗');

    // As fotos chegam aos poucos (ver pedirMiniaturas): até lá, o cartão
    // fica com um quadradinho transparente do mesmo tamanho.
    const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    const vestindo = this.vestindoDe(this.character.id);
    const cartao = (enfeite) => {
      const meu = this.temEnfeite(enfeite.id);
      const usando = vestindo[enfeite.vaga] === enfeite.id;
      const classes = ['cast-card', usando ? 'escolhido' : '', meu ? '' : 'trancado'].filter(Boolean).join(' ');
      const rodape = meu
        ? enfeite.name
        : `<span class="cast-price${this.coracoes < enfeite.preco ? ' falta' : ''}">💗 ${enfeite.preco}</span>`;
      return `<button class="${classes}" data-pick="${enfeite.id}" aria-pressed="${usando}" aria-label="${enfeite.name}">`
        + `<img class="cast-face" data-enfeite="${enfeite.id}" src="${miniaturaDeEnfeite(enfeite.id) || VAZIO}" alt="" />`
        + `${meu ? '' : '<span class="cast-lock">🔒</span>'}`
        + `<span class="cast-name">${rodape}</span></button>`;
    };
    // Uma seção por parte do corpo (cabeça, rosto, pescoço…), na ordem das
    // VAGAS, e dentro dela do mais barato ao mais caro. Como cada vaga
    // aceita um enfeite só, ver as vagas separadas também explica por que
    // a coroa tira a cartola: os dois moram na mesma prateleira. Os de
    // Halloween e os de Natal ficam em seções próprias no fim, que são
    // coleções de época (na ordem do calendário).
    const ordem = (x, y) => x.preco - y.preco;
    const grade = (lista) => `<div class="cast-grid enfeites">${[...lista].sort(ordem).map(cartao).join('')}</div>`;
    const secao = (titulo, lista, extra = '') => (lista.length
      ? `<h3 class="enfeites-secao${extra}">${titulo}</h3>${grade(lista)}` : '');
    const PARTES = {
      cabeca: t('🎩 Cabeça'), rosto: t('🕶️ Rosto'), pescoco: t('📿 Pescoço'), asas: t('🪶 Asas'),
      patas: t('🧦 Patas'), cauda: t('🎀 Cauda'), chifre: t('🦄 Chifre'),
    };
    const deSempre = ENFEITES.filter((e) => !e.natal && !e.halloween);

    this.ui.showOverlay({
      picker: true,
      title: t('🎀 Enfeites de {nome}', { nome: this.character.name }),
      html: VAGAS.map((vaga) => secao(PARTES[vaga] || vaga, deSempre.filter((e) => e.vaga === vaga))).join('')
        + secao(t('🎃 Halloween'), ENFEITES.filter((e) => e.halloween), ' halloween')
        + secao(t('🎄 Natal'), ENFEITES.filter((e) => e.natal), ' natal'),
      scroll,
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id, el) => this.tocarEnfeite(id, el));
    this.pedirFotosDosEnfeites();
  }

  // Pede as fotos dos enfeites na ordem em que estão na tela, e põe cada
  // uma no lugar quando chega (se a tela ainda for a mesma).
  pedirFotosDosEnfeites(primeiro = null) {
    const ids = [...document.querySelectorAll('#overlay-extra img[data-enfeite]')].map((img) => img.dataset.enfeite);
    if (primeiro) ids.unshift(primeiro);
    pedirMiniaturas([...new Set(ids)], (id, url) => {
      for (const img of document.querySelectorAll(`#overlay-extra img[data-enfeite="${id}"]`)) {
        if (img.getAttribute('src') !== url) img.src = url;
      }
    });
  }

  // Depois de vestir ou tirar, a grade continua a mesma: só muda qual
  // cartão está aceso. Refazer a tela inteira a cada toque (mais de cem
  // cartões com foto) é o que travava no celular.
  marcarEnfeitesVestidos() {
    const vestindo = this.vestindoDe(this.character.id);
    for (const cartao of document.querySelectorAll('#overlay-extra [data-pick]')) {
      const enfeite = ENFEITE[cartao.dataset.pick];
      if (!enfeite) continue;
      const usando = vestindo[enfeite.vaga] === enfeite.id;
      cartao.classList.toggle('escolhido', usando);
      cartao.setAttribute('aria-pressed', String(usando));
    }
  }

  // Um toque num enfeite da grade:
  //
  //   está usando ......... tira
  //   é seu ............... veste (e tira o que estava na mesma vaga)
  //   dá para comprar ..... pergunta antes (ver confirmarEnfeite)
  //   faltam corações ..... chacoalha e diz quantos faltam
  tocarEnfeite(id, el) {
    const enfeite = ENFEITE[id];
    if (!enfeite) return;
    if (this.temEnfeite(id)) {
      sfx.tap();
      this.vestirEnfeite(id);
      return;
    }
    if (this.coracoes < enfeite.preco) {
      sfx.deny();
      this.ui.shakeElement(el);
      this.ui.toast(t('💗 Faltam {n} corações', { n: enfeite.preco - this.coracoes }));
      return;
    }
    sfx.tap();
    this.confirmarEnfeite(id);
  }

  // Antes de gastar os corações, a pergunta. Eles custam muitas corridas para
  // juntar, e um toque sem querer na grade — que rola com o mesmo dedo —
  // gastava tudo de uma vez, sem volta.
  //
  // Enquanto a criança decide, o enfeite já aparece **vestido** no unicórnio
  // do palco: é o provador, o mesmo da ficha dos unicórnios. "Agora não" tira
  // e volta para a grade no mesmo lugar em que ela estava.
  confirmarEnfeite(id) {
    const enfeite = ENFEITE[id];
    const personagem = this.character.id;
    const scroll = this.ui.extraScroll();
    this.screen = 'enfeite-compra';
    vestirEnfeites(this.unicorn, { ...this.vestindoDe(personagem), [enfeite.vaga]: id });
    this.applyTrackGlow();
    this.world.burst(this.unicorn.position.clone().setY(2.2), 0xff8fc6);
    speak(enfeite.name);

    const voltar = () => {
      vestirEnfeites(this.unicorn, this.vestindoDe(personagem));
      this.applyTrackGlow();
      this.showEnfeites({ scroll });
    };
    const preco = enfeite.preco;
    this.ui.showOverlay({
      title: `${enfeite.emoji} ${enfeite.name}`,
      html: `
        <div class="shop">
          <span class="shop-retrato">
            <img class="shop-face" data-enfeite="${id}" src="${miniaturaDeEnfeite(id) || ''}" alt="" />
          </span>
          <p class="shop-story">${t('Tem certeza que quer gastar 💗 {preco} corações para comprar este enfeite?', { preco })}</p>
          <p class="shop-price">${t('Custa <b>💗 {preco}</b> · você tem <b>💗 {tenho}</b>', { preco, tenho: this.coracoes })}</p>
        </div>
      `,
      buttons: [
        {
          label: t('💗 Sim, gastar {preco}', { preco }),
          hint: t('ele fica seu para sempre, para todos os unicórnios'),
          huge: true,
          onClick: () => this.comprarEnfeite(id, scroll),
        },
        { label: t('Agora não'), secondary: true, onClick: voltar },
      ],
      back: voltar,
    });
    this.pedirFotosDosEnfeites(id);
  }

  comprarEnfeite(id, scroll) {
    const enfeite = ENFEITE[id];
    // Confere de novo na hora de debitar: a tela pode ter ficado aberta.
    if (!enfeite || this.temEnfeite(id) || this.coracoes < enfeite.preco) {
      sfx.deny();
      return this.showEnfeites({ scroll });
    }
    update((save) => {
      save.enfeites.coracoes = (save.enfeites.coracoes || 0) - enfeite.preco;
      save.enfeites.meus = [...(save.enfeites.meus || []), id];
    });
    sfx.power();
    this.ui.toast(t('{emoji} {nome} é seu!', { emoji: enfeite.emoji, nome: enfeite.name }));
    // Comprou para vestir: já sai vestido, como estava no provador.
    this.vestirEnfeite(id, { scroll, vestir: true });
  }

  // Veste ou tira um enfeite que já é seu. `vestir: true` força vestir (a
  // compra recém-feita), em vez de alternar.
  vestirEnfeite(id, { scroll = this.ui.extraScroll(), vestir = false } = {}) {
    const enfeite = ENFEITE[id];
    const personagem = this.character.id;
    const usando = !vestir && this.vestindoDe(personagem)[enfeite.vaga] === id;
    update((save) => {
      const atual = { ...(save.enfeites.vestindo?.[personagem] || {}) };
      atual[enfeite.vaga] = usando ? null : id;
      save.enfeites.vestindo = { ...(save.enfeites.vestindo || {}), [personagem]: atual };
    });
    this.save = getSave();
    vestirEnfeites(this.unicorn, this.vestindoDe(personagem));
    this.applyTrackGlow();
    if (!usando) {
      this.world.burst(this.unicorn.position.clone().setY(2.2), 0xff8fc6);
      speak(enfeite.name);
    }
    // Na grade, só troca o cartão aceso; vindo da compra, a tela é outra e
    // a grade volta inteira (o cartão comprado perde o cadeado e o preço).
    if (this.screen === 'enfeites' && document.querySelector('#overlay-extra .cast-grid.enfeites')) this.marcarEnfeitesVestidos();
    else this.showEnfeites({ scroll });
  }

  // Toca em um power-up na tela de evoluir: sobe de nível se der, ou avisa
  // que faltam chaves — mesma resposta do resto do jogo para um toque que
  // não pode fazer o que pediu (a fase trancada, o item sem chave: "toque
  // que não faz nada parece defeito").
  levelUpPower(id, el) {
    if (!POWERUPS[id]) return;
    const nivel = this.save.powerLevels?.[id] ?? 0;
    const custo = powerLevelCost(nivel);
    if (this.wallet < custo) {
      sfx.deny();
      this.ui.shakeElement(el);
      this.ui.toast(t('🔑 Faltam {n} chaves', { n: custo - this.wallet }));
      return;
    }

    sfx.power();
    update((save) => {
      save.stats.keys = (save.stats.keys || 0) - custo;
      save.powerLevels = { ...(save.powerLevels || {}), [id]: nivel + 1 };
    });
    this.save = getSave();
    this.world.burst(this.unicorn.position.clone().setY(1.4), POWERUPS[id].color);
    this.ui.toast(`${POWERUPS[id].emoji} ${t('Subiu de nível!')}`);
    this.showPowerShop();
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

  // A lição é sempre com a **Uni no Campo**: é a combinação que todo mundo
  // tem desde o primeiro dia, e é para ela que as aulas foram escritas (a
  // barreira do Campo, o obstáculo do Campo). Com outro unicórnio numa pista
  // comprada, a mesma frase ensinaria outra coisa.
  //
  // A troca vale só para esta corrida — o save não é tocado. Quem estava com
  // a Lua no Oceano a encontra intacta ao voltar, inclusive se fechar o jogo
  // no meio da aula.
  startTutorial() {
    this.tutorialBack = { character: this.character.id, track: this.track.id };
    this.applyForRun(DEFAULT_CHARACTER, DEFAULT_TRACK);
    this.start('tutorial');
  }

  // Troca de unicórnio/pista sem passar pelo save (ao contrário de
  // setCharacter e setTrack, que gravam a escolha da criança).
  applyForRun(characterId, trackId) {
    if (this.character.id !== characterId && CHARACTERS[characterId]) {
      this.character = CHARACTERS[characterId];
      this.buildCharacter();
    }
    if (this.track.id !== trackId && TRACKS[trackId]) {
      this.track = TRACKS[trackId];
      this.buildWorld();
      this.level = Math.min(this.trackLevels().unlocked, LEVEL_COUNT);
    }
  }

  // Devolve o que a criança tinha escolhido antes da lição.
  restoreAfterTutorial() {
    if (!this.tutorialBack) return;
    const { character, track } = this.tutorialBack;
    this.tutorialBack = null;
    this.applyForRun(character, track);
  }

  // ---- A lição do modo Aprender ----------------------------------------
  //
  // A aula que **cobra um movimento** (`acao`) não passa sozinha: a seta fica
  // piscando até a criança fazer, e aí vem o ✅ e o som. Se o que a aula
  // soltou passar sem que ela tenha feito, a aula recomeça do zero — a lição
  // é para aprender, e uma aula pulada não ensinou nada.
  //
  // As aulas de mostrar (os power-ups, a chave) não cobram nada: passam
  // quando o item passa.
  startLesson(indice, tentativa = 0) {
    this.licao = { i: indice, acao: null, feito: false, tentativa };
    const aula = this.lessons[indice];
    if (!aula) return this.finishTutorial();

    this.licao.acao = aula.acao || null;
    // A aula de ficar no chão não pede movimento nenhum: ela já nasce
    // cumprida, e só uma batida (lessonMissed) a reprova.
    this.licao.feito = aula.acao === 'chao';
    this.ui.setLesson(aula.fala);
    this.ui.setLessonProgress(indice, this.lessons.length);
    this.ui.setLessonHint(aula.acao || null);
    this.world.spawnLessonItems(aula);
    // Aulas que mostram algo que normalmente leva muito tempo para acontecer.
    if (aula.mostra === 'chave') {
      this.showHeartsToKey();
      sfx.key();
    }
  }

  // A criança fez o movimento que a aula pedia?
  lessonAction(qual) {
    const l = this.licao;
    if (!l || !l.acao || l.feito) return;
    // 'lado' aceita os dois: o que se ensina ali é sair da frente, e tanto
    // faz para que lado. E 'pular' se dá por satisfeito com o pulo duplo —
    // quem pulou duas vezes pulou.
    const serve = l.acao === 'lado' ? (qual === 'esquerda' || qual === 'direita')
      : l.acao === 'pular' ? (qual === 'pular' || qual === 'pulo-duplo')
        : l.acao === qual;
    if (!serve) return;

    l.feito = true;
    // O som sai já, no toque: é a resposta imediata ao comando. O ✅ fica
    // para quando a aula fecha de verdade — antes ele aparecia no toque e,
    // se a criança batesse logo depois, vinha um "bateu, de novo" logo atrás
    // do certinho verde. Dois sinais opostos em meio segundo.
    sfx.correct();
    this.ui.setLessonHint(null);
  }

  // Bateu no obstáculo da aula. Devolve `true` se isso reprovou a aula.
  lessonMissed() {
    const l = this.licao;
    // A aula do ⚡ não é sobre desviar: bater nela não reprova nada.
    if (!l || !l.acao || l.acao === 'rapido') return false;
    l.feito = false;
    l.bateu = true;
    return true;
  }

  updateLesson() {
    const l = this.licao;
    if (!l) return;
    if (this.world.lessonAhead) return;       // a aula ainda está acontecendo

    // Cobrava movimento e não veio: limpa e repete a mesma aula. A cada
    // tentativa o aviso fica mais explícito — na primeira basta "de novo",
    // mas quem errou três vezes precisa ouvir o que fazer, não um incentivo.
    if (l.acao && !l.feito) {
      this.world.clearLessonItems();
      sfx.deny();
      // Quem bateu já ouviu "bateu!" no toast da trombada; repetir aqui só
      // atrapalha. Quem simplesmente não fez precisa do aviso.
      if (!l.bateu) {
        this.ui.toast(t(l.tentativa >= 2 ? RETRY_HELP[l.acao] : 'Vamos tentar de novo 💗'));
      }
      return this.startLesson(l.i, l.tentativa + 1);
    }

    // Passou de verdade: o ✅ é das aulas que cobravam movimento, o confete
    // é de toda aula vencida — inclusive as de só olhar.
    if (l.acao) this.ui.lessonCheck();
    this.ui.confetti();
    return this.startLesson(l.i + 1);
  }

  finishTutorial() {
    this.state = STATE.OVER;
    this.comemorando = true;
    this.licao = null;
    this.restoreAfterTutorial();
    this.ui.showPause(false);
    this.ui.setLesson('');
    this.ui.setLessonHint(null);
    this.ui.setLessonProgress(0, 0);
    // A lição não é uma brincadeira escolhida: devolve o modo que estava
    // guardado, senão o hub ficaria mostrando "Aprender" e o botão JOGAR
    // repetiria a aula.
    this.mode = MODES[this.save.choices.mode] || MODES[DEFAULT_MODE];
    music.cut();
    sfx.win();
    this.ui.showOverlay({
      title: t('Você aprendeu tudo! 🎉'),
      text: t('Já sabe desviar, pular, pegar as chaves e usar os power-ups. Agora escolha uma brincadeira e corra de verdade.'),
      buttons: [
        { label: t('▶️ Quero correr'), huge: true, onClick: () => this.showHome() },
        { label: t('🔁 Repetir a lição'), onClick: () => this.startTutorial(), secondary: true },
      ],
    });
  }

  endRun({ title, text, html = '' }) {
    this.state = STATE.OVER;
    this.ui.showPause(false);
    this.saveBest();
    this.ui.setBest(this.best);
    this.ui.showOverlay({
      title,
      text,
      html,
      buttons: [
        { label: t('🔁 Jogar de novo'), huge: true, onClick: () => this.start() },
        { label: t('🏠 Início'), onClick: () => this.showHome(), secondary: true },
      ],
    });
  }

  gameOver() {
    music.cut();
    sfx.gameOver();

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
      p.vy -= GRAVITY * (this.track.gravity ?? 1) * arGlide * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) { p.y = 0; p.vy = 0; p.grounded = true; p.jumps = 0; }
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
      if (Math.abs(e.position.x - p.x) > alcance) continue;

      if (e.userData.kind === 'obstacle') {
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
    const vale = isStar ? valorEstrela : (this.character.heartValue ?? 1);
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

  // Pegou o baú arco-íris da ponte (ver TRECHO, em world.js): ele vai para
  // a pilha de baús guardados, o mesmo da missão, e abre na bolha 🎯.
  collectBau(entity, index) {
    for (const cor of ARCO_IRIS) this.world.burst(entity.position.clone().setY(1), cor);
    this.world.group.remove(entity);
    this.world.entities.splice(index, 1);
    sfx.key();
    setTimeout(() => sfx.power(), 120);
    haptics.power();
    this.ui.pop();
    update((save) => { save.baus = (save.baus || 0) + 1; });
    this.save = getSave();
    this.ui.toast(t('🌈 Um baú arco-íris! Abra na Missão 🎯'));
  }

  // Qual figurinha nasce nesta corrida. Três montes, cada um com o seu
  // peso: a dourada desta pista, a arco-íris desta pista e a prateada (de
  // qualquer unicórnio, que nasce em qualquer pista). Só entram os montes
  // que ainda têm alguma faltando.
  //
  // A arco-íris vem **na ordem**: é sempre o próximo capítulo da história
  // da pista, para ela ir sendo contada do começo.
  sortearFigurinhaDaCorrida() {
    const falta = (lista) => lista.filter((f) => !this.temFigurinha(f.id));
    const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const montes = [
      [0.5, falta(figurinhasDaPista(this.track.id, 'dourada')), sorteia],
      [0.3, falta(figurinhasDaPista(this.track.id, 'arcoiris')), (lista) => lista[0]],
      [0.2, falta(FIGURINHAS_PRATEADAS), sorteia],
    ].filter(([, lista]) => lista.length);
    if (!montes.length) return null;
    let sorte = Math.random() * montes.reduce((soma, [peso]) => soma + peso, 0);
    for (const [peso, lista, escolhe] of montes) {
      sorte -= peso;
      if (sorte < 0) return escolhe(lista).id;
    }
    const [, lista, escolhe] = montes[montes.length - 1];
    return escolhe(lista).id;
  }

  // As figurinhas que um baú pode dar: as que faltam das pistas abertas
  // (da arco-íris, só o próximo capítulo de cada história) e as prateadas.
  figurinhasParaOBau() {
    const falta = (lista) => lista.filter((f) => !this.temFigurinha(f.id));
    const abertas = TRACK_LIST.filter((p) => this.isOwned('track', p.id));
    return [
      ...abertas.flatMap((p) => falta(figurinhasDaPista(p.id, 'dourada'))),
      ...abertas.map((p) => falta(figurinhasDaPista(p.id, 'arcoiris'))[0]).filter(Boolean),
      ...falta(FIGURINHAS_PRATEADAS),
    ];
  }

  // A figurinha acabou de ser colada (`nova`): se ela fechou a coleção dela
  // — a página dourada da pista, a história arco-íris ou as prateadas —,
  // vem o prêmio em chaves. Devolve quantas chaves deu (0 se não fechou).
  premiarColecao(figurinha, nova) {
    if (!nova || !colecaoDe(figurinha).every((f) => this.temFigurinha(f.id))) return 0;
    const chaves = PREMIO[figurinha.tipo];
    update((save) => { save.stats.keys = (save.stats.keys || 0) + chaves; });
    this.save = getSave();
    this.ui.setWallet(this.wallet, false);
    return chaves;
  }

  // A frase de quando ela fecha a coleção.
  fraseDeColecaoCompleta(figurinha, n) {
    if (figurinha.tipo === 'arcoiris') return t('🌈 História completa! +{n} chaves', { n });
    if (figurinha.tipo === 'prateada') return t('📒 Todos os unicórnios prateados! +{n} chaves', { n });
    return t('📒 Página completa! +{n} chaves', { n });
  }

  // Pegou o cartão: a figurinha vai para o álbum. Se ela fechou a coleção
  // dela, vem junto o prêmio em chaves.
  collectSticker(entity, index) {
    const figurinha = FIGURINHA[entity.userData.figurinha];
    const cor = { prateada: 0xdfe8f7, arcoiris: 0xff9ad5 }[figurinha?.tipo] ?? 0xffd166;
    this.world.burst(entity.position, cor);
    this.world.group.remove(entity);
    this.world.entities.splice(index, 1);
    if (!figurinha) return;

    const nova = !this.temFigurinha(figurinha.id);
    update((save) => {
      save.figurinhas = { ...(save.figurinhas || {}), [figurinha.id]: (save.figurinhas?.[figurinha.id] || 0) + 1 };
    });
    this.save = getSave();
    this.ui.pop();

    const chaves = this.premiarColecao(figurinha, nova);
    if (chaves) {
      sfx.key();
      this.ui.toast(this.fraseDeColecaoCompleta(figurinha, chaves));
    } else {
      sfx.star();
      this.ui.toast(figurinha.tipo === 'prateada'
        ? t('📒 Figurinha prateada: {nome}!', { nome: figurinha.name })
        : figurinha.tipo === 'arcoiris'
          ? t('🌈 Figurinha arco-íris: {nome}!', { nome: figurinha.name })
          : t('📒 Figurinha nova: {nome}!', { nome: figurinha.name }));
    }
    speak(figurinha.name);
  }

  // No álbum: a colada aparece, e no modo teste aparecem todas (para ver
  // as fotos e os textos sem ter de achar uma por uma). O sorteio da
  // corrida continua olhando só as coladas de verdade.
  figurinhaAMostra(id) {
    return isTestMode() || this.temFigurinha(id);
  }

  temFigurinha(id) {
    return (this.save.figurinhas?.[id] || 0) > 0;
  }

  // O álbum: uma página por pista, quatro figurinhas em cada. Abre na
  // página da pista escolhida, que é onde a próxima figurinha vai nascer.
  //
  // A que falta aparece como sombra, com um ?: dá para ver o contorno do
  // que procurar, mas não o que é.
  // ---- Pintar (ver pintura.js e telaPintura.js) -------------------------

  // Antes da grade, a escolha do modo: dois cartões grandes, cada um com a
  // mesma Uni pintada do jeito do modo (ver amostraDoModo) e uma fileira de
  // bolinhas como a paleta dele — de cores soltas no livre, numeradas no por
  // números. Quem ainda não lê entende pela figura, e o toque fala o nome e
  // o que se faz ali (guiarPelaVoz lê o aria-label).
  showPinturaModos() {
    music.silenciar();   // pintar é sossegado: só os efeitos e a comemoração
    this.fecharViewer();
    this.telaPintura.fechar();
    this.state = STATE.READY;
    this.screen = 'pinturaModos';
    this.ui.showPause(false);

    const modo = this.save.pinturaModo === 'numeros' ? 'numeros' : 'livre';
    const amostra = DESENHO.uni.arquivo;
    const bolinhas = (qual) => (qual === 'numeros'
      ? ['#c9ecff', '#fff8e6', '#ff8fbf', '#ff9a3c'].map((c, i) => `<i style="background:${c}">${i + 1}</i>`)
      : ['#ff5a5f', '#ff9a3c', '#fff07a', '#4fc46c', '#4f8ff0', '#a46cf0'].map((c) => `<i style="background:${c}"></i>`)).join('');
    const cartao = (qual, nome, falado, dica) => `<button class="pintura-escolha-cartao${qual === modo ? ' ultimo' : ''}" data-pick="modo:${qual}" aria-label="${t(falado)}">`
      + `<img class="pintura-escolha-foto" data-amostra="${qual}" src="${this.miniaturas[`amostra:${qual}`] || amostra}" alt="" />`
      + `<span class="pintura-escolha-bolinhas ${qual}" aria-hidden="true">${bolinhas(qual)}</span>`
      + `<span class="pintura-escolha-nome">${t(nome)}</span>`
      + `<span class="pintura-escolha-dica">${t(dica)}</span></button>`;

    this.ui.showOverlay({
      title: t('🎨 Pintar'),
      html: `<p class="pintura-escolha-pergunta">${t('Como você quer pintar?')}</p>`
        + '<div class="pintura-escolha">'
        + cartao('livre', '🖍️ Livre', 'Livre: pinte com as cores que você quiser.', 'Pinte com as cores que você quiser.')
        + cartao('numeros', '🔢 Por números', 'Por números: cada número é uma cor. Siga os números!', 'Cada número é uma cor. Siga os números!')
        + '</div>',
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id) => {
      if (!id.startsWith('modo:')) return;
      sfx.tap();
      update((save) => { save.pinturaModo = id.slice(5); });
      this.save = getSave();
      this.showPinturas();
    });
    this.gerarAmostras();
  }

  // As duas figuras da escolha do modo, feitas uma vez por sessão.
  async gerarAmostras() {
    for (const qual of ['livre', 'numeros']) {
      const nome = `amostra:${qual}`;
      if (!this.miniaturas[nome]) {
        try {
          this.miniaturas[nome] = (await amostraDoModo(qual))?.foto;
        } catch { continue; }
      }
      if (this.screen !== 'pinturaModos') return;
      const img = document.querySelector(`#overlay-extra [data-amostra="${qual}"]`);
      if (img && this.miniaturas[nome]) img.src = this.miniaturas[nome];
    }
  }

  // A grade das páginas de colorir. Em cima, os dois modos: pintura livre
  // e por números (cada um é uma folha separada do mesmo desenho). As já
  // pintadas aparecem com as cores (a miniatura sai do desenho pintado, uma
  // de cada vez, depois que a grade já está na tela); as ligadas a um
  // unicórnio que a criança ainda não tem ficam com cadeado.
  showPinturas() {
    music.silenciar();   // pintar é sossegado: só os efeitos e a comemoração
    this.fecharViewer();
    this.telaPintura.fechar();
    this.state = STATE.READY;
    this.screen = 'pinturas';
    this.ui.showPause(false);

    const modo = this.save.pinturaModo === 'numeros' ? 'numeros' : 'livre';
    const aberto = (d) => !d.personagem || this.isOwned('character', d.personagem);
    const tiles = DESENHOS.map((d) => {
      const foto = this.miniaturas[`${modo}:${d.id}`] || d.arquivo;
      return `<button class="pintura-tile${aberto(d) ? '' : ' fechada'}" data-pick="${d.id}" aria-label="${t(d.nome)}">`
        + `<img class="pintura-tile-foto" src="${foto}" alt="" />`
        + `<span class="pintura-tile-nome">${aberto(d) ? t(d.nome) : '🔒'}</span></button>`;
    }).join('');
    const botaoModo = (qual, rotulo) => `<button class="pintura-modo${qual === modo ? ' escolhido' : ''}" data-pick="modo:${qual}" aria-pressed="${qual === modo}">${t(rotulo)}</button>`;

    this.ui.showOverlay({
      title: t('🎨 Pintar'),
      html: `<div class="pintura-modos">${botaoModo('livre', '🖍️ Livre')}${botaoModo('numeros', '🔢 Por números')}</div>`
        + `<div class="pinturas-grade">${tiles}</div>`
        + `<p class="pinturas-novidades">${t('✨ Desenhos novos estão sempre chegando. Volte para ver!')}</p>`,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showPinturaModos() }],
      back: () => this.showPinturaModos(),
    });
    this.ui.bindExtra((id, el) => {
      if (id.startsWith('modo:')) {
        const qual = id.slice(5);
        if (qual === modo) return;
        sfx.tap();
        update((save) => { save.pinturaModo = qual; });
        this.save = getSave();
        this.showPinturas();
        return;
      }
      const d = DESENHO[id];
      if (!d) return;
      if (!aberto(d)) {
        sfx.deny();
        this.ui.shakeElement(el);
        const aviso = t('🔒 Liberte {nome} para pintar este desenho', { nome: CHARACTERS[d.personagem]?.name || '' });
        this.ui.toast(aviso);
        speak(aviso);   // quem não lê também precisa saber por que não abriu
        return;
      }
      sfx.tap();
      this.abrirPintura(id, modo);
    });
    this.gerarMiniaturas(modo);
  }

  // As miniaturas das páginas pintadas que ainda não estão prontas, uma de
  // cada vez (cada uma divide o desenho de novo). Se a criança sair da
  // grade no meio, para.
  async gerarMiniaturas(modo) {
    const chave = modo === 'numeros' ? 'pinturasNumeros' : 'pinturas';
    for (const d of DESENHOS) {
      const guardado = this.save[chave]?.[d.id];
      const nome = `${modo}:${d.id}`;
      if (!guardado || this.miniaturas[nome]) continue;
      // Parou se a criança saiu da grade ou trocou de modo no meio.
      if (this.screen !== 'pinturas' || (this.save.pinturaModo === 'numeros' ? 'numeros' : 'livre') !== modo) return;
      try {
        this.miniaturas[nome] = await miniatura(d.id, guardado, modo);
      } catch { continue; }
      if (this.screen !== 'pinturas') return;
      const img = document.querySelector(`#overlay-extra [data-pick="${d.id}"] .pintura-tile-foto`);
      if (img && this.miniaturas[nome]) img.src = this.miniaturas[nome];
    }
  }

  // Uma página aberta para pintar. Cada toque já fica guardado no save: sair
  // no meio (ou o jogo fechar) não perde nada. Livre e por números guardam
  // em lugares diferentes.
  abrirPintura(id, modo = 'livre') {
    music.silenciar();
    const chave = modo === 'numeros' ? 'pinturasNumeros' : 'pinturas';
    this.screen = 'pintura';
    this.ui.hideOverlay();
    this.ui.showPause(false);
    this.telaPintura.abrir(id, this.save[chave]?.[id], {
      aoMudar: (guardado) => {
        update((save) => { save[chave] = { ...(save[chave] || {}), [id]: guardado }; });
        this.save = getSave();
        delete this.miniaturas[`${modo}:${id}`];
      },
      aoVoltar: () => this.showPinturas(),
    }, modo);
  }

  // O álbum inteiro numa tela que rola. Em cima, os unicórnios prateados;
  // depois uma seção por pista, com a página dourada (os quatro modelos) e a
  // história arco-íris (os quatro capítulos). Abre na seção da pista
  // escolhida agora; voltando de uma figurinha (`scroll`), volta para onde
  // estava.
  //
  // As fotos são tiradas só quando a seção aparece na tela (um
  // IntersectionObserver): fotografar todas de uma vez travava a abertura.
  // Até lá a seção mostra os cartões vazios.
  showAlbum(scroll = null) {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'album';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);
    this.albumObserver?.disconnect();

    const total = FIGURINHAS.filter((f) => this.figurinhaAMostra(f.id)).length;
    const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    const slot = (f) => {
      const tem = this.figurinhaAMostra(f.id);
      return `<button class="album-slot ${f.tipo}${tem ? ' tem' : ''}" data-pick="f:${f.id}" aria-label="${tem ? f.name : '?'}">`
        + `<img class="album-foto" data-figurinha="${f.id}" src="${VAZIO}" alt="" />`
        + `<span class="album-nome">${tem ? f.name : '?'}</span></button>`;
    };
    const contagem = (lista) => lista.filter((f) => this.figurinhaAMostra(f.id)).length;

    const pratas = FIGURINHAS_PRATEADAS;
    const nPratas = contagem(pratas);
    const secaoPrata = `<section class="album-secao prateada${nPratas === pratas.length ? ' completa' : ''}" data-secao="prata">`
      + `<h3 class="album-pista">${t('🦄 Unicórnios prateados')}`
      + `<span class="album-quantas">${nPratas}/${pratas.length}</span></h3>`
      + `<div class="album-grade">${pratas.map(slot).join('')}</div>`
      + `<p class="album-conta">${nPratas === pratas.length ? t('✨ Coleção completa!') : t('Os cartões prateados aparecem correndo em qualquer pista')}</p></section>`;

    const secoes = TRACK_LIST.map((pista) => {
      const douradas = figurinhasDaPista(pista.id, 'dourada');
      const historia = figurinhasDaPista(pista.id, 'arcoiris');
      const nDouradas = contagem(douradas);
      const nHistoria = contagem(historia);
      const aberta = this.isOwned('track', pista.id);
      const completa = nDouradas === douradas.length && nHistoria === historia.length;
      const rodape = completa
        ? t('✨ Página completa!')
        : aberta
          ? t('Os cartões dourados e arco-íris aparecem correndo nesta pista')
          : t('🔒 Abra esta pista para achar as figurinhas dela');
      return `<section class="album-secao${completa ? ' completa' : ''}" data-secao="${pista.id}">`
        + `<h3 class="album-pista">${pista.emoji} ${pista.name}`
        + `<span class="album-quantas">${nDouradas + nHistoria}/${douradas.length + historia.length}</span></h3>`
        + `<div class="album-grade">${douradas.map(slot).join('')}</div>`
        + `<h4 class="album-historia">${t('🌈 A história')} <span>${nHistoria}/${historia.length}</span></h4>`
        + `<div class="album-grade">${historia.map(slot).join('')}</div>`
        + `<p class="album-conta">${rodape}</p></section>`;
    }).join('');

    this.ui.showOverlay({
      title: t('📒 Álbum · {n} de {total}', { n: total, total: FIGURINHAS.length }),
      html: `<div class="album">${secaoPrata}${secoes}</div>`,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showHome() }],
      back: () => this.showHome(),
      scroll: scroll ?? 0,
    });
    if (scroll === null) {
      document.querySelector(`.album-secao[data-secao="${this.track.id}"]`)?.scrollIntoView({ block: 'start' });
    }

    // A foto de cada seção, na hora em que ela chega perto da tela.
    const revelar = (secao) => {
      const imgs = [...secao.querySelectorAll('img[data-figurinha]')];
      const fotos = getStickerPortraits(imgs.map((img) => FIGURINHA[img.dataset.figurinha]));
      for (const img of imgs) img.src = fotos[img.dataset.figurinha];
    };
    const secoesNaTela = document.querySelectorAll('.album-secao');
    if (typeof IntersectionObserver === 'undefined') {
      secoesNaTela.forEach(revelar);
    } else {
      this.albumObserver = new IntersectionObserver((vistas, observador) => {
        for (const vista of vistas) {
          if (!vista.isIntersecting) continue;
          revelar(vista.target);
          observador.unobserve(vista.target);
        }
      }, { rootMargin: '200px 0px' });
      secoesNaTela.forEach((secao) => this.albumObserver.observe(secao));
    }

    this.ui.bindExtra((qual, el) => {
      if (!qual.startsWith('f:')) return;
      const id = qual.slice(2);
      if (this.figurinhaAMostra(id)) { sfx.tap(); this.showFigurinha(id, this.ui.extraScroll()); return; }
      // A que falta não abre: chacoalha e diz onde ela se acha.
      const f = FIGURINHA[id];
      el.classList.remove('nao');
      void el.offsetWidth;
      el.classList.add('nao');
      if (f.tipo === 'prateada') {
        this.ui.toast(t('📒 Ache correndo em qualquer pista!'));
        return;
      }
      const pista = TRACKS[f.pista];
      const anterior = f.tipo === 'arcoiris' && figurinhasDaPista(f.pista, 'arcoiris').some((o) => o.ordem < f.ordem && !this.figurinhaAMostra(o.id));
      this.ui.toast(!this.isOwned('track', pista.id)
        ? t('🔒 Abra esta pista para achar as figurinhas dela')
        : anterior
          ? t('🌈 A história vem em ordem: ache antes o capítulo que falta')
          : t('📒 Ache correndo na pista {pista}!', { pista: pista.name }));
    });
  }

  // Uma figurinha do álbum, grande: o cartão com a foto, o nome, a
  // história e o número dela na coleção. Voltar devolve o álbum rolado onde
  // estava. A moldura é da cor do tipo (dourada, prateada ou arco-íris).
  showFigurinha(id, scroll) {
    const f = FIGURINHA[id];
    const pista = TRACKS[f.pista];
    const foto = getStickerPortraits([f])[f.id];
    const numero = f.tipo === 'prateada'
      ? `${f.ordem + 1} / ${FIGURINHAS_PRATEADAS.length}`
      : f.tipo === 'arcoiris'
        ? t('Capítulo {n} de {total}', { n: f.ordem + 1, total: STICKERS_PER_PAGE })
        : `${f.ordem + 1} / ${STICKERS_PER_PAGE}`;
    this.screen = 'figurinha';
    this.ui.showOverlay({
      title: f.tipo === 'prateada' ? t('🦄 Unicórnios prateados') : `${pista.emoji} ${pista.name}`,
      html: `
        <div class="figurinha-palco">
          <div class="figurinha-grande ${f.tipo}">
            <img class="figurinha-foto" src="${foto}" alt="" />
            <span class="figurinha-nome">${f.name}</span>
            <p class="figurinha-historia">${f.story}</p>
            <span class="figurinha-numero">${numero}</span>
          </div>
        </div>`,
      buttons: [{ label: t('📒 Voltar ao álbum'), huge: true, onClick: () => this.showAlbum(scroll) }],
      back: () => this.showAlbum(scroll),
    });
    const cartao = document.querySelector('.figurinha-grande');
    this.encaixarFigurinha(cartao);
    // A foto pode chegar depois (é tirada na hora): refaz a conta com ela.
    cartao?.querySelector("img")?.addEventListener("load", () => this.encaixarFigurinha(cartao), { once: true });
    this.inclinarFigurinha(cartao);
    speak(`${f.name}. ${f.story}`);
  }

  // O cartão grande cabe na bandeja sem rolar: se o que sobra de altura é
  // menos do que ele precisa (celular pequeno, ou deitado), ele estreita —
  // a foto é quadrada, então cada pixel a menos de largura é quase um a
  // menos de altura. Como o texto quebra em mais linhas quando estreita,
  // a conta é refeita algumas vezes.
  encaixarFigurinha(cartao) {
    const area = document.querySelector('#overlay-extra');
    const palco = cartao?.parentElement;
    if (!area || !palco) return;
    // O que passa é o que a bandeja teria de rolar (os botões de baixo
    // entram na conta sozinhos).
    for (let i = 0; i < 5; i++) {
      const sobra = area.scrollHeight - area.clientHeight;
      if (sobra <= 0) break;
      cartao.style.width = `${Math.max(210, cartao.offsetWidth - sobra * 1.15 - 2)}px`;
    }
  }

  // A figurinha grande inclina para onde o dedo (ou o mouse) está, como
  // uma figurinha de verdade virada contra a luz: o cartão gira em 3D e um
  // brilho corre por cima dele (o CSS faz o desenho com --rx, --ry, --gx e
  // --gy). No celular é arrastando o dedo por cima; ao soltar, ela volta.
  inclinarFigurinha(cartao) {
    if (!cartao || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const GIRO = 22;   // graus, no canto
    const mover = (e) => {
      const caixa = cartao.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - caixa.left) / caixa.width));
      const y = Math.min(1, Math.max(0, (e.clientY - caixa.top) / caixa.height));
      cartao.style.setProperty('--ry', `${((x - 0.5) * GIRO).toFixed(2)}deg`);
      cartao.style.setProperty('--rx', `${((0.5 - y) * GIRO).toFixed(2)}deg`);
      cartao.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      cartao.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      cartao.classList.add('inclinada');
    };
    const soltar = () => {
      cartao.classList.remove('inclinada');
      for (const v of ['--rx', '--ry', '--gx', '--gy']) cartao.style.removeProperty(v);
    };
    cartao.addEventListener('pointerdown', (e) => {
      // O dedo fica preso ao cartão enquanto arrasta, mesmo saindo dele.
      if (e.pointerType !== 'mouse') cartao.setPointerCapture?.(e.pointerId);
      mover(e);
    });
    cartao.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || cartao.hasPointerCapture?.(e.pointerId)) mover(e);
    });
    cartao.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') soltar(); });
    cartao.addEventListener('pointercancel', soltar);
    cartao.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') soltar(); });
  }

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

    // `powerTime` é o Sol: o dia dele é mais longo.
    this.powers[power.id] = power.duration * (this.character.powerTime ?? 1) * bonusNivel;
    this.powerDurations[power.id] = this.powers[power.id];
    if (power.id === 'shield') this.player.invulnerable = 0;   // para de piscar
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
    const parada = congelado || resultado || this.screen === 'bau';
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
    this.world.update(dt, worldSpeed, playing ? this.progress : 0, this.elapsed, { semItens });
    if (!congelado) {
      animateUnicorn(this.unicorn, this.elapsed, worldSpeed * 0.14, this.player.grounded, this.powers.feather > 0);
      this.updateEchoes(worldSpeed);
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

    this.renderer.render(this.scene, this.camera);
  }
}
