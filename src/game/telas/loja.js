// As lojas: a de poderes (subir o nível de um power-up com chaves) e a
// compra de unicórnio e de pista com chaves.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { MODES, COLORS } from '../config.js';
import { POWERUPS, POWERUP_LIST, powerLevelMultiplier, powerLevelCost } from '../../models/powerups.js';
import { sfx } from '../audio.js';
import { getSave, update } from '../storage.js';
import { falaEhSua } from '../falas.js';
import { STORY_END } from '../story.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';
import { formatSegundos } from '../texto.js';
import { TROCAS, trocarCoracoes } from '../troca.js';

export const metodosDaLoja = {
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
  // mas na loja, não atrás da coroa: gastar chave é brincadeira da criança,
  // não ajuste de adulto.
  showPowerShop() {
    return this.showLoja({ aba: 'poderes' });
  },

  // A loja: uma tela só, com abas — 🎀 enfeites (corações), ⬆️ poderes
  // (chaves) e 🔄 trocar (corações viram chaves e baús). Cada aba tem a sua
  // moeda no selo da carteira. Trocar de aba refaz a tela; o unicórnio do
  // palco fica como está.
  showLoja({ aba = 'enfeites', scroll = null } = {}) {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = aba === 'enfeites' ? 'enfeites' : `loja-${aba}`;
    this.ui.showPause(false);
    if (aba === 'poderes') this.ui.setWallet(this.wallet, true);
    else this.ui.setWallet(this.coracoes, true, '💗');

    const ABAS = [
      ['enfeites', t('🎀 Enfeites')],
      ['poderes', t('⬆️ Poderes')],
      ['trocar', t('🔄 Trocar')],
    ];
    const abas = `<div class="loja-abas" role="tablist">${ABAS.map(([id, nome]) => (
      `<button class="loja-aba${id === aba ? ' ativa' : ''}" role="tab" aria-selected="${id === aba}" data-pick="aba:${id}">${nome}</button>`
    )).join('')}</div>`;

    const corpo = { enfeites: () => this.htmlDosEnfeites(), poderes: () => this.htmlDosPoderes(), trocar: () => this.htmlDaTroca() }[aba]();
    const texto = {
      enfeites: '',
      poderes: t('Cada nível deixa o power-up mais forte para sempre — e sempre existe o próximo.'),
      trocar: t('Troque corações por chaves e baús arco-íris.'),
    }[aba];

    this.ui.showOverlay({
      picker: true,
      title: aba === 'enfeites' ? t('🎀 Loja · {nome}', { nome: this.character.name }) : t('🎀 Loja'),
      text: texto,
      html: abas + corpo,
      scroll,
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((qual, el) => {
      if (qual.startsWith('aba:')) { sfx.tap(); return this.showLoja({ aba: qual.slice(4) }); }
      if (qual.startsWith('trocar:')) return this.trocarCoracoes(qual.slice(7), el);
      if (aba === 'poderes') return this.levelUpPower(qual, el);
      return this.tocarEnfeite(qual, el);
    });
    if (aba === 'enfeites') this.pedirFotosDosEnfeites();
  },

  // A aba dos poderes: uma linha por power-up, com o nível e o custo.
  htmlDosPoderes() {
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
    return `<div class="ajustes">${linhas.map((l) => `
      <button class="ajuste${l.aviso ? ' aviso' : ''}" data-pick="${l.id}">
        <span class="ajuste-icone">${l.icone}</span>
        <span class="ajuste-nome">${l.nome}</span>
        <span class="ajuste-valor">${l.valor}</span>
      </button>`).join('')}</div>`;
  },

  // A aba de trocar: corações viram uma chave ou um baú arco-íris.
  htmlDaTroca() {
    const linha = (tipo, icone, nome, tenho) => {
      const { preco } = TROCAS[tipo];
      return `
      <button class="ajuste${this.coracoes < preco ? ' aviso' : ''}" data-pick="trocar:${tipo}">
        <span class="ajuste-icone">${icone}</span>
        <span class="ajuste-nome">${nome}<span class="ajuste-sub">${t('você tem {n}', { n: tenho })}</span></span>
        <span class="ajuste-valor">💗 ${preco}</span>
      </button>`;
    };
    return `<div class="ajustes">${linha('chave', '🔑', t('1 chave mágica'), this.wallet)}${linha('bau', '🎁', t('1 baú arco-íris'), this.save.baus || 0)}</div>`;
  },

  // Um toque numa troca: gasta os corações e entrega, ou chacoalha e diz
  // quantos faltam.
  trocarCoracoes(tipo, el) {
    const troca = TROCAS[tipo];
    if (!troca) return;
    let deu = false;
    if (this.coracoes >= troca.preco) update((save) => { deu = trocarCoracoes(save, tipo); });
    if (!deu) {
      sfx.deny();
      this.ui.shakeElement(el);
      this.ui.toast(t('💗 Faltam {n} corações', { n: troca.preco - this.coracoes }));
      return;
    }
    this.save = getSave();
    sfx.power();
    this.ui.toast(tipo === 'chave' ? t('🔑 Ganhou 1 chave!') : t('🎁 Ganhou 1 baú! Abra na bolha 🎁 do início'));
    this.showLoja({ aba: 'trocar' });
  },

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
    this.showLoja({ aba: 'poderes', scroll: this.ui.extraScroll() });
  },

  buyItem(kind, id) {
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    const preco = loja.preco(item);
    // Guardado *antes* da compra: é o que diz se foi esta que libertou o
    // último amigo.
    const faltavaAlguem = !this.storyEndUnlocked;
    const faltavaCap1 = !this.storyCap1Unlocked;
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

    // E no capítulo 1, esta compra libertou o último amigo dele? Então o
    // livro abre na página que fecha o capítulo.
    const fechouOCap1 = faltavaCap1 && this.storyCap1Unlocked;

    this.revealUnlock(kind, item, () => {
      this.ui.toast(`${item.emoji} ${falaEhSua(item, kind)}`);
      if (fechouOCap1) return this.showStory(this.storyBook.length - 1);
      if (!fechouOElenco) return loja.voltar();
      this.aposLivro = () => this.revealEco();
      return this.showStory(this.storyBook.length - STORY_END.length);
    });
  },

  // Faltou chave: em vez de um beco sem saída, leva direto para onde elas
  // nascem.
  goFindKeys() {
    this.mode = MODES.levels;
    update((save) => { save.choices.mode = 'levels'; });
    this.showLevels();
  },
};
