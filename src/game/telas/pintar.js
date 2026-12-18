// Pintar: a escolha do modo, a grade de desenhos e abrir um para pintar
// (a tela de pintar em si é telaPintura.js).
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import * as music from '../music.js';
import { CHARACTERS } from '../../models/characters.js';
import { sfx } from '../audio.js';
import { getSave, update } from '../storage.js';
import { speak } from '../speech.js';
import { t } from '../i18n.js';
import { DESENHOS as TODOS_OS_DESENHOS, DESENHO } from '../pintura.js';
import { desenhoDoCapitulo } from '../capitulos.js';
import { miniatura, amostraDoModo } from '../telaPintura.js';
import { STATE } from '../config.js';

const DESENHOS_ABERTOS = () => TODOS_OS_DESENHOS.filter(desenhoDoCapitulo);

export const metodosDaPintura = {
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
  },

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
  },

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
    const tiles = DESENHOS_ABERTOS().map((d) => {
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
  },

  // As miniaturas das páginas pintadas que ainda não estão prontas, uma de
  // cada vez (cada uma divide o desenho de novo). Se a criança sair da
  // grade no meio, para.
  async gerarMiniaturas(modo) {
    const chave = modo === 'numeros' ? 'pinturasNumeros' : 'pinturas';
    for (const d of DESENHOS_ABERTOS()) {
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
  },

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
  },
};
