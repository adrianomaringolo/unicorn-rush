// O tempo de jogo por dia: o limite que os pais escolhem para cada perfil,
// o aviso quando faltam 2 minutos e a tela de quando o tempo acaba (a Uni
// brincando de bola: "hora de brincar sem o celular"). As contas e o que
// fica guardado estão em storage.js ("Tempo de jogo por dia") e o relógio
// em tempo.js.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { sfx } from '../audio.js';
import * as music from '../music.js';
import {
  activeProfile, listProfiles, tempoDoPerfil, definirLimite, marcarAvisoDeTempo, darTempoExtra,
  zerarTempoDeHoje, LIMITES_DE_TEMPO,
} from '../storage.js';
import { falarSempre } from '../speech.js';
import { t } from '../i18n.js';
import { iniciarRelogio } from '../tempo.js';
import { getFotosDaBrincadeira } from '../../models/portraits.js';
import { STATE, escapeHtml } from '../Game.js';

const AVISO = 120;   // segundos antes do fim: o aviso para ir terminando

// "15 min", "1 h", "1 h 30"
function minutos(m) {
  if (m < 60) return t('{n} min', { n: Math.round(m) });
  const h = Math.floor(m / 60);
  const resto = Math.round(m % 60);
  return resto ? t('{h} h {m}', { h, m: resto }) : t('{h} h', { h });
}

