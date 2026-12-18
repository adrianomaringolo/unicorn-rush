// O livro da história. Por que a Uni corre sozinha atrás de chaves? A
// resposta é contada como livro infantil: uma figura grande em cima, duas
// ou três frases embaixo, e a página vira com um botão do tamanho da mão de
// uma criança. Aparece sozinho na primeira vez que o jogo abre, e depois
// fica no botão 📖 da tela inicial. Ver "A história" no README.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import * as music from '../music.js';
import { sfx } from '../audio.js';
import { update } from '../storage.js';
import { falaPagina } from '../falas.js';
import { speak, stop as stopSpeech } from '../speech.js';
import { t } from '../i18n.js';
import { createViewerInterrogacao } from '../../models/interrogacao.js';
import { STATE } from '../config.js';

export const metodosDaHistoria = {
  showStory(pagina = 0) {
    this.fecharViewer();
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
            ${folha.modelo
    ? '<div class="book-3d"></div>'
    : `<img class="book-img" src="${folha.image}" alt="" draggable="false" />`}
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

    // A página do capítulo 1 é um modelo 3D, não uma figura: monta no quadro.
    if (folha.modelo) {
      const quadro = document.querySelector('.book-3d');
      if (quadro) {
        this.viewer = createViewerInterrogacao(quadro);
        quadro.appendChild(this.viewer.dom);
      }
    }

    // Faltou o arquivo da ilustração (deploy pela metade, cache estragado)?
    // A página cai no desenho em SVG que mora no próprio story.js, em vez de
    // ficar um buraco no meio do livro.
    const figura = folha.modelo ? null : document.querySelector('.book-img');
    figura?.addEventListener('error', () => {
      const moldura = figura.closest('.book-art');
      figura.remove();
      moldura?.insertAdjacentHTML('afterbegin', folha.art());
    }, { once: true });

    // A próxima página já vai chegando: a virada fica instantânea, sem o
    // quadro em branco enquanto a imagem baixa.
    if (!ultima && livro[indice + 1].image) new Image().src = livro[indice + 1].image;

    // Para quem ainda não lê: a voz do aparelho conta a página em voz alta.
    speak(falaPagina(folha));
  },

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
  },

  goToPage(numero) {
    if (numero === this.storyPage) { sfx.tap(); return; }
    sfx.pick();
    this.showStory(numero);
  },

  // "Pular": para o adulto que já conhece a história, ou para a criança que
  // só quer correr. Vale o mesmo que ler até o fim — a história não volta a
  // aparecer sozinha, e o botão 📖 continua ali para quem mudar de ideia.
  skipStory() {
    sfx.tap();
    this.closeStory();
  },

  // Fechar o livro é o que marca a história como contada: quem viu até aqui
  // não precisa vê-la de novo toda vez que abrir o jogo.
  closeStory() {
    // Fechar no meio de uma página não deixa a voz terminando sozinha por
    // cima da tela seguinte.
    stopSpeech();
    this.fecharViewer();
    if (!this.save.storySeen) update((save) => { save.storySeen = true; });
    // Leu até a última página do livro completo: o 📖 para de piscar.
    if (this.storyEndUnlocked && this.storyPage >= this.storyBook.length - 1
        && !this.save.storyEndSeen) {
      update((save) => { save.storyEndSeen = true; });
    }
    if (this.storyCap1Unlocked && this.storyPage >= this.storyBook.length - 1
        && !this.save.storyCap1Seen) {
      update((save) => { save.storyCap1Seen = true; });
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
  },
};
