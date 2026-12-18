// Os perfis (mais de uma criança no mesmo aparelho): criar e editar,
// o trocador e o apagar, que é coisa de adulto. As regras do que fica
// guardado estão em storage.js. Ver "Perfis" no README.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { CHARACTER_LIST } from '../../models/characters.js';
import { unicorniosAbertos } from '../capitulos.js';
import { sfx } from '../audio.js';
import { listProfiles, activeProfile, createProfile, updateProfile, switchProfile, deleteProfile, MAX_PROFILES, resumoDoPerfil } from '../storage.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';
import { escapeHtml, nomeDoPerfil } from '../texto.js';

export const metodosDosPerfis = {
  // Nome e avatar de quem vai jogar. O avatar é um emoji, e a lista é a
  // mesma dos 22 unicórnios: já existe, já é do jeitinho do jogo, e
  // escolher um não precisa liberar nada — é só um retrato, não um
  // personagem para jogar.
  //
  // Sem `perfil`, cria um perfil **novo** (um irmão) e recarrega de
  // verdade — ver o comentário de `createProfile`, em storage.js. Com
  // `perfil`, **edita** o nome e/ou o avatar dele no lugar: como isso não
  // mexe em save nenhum, basta voltar para onde se estava.
  showCreateProfile({ perfil = null, voltar = null } = {}) {
    this.state = STATE.READY;
    this.screen = 'novo-perfil';
    this.ui.showPause(false);

    const avatares = unicorniosAbertos(CHARACTER_LIST).map((c) => c.emoji);
    let escolhido = perfil?.avatar || avatares[0];

    const html = `
      <div class="perfil-form">
        <input id="perfil-nome" class="perfil-nome-input" type="text" maxlength="16"
          placeholder="${t('Como você se chama?')}" autocomplete="off" autocapitalize="words"
          value="${escapeHtml(perfil?.name || '')}" />
        <p class="perfil-sub">${t('Escolha um avatar')}</p>
        <div class="perfil-avatares">
          ${avatares.map((emoji, i) => `
            <button class="avatar-opcao${emoji === escolhido ? ' escolhido' : ''}" data-pick="avatar:${i}">${emoji}</button>
          `).join('')}
        </div>
      </div>
    `;
    this.ui.showOverlay({
      title: perfil ? t('✏️ Editar perfil') : t('👋 Quem vai brincar?'),
      html,
      buttons: [{
        label: t('✅ Pronto'),
        huge: true,
        onClick: () => {
          const campo = document.getElementById('perfil-nome');
          // Em branco: perfil novo ganha o nome-modelo na hora; um perfil
          // editado volta a não ter nome próprio (`null`), e a tela
          // continua mostrando o modelo — traduzido, e não congelado no
          // idioma de quando alguém apagou o campo.
          const digitado = (campo?.value || '').trim().slice(0, 16) || null;
          if (perfil) {
            updateProfile(perfil.id, { name: digitado, avatar: escolhido });
            (voltar || (() => this.showHome()))();
            return;
          }
          createProfile(digitado || t('Amiguinho'), escolhido);
          // Perfil novo é save novo por completo — idioma, progresso, tudo.
          // Um recarregamento de verdade garante que nada do que estava na
          // tela sobra por engano. Ver o comentário de `switchProfile`, em
          // storage.js.
          location.reload();
        },
      }],
      back: voltar,
    });
    this.ui.bindExtra((qual, el) => {
      if (!qual.startsWith('avatar:')) return;
      sfx.tap();
      // O índice (e não o emoji) vai no atributo: emoji ali dentro seria
      // trocado pelo <img> do withIcons e quebraria as aspas do atributo.
      escolhido = avatares[Number(qual.slice('avatar:'.length))];
      document.querySelectorAll('.avatar-opcao.escolhido').forEach((b) => b.classList.remove('escolhido'));
      el.classList.add('escolhido');
    });
  },

  // "Quem vai brincar?": um retrato por perfil, um lápis para editar cada
  // um e um "+" para criar mais um — o Netflix dos unicórnios. Só existe a
  // partir do hub (não faz sentido trocar de criança no meio de uma
  // corrida), e trocar de perfil recarrega o jogo de verdade (ver
  // `switchProfile`, em storage.js).
  showProfileSwitcher() {
    this.state = STATE.READY;
    this.screen = 'perfis';
    this.ui.showPause(false);

    const perfis = listProfiles();
    const atual = activeProfile();
    // Um cartão por criança: o avatar grande, o nome, as fases vencidas (🏁,
    // não ⭐, que na corrida são as estrelinhas do caminho) e as chaves
    // (é assim que um irmão reconhece o seu sem ler) e o selo de quem está
    // jogando agora. O lápis fica no canto do cartão, grande o bastante
    // para o dedo, mas fora do botão de jogar.
    const cartao = (p) => {
      const nome = nomeDoPerfil(p);
      const { fases, chaves } = resumoDoPerfil(p.id);
      const eAtual = p.id === atual?.id;
      return `
        <div class="perfil-cartao${eAtual ? ' atual' : ''}">
          ${eAtual ? `<span class="perfil-cartao-selo">${t('Jogando agora')}</span>` : ''}
          <button class="perfil-cartao-jogar" data-pick="ir:${p.id}" aria-label="${t('Jogar como {nome}', { nome })}">
            <span class="perfil-cartao-avatar">${p.avatar}</span>
            <span class="perfil-cartao-nome">${nome}</span>
            <span class="perfil-cartao-numeros"><span>🏁 ${fases}</span><span>🔑 ${chaves}</span></span>
          </button>
          <button class="perfil-cartao-editar" data-pick="editar:${p.id}" aria-label="${t('Editar perfil')}">✏️</button>
        </div>`;
    };
    const html = `<div class="perfis-cartoes">
      ${perfis.map(cartao).join('')}
      ${perfis.length < MAX_PROFILES ? `
      <div class="perfil-cartao novo">
        <button class="perfil-cartao-jogar" data-pick="novo" aria-label="${t('Novo perfil')}">
          <span class="perfil-cartao-avatar">➕</span>
          <span class="perfil-cartao-nome">${t('Novo perfil')}</span>
        </button>
      </div>` : ''}
    </div>`;

    this.ui.showOverlay({
      title: t('Quem vai brincar?'),
      html,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((qual) => {
      sfx.tap();
      if (qual === 'novo') return this.showCreateProfile({ voltar: () => this.showProfileSwitcher() });
      if (qual.startsWith('editar:')) {
        const alvo = perfis.find((p) => p.id === qual.slice('editar:'.length));
        if (alvo) this.showCreateProfile({ perfil: alvo, voltar: () => this.showProfileSwitcher() });
        return;
      }
      const id = qual.slice('ir:'.length);
      if (id === atual?.id) return this.showHome();
      if (!switchProfile(id)) return;
      location.reload();
    });
  },

  // Apagar um perfil — dos adultos, nunca da criança: é a única ação do
  // jogo que perde progresso para sempre, sem volta. Cada perfil pede dois
  // toques, o mesmo jeito de "Recomeçar do zero" (ver showGrownUps): tocar
  // de novo no mesmo perfil confirma; tocar em outro só troca qual está
  // armado, sem apagar nada ainda.
  showDeleteProfile({ confirmandoId = null } = {}) {
    this.state = STATE.READY;
    this.screen = 'apagar-perfil';
    this.ui.showPause(false);

    const perfis = listProfiles();
    const linhas = perfis.map((p) => {
      const armado = confirmandoId === p.id;
      return {
        id: p.id,
        icone: armado ? '⚠️' : p.avatar,
        nome: nomeDoPerfil(p),
        valor: armado ? t('toque de novo') : t('apagar'),
        aviso: armado,
      };
    });

    const html = `<div class="ajustes">${linhas.map((l) => `
      <button class="ajuste${l.aviso ? ' aviso' : ''}" data-pick="${l.id}">
        <span class="ajuste-icone">${l.icone}</span>
        <span class="ajuste-nome">${l.nome}</span>
        <span class="ajuste-valor">${l.valor}</span>
      </button>`).join('')}</div>`;

    this.ui.showOverlay({
      title: t('🗑️ Apagar perfil'),
      text: t('Apaga o progresso todo desse perfil para sempre — não tem como desfazer.'),
      html,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showGrownUps() }],
      back: () => this.showGrownUps(),
    });

    this.ui.bindExtra((qual) => {
      sfx.tap();
      if (qual !== confirmandoId) return this.showDeleteProfile({ confirmandoId: qual });
      deleteProfile(qual);
      // Apagar troca (ou zera) quem está ativo — o mesmo motivo de
      // `switchProfile` pedir recarregamento de verdade, em storage.js.
      location.reload();
    });
  },
};
