// A primeira vez: escolher o idioma, o convite para ligar a voz e o
// convite para o modo Aprender depois da história. Ver "Como começa" no
// README.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { getTrackPortraits } from '../../models/trackPortraits.js';
import { TRACK_LIST } from '../tracks.js';
import { getSave, update } from '../storage.js';
import { falaLigou } from '../falas.js';
import { speak, canSpeak, setOn as setSpeech } from '../speech.js';
import { IDIOMAS, idioma, idiomaSugerido, setIdioma, t } from '../i18n.js';
import { STATE } from '../config.js';

export const metodosDasBoasVindas = {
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
  },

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
  },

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
  },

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
  },
};
