// O cantinho dos adultos (segurar a coroa 👑) e o que mora nele: voz,
// instalar, modo teste, sobre, estatísticas e o aviso de versão nova.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { MODES, DEFAULT_MODE } from '../config.js';
import { CHARACTERS, CHARACTER_LIST } from '../../models/characters.js';
import { TRACKS, TRACK_LIST } from '../tracks.js';
import { pistasAbertas, unicorniosAbertos } from '../capitulos.js';
import { LEVEL_COUNT } from '../levels.js';
import { POWERUP_LIST } from '../../models/powerups.js';
import { sfx } from '../audio.js';
import { getSave, update, resetSave, isTestMode, setTestMode, modoTestePermitido } from '../storage.js';
import { falaApresentacao, falaLigou } from '../falas.js';
import { canInstall, needsManualInstall, promptInstall } from '../install.js';
import { speak, canSpeak, isOn as speechOn, setOn as setSpeech, vozesDoIdioma, nomeDaVoz, escolherVoz } from '../speech.js';
import { idioma, idiomaInfo, t } from '../i18n.js';
import { VERSION } from '../version.js';
import { hasUpdate, applyUpdate, updateVersion } from '../update.js';
import { STATE } from '../config.js';

export const metodosDosAdultos = {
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
    // Com o tempo do dia esgotado, a coroa sozinha não basta: segurar ela a
    // criança aprende vendo. Pede a conta do portão (telas/tempo.js).
    if (this.bloqueado && !this.portaoAberto) return this.portaoDoTempo();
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
      { id: 'tempo', icone: '⏱️', nome: t('Tempo por dia'), valor: '' },
      { id: 'copia', icone: '💾', nome: t('Guardar cópia'), valor: '' },
      { id: 'restaurar', icone: '📂', nome: t('Restaurar cópia'), valor: '' },
      modoTestePermitido() && {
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
      if (qual === 'tempo') return this.showLimitesDeTempo();
      if (qual === 'copia') return this.guardarCopia();
      if (qual === 'restaurar') return this.restaurarCopia();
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
  },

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
  },

  toggleSpeech() {
    const ligado = setSpeech(!speechOn());
    update((save) => { save.speech = ligado; });
    if (ligado) speak(falaLigou());
    this.showGrownUps();
  },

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
  },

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
  },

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
  },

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
  },

  // Troca para a versão nova. O recarregamento acontece quando o service
  // worker novo assume de verdade (ver src/game/update.js).
  applyUpdate() {
    this.ui.toast(t('🔄 Atualizando…'));
    if (!applyUpdate()) this.ui.toast(t('Já está na versão mais nova ✨'));
  },

  // Liga e desliga o modo teste. Recarrega de propósito: ao ligar, para a
  // sessão começar limpa; ao desligar, para jogar fora tudo o que aconteceu
  // durante o teste, que só existia na memória.
  toggleTestMode() {
    const ligado = setTestMode(!isTestMode());
    this.ui.toast(ligado ? t('🧪 Modo teste ligado') : t('🧪 Modo teste desligado'));
    setTimeout(() => location.reload(), 500);
  },

  // Quantas fases já foram concluídas somando todas as pistas.
  levelsDone() {
    return Object.values(this.save.levels)
      .reduce((total, fases) => total + Object.keys(fases.done || {}).length, 0);
  },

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
        ${tile(`${this.levelsDone()}/${LEVEL_COUNT * pistasAbertas(TRACK_LIST).length}`, t('fases feitas'), '🗺️')}
      </div>
      <p class="stats-title">${t('Corridas em cada pista')}</p>
      <div class="stats-rows">${bars(pistasAbertas(TRACK_LIST), stats.plays)}</div>
      <p class="stats-title">${t('Corridas com cada unicórnio')}</p>
      <div class="stats-rows">${bars(unicorniosAbertos(CHARACTER_LIST), stats.chars)}</div>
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
  },
};
