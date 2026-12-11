// A missão do dia e o baú arco-íris (as regras, sem tela, estão em
// missao.js): contar, a bolha do lobby, a tela da missão, abrir o baú com o
// prêmio subindo e o baú que aparece na pista.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import * as THREE from 'three';
import { COLORS } from '../config.js';
import { getChestPortrait } from '../../models/portraits.js';
import { FIGURINHA, createStickerCard } from '../../models/stickers.js';
import { ENFEITES, ENFEITE, montarEnfeiteSozinho } from '../../models/accessories.js';
import { enfeitesAbertos } from '../capitulos.js';
import { missaoDeHoje, diasSeguidos, contarNaMissao, sortearPremio, aplicarPremio, DIAS_PARA_O_BAU } from '../missao.js';
import { POWERUPS, POWERUP_LIST, createPowerup, ARCO_IRIS } from '../../models/powerups.js';
import { createKey, createHeart } from '../../models/collectibles.js';
import { createRainbowChest, colocarPremio, animarAbertura } from '../../models/chest.js';
import { sfx } from '../audio.js';
import { haptics } from '../haptics.js';
import { getSave, update } from '../storage.js';
import { speak } from '../speech.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';

// O tamanho do baú arco-íris no palco (ver animarBau). Os tempos e a
// subida do prêmio ficam em ABERTURA, em models/chest.js.
const BAU = { escala: 1.15 };

export const metodosDaMissao = {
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
  },

  // A bolha do lobby: o selo diz se há baú para abrir (🌈) ou se a missão
  // de hoje já foi (✅). Com baú guardado ela pulsa, como a da história nova.
  bolhaDaMissao(bolha) {
    const baus = this.save.baus || 0;
    const cumprida = missaoDeHoje(this.save).cumprida;
    const selo = baus ? '🌈' : cumprida ? '✅' : '';
    return bolha('missao', '🎯', t('Missão'), `mini missao${baus ? ' nova' : ''}`, selo);
  },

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
  },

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

    const premio = sortearPremio(this.save, { enfeites: enfeitesAbertos(ENFEITES), poderes: POWERUP_LIST, figurinhas: this.figurinhasParaOBau() });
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
  },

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
  },

  // Põe o baú no palco, com o prêmio escondido dentro dele.
  montarBau(modelo, nome) {
    this.tirarBau();
    const bau = createRainbowChest();
    bau.scale.setScalar(BAU.escala);
    colocarPremio(bau, modelo);
    this.scene.add(bau);
    this.bau = { modelo: bau, t: 0, nome };
  },

  tirarBau() {
    if (!this.bau) return;
    // Só a geometria do baú é dele; os materiais são do módulo, e o prêmio
    // (coração, chave, power-up) divide geometria com os itens da pista.
    const { modelo } = this.bau;
    this.scene.remove(modelo);
    modelo.userData.balanco.traverse((o) => { if (o.isMesh && o !== modelo.userData.luz) o.geometry.dispose(); });
    this.bau = null;
  },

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
  },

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
  },
};