export const metodosDoTempo = {
  // Liga o relógio (uma vez, depois da primeira tela) e já confere: quem
  // reabre o jogo depois de o tempo acabar volta direto para a tela de
  // brincar sem o celular.
  iniciarLimiteDeTempo() {
    iniciarRelogio(() => this.conferirTempo());
    this.conferirTempo();
  },

  conferirTempo() {
    const perfil = activeProfile();
    if (!perfil) return;
    const tempo = tempoDoPerfil(perfil.id);
    if (this.bloqueado) {
      // Virou o dia, ou o adulto mudou o limite: libera sozinho — mas só se
      // a tela ainda é a do tempo esgotado (não tira o adulto do cantinho).
      if (tempo.restante > 0 && this.screen === 'tempo-esgotado') this.desbloquearTempo();
      return;
    }
    if (tempo.restante <= 0) {
      this.bloquearPorTempo();
      return;
    }
    if (tempo.restante <= AVISO && !tempo.avisado) {
      marcarAvisoDeTempo(perfil.id);
      sfx.key();
      // Escrito curto (a faixa do aviso é para frases curtas); falado inteiro.
      this.ui.toast(t('⏱️ Faltam 2 minutos!'));
      falarSempre(t('Faltam dois minutos! Vá terminando o que está fazendo.'));
    }
  },

  // O tempo acabou. Se estava correndo, a corrida para onde está (não dá
  // para continuar depois: ao liberar, volta para o lobby).
  bloquearPorTempo() {
    this.bloqueado = true;
    this.portaoAberto = false;
    this.fecharViewer?.();
    if (this.state === STATE.PLAYING) this.pararContagem?.();
    this.state = STATE.PAUSED;
    music.stop();
    this.screen = 'tempo-esgotado';
    this.ui.showPause(false);
    const fotos = getFotosDaBrincadeira();
    const titulo = t('Hora de brincar sem o celular!');
    const texto = t('A Uni foi brincar de bola. Vamos brincar também? Amanhã tem mais corrida!');
    this.ui.showOverlay({
      title: t('⏱️ Acabou o tempo de hoje'),
      html: `
        <div class="hora-de-brincar">
          <div class="hdb-palco">
            <img class="hdb-uni" src="${fotos.uni}" alt="" />
            <img class="hdb-bola" src="${fotos.bola}" alt="" />
            <span class="hdb-sombra"></span>
          </div>
          <p class="hdb-titulo">${titulo}</p>
          <p class="hdb-texto">${texto}</p>
        </div>`,
      buttons: [{ label: t('👑 Sou adulto'), secondary: true, onClick: () => this.portaoDoTempo() }],
      // Sem "voltar": a tela só sai pelo adulto, ou quando o tempo volta.
      grown: () => this.portaoDoTempo(),
    });
    falarSempre(`${titulo} ${texto}`);
  },

  desbloquearTempo() {
    this.bloqueado = false;
    this.portaoAberto = false;
    this.showHome();
  },

  // O portãozinho dos adultos na tela do tempo esgotado. Segurar a coroa
  // a criança aprende vendo; uma conta de vezes, não. Errou, volta.
  portaoDoTempo() {
    const a = 6 + Math.floor(Math.random() * 4);
    const b = 6 + Math.floor(Math.random() * 4);
    const certa = a * b;
    const opcoes = new Set([certa]);
    while (opcoes.size < 3) opcoes.add(certa + (Math.floor(Math.random() * 7) - 3) * (Math.random() < 0.5 ? 1 : a));
    const embaralhadas = [...opcoes].sort(() => Math.random() - 0.5);
    this.screen = 'tempo-portao';
    this.ui.showOverlay({
      title: t('👑 Só para adultos'),
      text: t('Quanto é {a} × {b}?', { a, b }),
      html: `<div class="portao-opcoes">${embaralhadas.map((n) => `<button class="portao-opcao" data-pick="${n}">${n}</button>`).join('')}</div>`,
      buttons: [{ label: t('⬅️ Voltar'), secondary: true, onClick: () => this.bloquearPorTempo() }],
      back: () => this.bloquearPorTempo(),
    });
    this.ui.bindExtra((qual) => {
      if (Number(qual) !== certa) {
        sfx.deny();
        this.bloquearPorTempo();
        return;
      }
      sfx.pick();
      this.portaoAberto = true;
      this.showTempoExtra();
    });
  },

  // Passou pelo portão: mais um pouco hoje, ou mudar a regra.
  showTempoExtra() {
    const perfil = activeProfile();
    const dar = (m) => {
      darTempoExtra(perfil.id, m);
      sfx.power();
      this.ui.toast(t('⏱️ Mais {tempo} hoje', { tempo: minutos(m) }));
      this.desbloquearTempo();
    };
    this.screen = 'tempo-extra';
    this.ui.showOverlay({
      title: t('⏱️ Tempo de {nome}', { nome: escapeHtml(perfil?.name || t('Amiguinho')) }),
      text: t('O tempo de hoje acabou. Quer dar mais um pouco, só hoje?'),
      buttons: [
        { label: t('➕ Mais 15 minutos hoje'), huge: true, onClick: () => dar(15) },
        { label: t('➕ Mais 30 minutos hoje'), onClick: () => dar(30) },
        { label: t('⏱️ Mudar o limite'), secondary: true, onClick: () => this.showLimiteDoPerfil(perfil.id, { voltar: () => this.showTempoExtra() }) },
        { label: t('⬅️ Voltar'), secondary: true, onClick: () => this.bloquearPorTempo() },
      ],
      back: () => this.bloquearPorTempo(),
    });
  },

  // No cantinho dos adultos: o limite de cada perfil e quanto já jogou hoje.
  showLimitesDeTempo() {
    this.screen = 'tempo-limites';
    const linhas = listProfiles().map((p) => {
      const tempo = tempoDoPerfil(p.id);
      const valor = tempo.limite === null
        ? t('sem limite')
        : t('{limite} por dia', { limite: minutos(tempo.limite) });
      return `
        <button class="ajuste" data-pick="${p.id}">
          <span class="ajuste-icone">${p.avatar}</span>
          <span class="ajuste-nome">${escapeHtml(p.name || t('Amiguinho'))}
            <small class="ajuste-sub">${t('hoje: {tempo}', { tempo: minutos(tempo.segundos / 60) })}</small></span>
          <span class="ajuste-valor">${valor}</span>
        </button>`;
    }).join('');
    this.ui.showOverlay({
      title: t('⏱️ Tempo por dia'),
      text: t('Quando faltarem 2 minutos o jogo avisa; quando acabar, ele pausa até amanhã.'),
      html: `<div class="ajustes">${linhas}</div>`,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showGrownUps() }],
      back: () => this.showGrownUps(),
    });
    this.ui.bindExtra((id) => { sfx.tap(); this.showLimiteDoPerfil(id); });
  },

  showLimiteDoPerfil(id, { voltar = () => this.showLimitesDeTempo() } = {}) {
    const perfil = listProfiles().find((p) => p.id === id);
    if (!perfil) return voltar();
    const tempo = tempoDoPerfil(id);
    this.screen = 'tempo-perfil';
    const opcao = (m) => `<button class="tempo-opcao${tempo.limite === m ? ' escolhido' : ''}" data-pick="${m ?? 'livre'}">`
      + `${m === null ? t('Sem limite') : minutos(m)}</button>`;
    this.ui.showOverlay({
      title: `${perfil.avatar} ${escapeHtml(perfil.name || t('Amiguinho'))}`,
      text: t('Hoje: {jogado} jogados.', { jogado: minutos(tempo.segundos / 60) })
        + (tempo.extra ? ` ${t('(+{extra} dados hoje)', { extra: minutos(tempo.extra) })}` : ''),
      html: `<div class="tempo-opcoes">${LIMITES_DE_TEMPO.map(opcao).join('')}</div>`,
      buttons: [
        { label: t('✅ Pronto'), huge: true, onClick: voltar },
        ...(tempo.segundos > 0 ? [{
          label: t('🔄 Zerar o tempo de hoje'),
          secondary: true,
          onClick: () => { zerarTempoDeHoje(id); this.conferirTempo(); this.showLimiteDoPerfil(id, { voltar }); },
        }] : []),
      ],
      back: voltar,
    });
    this.ui.bindExtra((qual) => {
      sfx.tap();
      definirLimite(id, qual === 'livre' ? null : Number(qual));
      // Se era o perfil travado e agora sobrou tempo, a tela de travado
      // sai quando o adulto voltar ao jogo (ver showHome).
      if (this.bloqueado && tempoDoPerfil(activeProfile()?.id).restante > 0) this.bloqueado = false;
      this.showLimiteDoPerfil(id, { voltar });
    });
    return undefined;
  },
};
