import { inject } from '@vercel/analytics';
import { Game } from './game/Game.js';
import { setIdioma, idiomaSugerido } from './game/i18n.js';
import { getSave } from './game/storage.js';
import { createUI } from './game/ui.js';
import { update, resetSave } from './game/storage.js';
import { watchUpdates } from './game/update.js';
import { CHARACTER_LIST } from './models/characters.js';
import { TRACK_LIST } from './game/tracks.js';
import { carregarRetratosGuardados } from './models/portraits.js';
import { carregarPistasGuardadas } from './models/trackPortraits.js';
import * as music from './game/music.js';
import { abrirCapitulo, capituloAberto } from './game/capitulos.js';

// Initialize Vercel Web Analytics
inject();

// O idioma antes de qualquer tela: os nomes dos unicórnios e das pistas
// vivem nos próprios dados, e é aqui que eles trocam. Quem ainda não
// escolheu joga no idioma que o aparelho sugere só até a primeira tela
// perguntar (ver Game.showFirstScreen) — nada é salvo antes disso.
setIdioma(getSave().idioma || idiomaSugerido(), { salvar: false });

const ui = createUI();
const game = new Game(document.querySelector('#scene'), ui);

// Os retratos dos unicórnios e das pistas que já foram tirados numa visita
// anterior (desta versão) vêm do aparelho: a abertura não fotografa tudo
// de novo. Se o cache demorar, segue sem ele (as fotos são tiradas).
await Promise.race([
  Promise.all([carregarRetratosGuardados(CHARACTER_LIST), carregarPistasGuardadas(TRACK_LIST)]),
  new Promise((r) => setTimeout(r, 1200)),
]);

// Na primeira vez de todas o jogo abre contando a história; depois de
// lida, abre direto no menu (o botão 📖 traz a história de volta).
game.showFirstScreen();

// O tempo de jogo por dia (ver telas/tempo.js): começa a contar agora, e
// quem reabre o jogo com o tempo esgotado volta direto para a tela de
// brincar sem o celular.
game.iniciarLimiteDeTempo();

// A tela de carregamento fica no ar pelo menos isto. Não é o tempo que o
// jogo precisa — é o tempo de dar para ver a Uni correndo (são umas duas
// voltas de passada; cada volta leva 1,33 s, ver scripts/gravar-uni.js).
const ESPERA_MINIMA = 3000;

// A tela de carregamento (ver #loading no index.html) sai quando as duas
// coisas já aconteceram:
//
//   1. o navegador pintou a primeira tela de verdade — dois quadros de
//      espera, porque ela ainda renderiza os retratos dos unicórnios e das
//      pistas, e apagar antes mostraria um pisca-pisca branco;
//   2. passaram os ESPERA_MINIMA. Com o jogo já em cache ele abre em poucas
//      centenas de milissegundos, e a animação só piscava: dava para ver que
//      *algo* apareceu, não o quê.
//
// Quando o carregamento demora mais que isso — primeira visita, celular
// devagar —, a conta dá zero e ninguém espera um milissegundo a mais.
requestAnimationFrame(() => requestAnimationFrame(() => {
  const falta = Math.max(0, ESPERA_MINIMA - performance.now());
  setTimeout(() => document.getElementById('loading')?.classList.add('pronto'), falta);
}));

// PWA: guarda o jogo no aparelho, para abrir offline e dar para instalar na
// tela inicial — e avisa quando existe versão nova esperando.
watchUpdates();

window.game = game; // útil para brincar no console

// Atalhos de teste, para o console do navegador:
//
//   chaves(500)   guarda 500 chaves mágicas (e salva)
//   chaves()      o mesmo, com 500
//   destravar()   libera todos os unicórnios e pistas de uma vez
//   capitulo(2)   abre o capítulo 2 neste aparelho (capitulo(1) fecha; sem número, mostra qual está)
//   zerar()       devolve o save ao começo (uma Uni, um Campo, zero chaves)
//   musicaLeve()  liga (ou, com false, desliga) o modo leve da música
//
// Não há tela para isso de propósito: são para quem está desenvolvendo, não
// para quem está jogando.
window.chaves = (quantas = 500) => {
  update((save) => { save.stats.keys = (save.stats.keys || 0) + quantas; });
  game.ui.setWallet(game.wallet, true);
  game.render();
  return `🔑 ${game.wallet}`;
};

window.destravar = () => {
  update((save) => {
    save.shop.characters = CHARACTER_LIST.map((c) => c.id);
    save.shop.tracks = TRACK_LIST.map((t) => t.id);
  });
  abrirCapitulo(2);
  game.render();
  return `${CHARACTER_LIST.length} unicórnios e ${TRACK_LIST.length} pistas liberados`;
};

window.capitulo = (n) => {
  if (n) abrirCapitulo(n);
  game.showHome();
  return `capítulo ${capituloAberto()} aberto`;
};

window.musicaLeve = (ligar = true) => (music.setLight(ligar)
  ? 'música em modo leve: sem reverb, sem harpinha, sem chimbal'
  : 'música completa');

window.zerar = () => {
  resetSave();
  location.reload();
};
