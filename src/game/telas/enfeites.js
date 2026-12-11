// A tela de enfeitar o unicórnio: a grade, o provador, a pergunta antes
// de gastar os corações, vestir e tirar. Ver "Enfeites" no README.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { miniaturaDeEnfeite, pedirMiniaturas } from '../../models/portraits.js';
import { ENFEITES as TODOS_OS_ENFEITES, ENFEITE, vestirEnfeites, VAGAS } from '../../models/accessories.js';
import { enfeitesAbertos } from '../capitulos.js';
import { sfx } from '../audio.js';
import { getSave, update, isTestMode } from '../storage.js';
import { speak } from '../speech.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';

// O que está à venda neste capítulo (ver capitulos.js).
const ENFEITES_ABERTOS = () => enfeitesAbertos(TODOS_OS_ENFEITES);

export const metodosDosEnfeites = {
  // O que um unicórnio está vestindo: { cabeca, rosto, pescoco }.
  vestindoDe(id) {
    return this.save.enfeites?.vestindo?.[id] || {};
  },

  temEnfeite(id) {
    return isTestMode() || (this.save.enfeites?.meus || []).includes(id);
  },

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
    // Cada seção tem o seu "Remover enfeite": devolve o unicórnio ao natural
    // naquela parte (ou, nas coleções de época, em todas as partes em que
    // ele estiver usando algo da coleção).
    const tirar = (grupo, lista) => {
      const ids = lista.map((e) => e.id);
      const nada = !ids.some((id) => vestindo[ENFEITE[id].vaga] === id);
      return `<button class="enfeites-tirar" data-pick="tirar:${grupo}"${nada ? ' disabled' : ''}>${t('🧹 Remover enfeite')}</button>`;
    };
    const secao = (titulo, lista, extra = '', grupo = extra.trim()) => (lista.length
      ? `<h3 class="enfeites-secao${extra}">${titulo}</h3>${tirar(grupo, lista)}${grade(lista)}` : '');
    const PARTES = {
      cabeca: t('🎩 Cabeça'), rosto: t('🕶️ Rosto'), pescoco: t('📿 Pescoço'), asas: t('🪶 Asas'),
      patas: t('🧦 Patas'), cauda: t('🎀 Cauda'), chifre: t('🦄 Chifre'),
    };
    const deSempre = ENFEITES_ABERTOS().filter((e) => !e.natal && !e.halloween);

    this.ui.showOverlay({
      picker: true,
      title: t('🎀 Enfeites de {nome}', { nome: this.character.name }),
      html: VAGAS.map((vaga) => secao(PARTES[vaga] || vaga, deSempre.filter((e) => e.vaga === vaga), '', vaga)).join('')
        + secao(t('🎃 Halloween'), ENFEITES_ABERTOS().filter((e) => e.halloween), ' halloween')
        + secao(t('🎄 Natal'), ENFEITES_ABERTOS().filter((e) => e.natal), ' natal'),
      scroll,
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id, el) => this.tocarEnfeite(id, el));
    this.pedirFotosDosEnfeites();
  },

  // Pede as fotos dos enfeites na ordem em que estão na tela, e põe cada
  // uma no lugar quando chega (se a tela ainda for a mesma).
  pedirFotosDosEnfeites(primeiro = null) {
    const ids = [...document.querySelectorAll('#overlay-extra img[data-enfeite]')].map((img) => img.dataset.enfeite);
    if (primeiro) ids.unshift(primeiro);
    pedirMiniaturas([...new Set(ids)], (id, url) => {
      for (const img of document.querySelectorAll(`#overlay-extra img[data-enfeite="${id}"]`)) {
        if (img.getAttribute('src') !== url) img.src = url;
      }
    }, { limpar: true });
  },

  // Depois de vestir ou tirar, a grade continua a mesma: só muda qual
  // cartão está aceso. Refazer a tela inteira a cada toque (mais de cem
  // cartões com foto) é o que travava no celular.
  marcarEnfeitesVestidos() {
    const vestindo = this.vestindoDe(this.character.id);
    for (const botao of document.querySelectorAll('#overlay-extra .enfeites-tirar')) {
      botao.disabled = !this.enfeitesDoGrupo(botao.dataset.pick.slice(6)).some((e) => vestindo[e.vaga] === e.id);
    }
    for (const cartao of document.querySelectorAll('#overlay-extra .cast-card[data-pick]')) {
      const enfeite = ENFEITE[cartao.dataset.pick];
      if (!enfeite) continue;
      const usando = vestindo[enfeite.vaga] === enfeite.id;
      cartao.classList.toggle('escolhido', usando);
      cartao.setAttribute('aria-pressed', String(usando));
    }
  },

  // Um toque num enfeite da grade:
  //
  //   está usando ......... tira
  //   é seu ............... veste (e tira o que estava na mesma vaga)
  //   dá para comprar ..... pergunta antes (ver confirmarEnfeite)
  //   faltam corações ..... chacoalha e diz quantos faltam
  tocarEnfeite(id, el) {
    if (id.startsWith('tirar:')) return this.tirarEnfeitesDoGrupo(id.slice(6));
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
  },

  // Os enfeites de um grupo da tela: uma vaga, ou 'halloween' / 'natal'.
  enfeitesDoGrupo(grupo) {
    if (grupo === 'halloween' || grupo === 'natal') return ENFEITES_ABERTOS().filter((e) => e[grupo]);
    return ENFEITES_ABERTOS().filter((e) => e.vaga === grupo && !e.natal && !e.halloween);
  },

  // "Remover enfeite": tira tudo o que o unicórnio veste naquele grupo e
  // ele volta ao visual original.
  tirarEnfeitesDoGrupo(grupo) {
    const personagem = this.character.id;
    const vestindo = this.vestindoDe(personagem);
    const usados = this.enfeitesDoGrupo(grupo).filter((e) => vestindo[e.vaga] === e.id);
    if (!usados.length) return;
    sfx.tap();
    update((save) => {
      const atual = { ...(save.enfeites.vestindo?.[personagem] || {}) };
      for (const e of usados) atual[e.vaga] = null;
      save.enfeites.vestindo = { ...(save.enfeites.vestindo || {}), [personagem]: atual };
    });
    this.save = getSave();
    vestirEnfeites(this.unicorn, this.vestindoDe(personagem));
    this.applyTrackGlow();
    this.marcarEnfeitesVestidos();
  },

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
  },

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
  },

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
  },
};
