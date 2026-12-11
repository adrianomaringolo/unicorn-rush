// O modo Aprender: a corrida de mentira com o unicórnio e a pista
// padrão, as aulas uma depois da outra (as falas estão em tutorial.js) e
// a volta para o que a criança tinha escolhido.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import * as music from '../music.js';
import { MODES, DEFAULT_MODE } from '../config.js';
import { CHARACTERS, DEFAULT_CHARACTER } from '../../models/characters.js';
import { TRACKS, DEFAULT_TRACK } from '../tracks.js';
import { LEVEL_COUNT } from '../levels.js';
import { sfx } from '../audio.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';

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

export const metodosDaLicao = {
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
  },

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
  },

  // Devolve o que a criança tinha escolhido antes da lição.
  restoreAfterTutorial() {
    if (!this.tutorialBack) return;
    const { character, track } = this.tutorialBack;
    this.tutorialBack = null;
    this.applyForRun(character, track);
  },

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
  },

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
  },

  // Bateu no obstáculo da aula. Devolve `true` se isso reprovou a aula.
  lessonMissed() {
    const l = this.licao;
    // A aula do ⚡ não é sobre desviar: bater nela não reprova nada.
    if (!l || !l.acao || l.acao === 'rapido') return false;
    l.feito = false;
    l.bateu = true;
    return true;
  },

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
  },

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
  },
};
