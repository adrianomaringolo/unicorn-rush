// As telas de escolher: o modo e a dificuldade, a grade de unicórnios e
// de pistas, a ficha de cada um (com o modelo para girar) e a revelação de
// quando um novo é liberado.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import * as music from '../music.js';
import { MODES, DIFFICULTIES, DIFFICULTY_LIST } from '../config.js';
import { CHARACTER_LIST, isFastOn } from '../../models/characters.js';
import { createViewer3d } from '../../models/viewer3d.js';
import { LEVEL_COUNT } from '../levels.js';
import { sfx } from '../audio.js';
import { update } from '../storage.js';
import { falaHistoria as montarFalaHistoria, falaPoder as montarFalaPoder, rapidasDaPista as rapidasDaPistaHtml, rapidasDoUnicornio, falaEhSua } from '../falas.js';
import { speak, isOn as speechOn } from '../speech.js';
import { withIcons, iconUrl } from '../icons.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';

// Quanto tempo o portal fica aberto antes de sair sozinho. Cabe a
// animação inteira (cadeado, portas, retrato, nome) e mais um respiro.
const REVEAL_TIME = 4600;

export const metodosDasEscolhas = {
  // As três brincadeiras, em figuras: cada card mostra como é a pista, e a
  // velocidade do Desafio sai no próprio card, sem abrir outra tela.
  showModePicker() {
    this.state = STATE.READY;
    this.screen = 'mode';
    this.ui.showPause(false);
    this.reset();

    const { unlocked, done } = this.trackLevels();
    // Mini-mapa das fases da pista escolhida: cheio = feita, contornada =
    // aberta, apagada = ainda não.
    const mapa = Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const numero = i + 1;
      const estado = done[numero] ? 'done' : numero <= unlocked ? 'open' : 'locked';
      return `<i class="map-dot ${estado}"></i>`;
    }).join('');

    const vitrine = {
      baby: '<span class="mode-strip">💗 ✨ 💗 ✨</span>',
      levels: `<span class="mode-strip">${mapa}</span>`,
      adventure: '<span class="mode-strip">🌵 💗 🪨 ⭐</span>',
    };
    const legenda = {
      baby: t('sem nada no caminho'),
      levels: t('{pista}: {feitas} de {total} fases',
        { pista: this.track.name, feitas: unlocked, total: LEVEL_COUNT }),
      adventure: t('com coisas no caminho e 3 vidas'),
    };

    const cards = Object.values(MODES).map((m) => {
      const escolhido = m.id === this.mode.id;
      const card = `<button class="mode-card${escolhido ? ' escolhido' : ''}"`
        + ` data-pick="modo:${m.id}" aria-pressed="${escolhido}">`
        + `<span class="mode-emoji">${m.emoji}</span>`
        + `<span class="mode-body">`
        + `<span class="mode-name">${m.name}</span>`
        + `${vitrine[m.id] || ''}`
        + `<span class="mode-hint">${legenda[m.id] || m.tagline}</span>`
        + `</span></button>`;
      // A velocidade abre dentro do próprio card escolhido — uma tela a menos.
      if (!m.difficulties || !escolhido) return card;
      const bolhas = DIFFICULTY_LIST.map((nivel) => (
        `<button class="speed${nivel.id === this.difficulty.id ? ' escolhido' : ''}"`
        + ` data-pick="vel:${nivel.id}" aria-pressed="${nivel.id === this.difficulty.id}">`
        + `<b>${nivel.emoji}</b>${t(nivel.name)}</button>`
      )).join('');
      return `${card}<div class="speeds">${bolhas}</div>`;
    }).join('');

    this.ui.showOverlay({
      hint: true,
      title: t('Como vamos brincar?'),
      html: `<div class="mode-list">${cards}</div>`,
      buttons: [{ label: t('▶️ JOGAR'), huge: true, arcoiris: true, onClick: () => this.playNow() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((valor) => {
      const [tipo, id] = valor.split(':');
      return tipo === 'vel' ? this.pickDifficulty(id) : this.pickMode(id);
    });
  },

  pickMode(id) {
    const modo = MODES[id];
    if (!modo) return;
    if (modo.id === this.mode.id) { sfx.tap(); return; }
    this.mode = modo;
    update((save) => { save.choices.mode = modo.id; });
    sfx.pick();
    speak(modo.name);
    this.showModePicker();
  },

  pickDifficulty(id) {
    const nivel = DIFFICULTIES[id];
    if (!nivel || nivel.id === this.difficulty.id) return;
    this.difficulty = nivel;
    update((save) => { save.choices.difficulty = nivel.id; });
    sfx.pick();
    speak(t(nivel.name));
    this.showModePicker();
  },

  // A grade das duas escolhas, montada do mesmo jeito: o que é seu, o que
  // está à venda (desbotado, com cadeado e preço) e um espaço vazio para
  // cada item que ainda não foi criado — a criança vê que tem mais vindo.
  gridHtml(kind) {
    const loja = this.shopOf(kind);
    const retratos = loja.retratos();
    const atualId = loja.atual().id;

    // Os extras (`extra`, ver characters.js) vão numa seção própria no fim da
    // grade: o elenco principal fecha primeiro, com os vagos de "em breve".
    const cartao = (item) => {
      const escolhido = item.id === atualId;
      const meu = this.isOwned(kind, item.id);
      const classes = ['cast-card', escolhido ? 'escolhido' : '', meu ? '' : 'trancado']
        .filter(Boolean).join(' ');
      // No trancado o preço ocupa o lugar do nome: é a informação que
      // importa nele, e o retrato continua à vista para dar vontade.
      const rodape = meu
        ? `${item.emoji} ${item.name}`
        // O que se conquista não mostra preço: mostra o troféu, senão
        // pareceria de graça (preço zero) para quem olha a grade.
        : item.earned
          ? '<span class="cast-price conquista">🏆</span>'
          : `<span class="cast-price">🔑 ${loja.preco(item)}</span>`;
      // Na grade de pistas, o ⚡ marca as que o unicórnio escolhido corre
      // mais rápido — inclusive nas trancadas, porque isso ajuda a decidir
      // qual comprar.
      const raio = kind === 'track' && isFastOn(this.character, item.id)
        ? `<span class="cast-fast" title="${this.character.name} corre mais rápido aqui">⚡</span>`
        : '';
      // Quem se conquista aparece como sombra: o Eco é invisível na
      // história, e a grade não pode entregar quem ele é antes da hora.
      const sombra = !meu && item.earned ? ' sombra' : '';
      return `<button class="${classes}" data-pick="${item.id}" aria-pressed="${escolhido}">`
        + `<img class="cast-face${sombra}" src="${retratos[item.id]}" alt="" />`
        + `${meu ? '' : '<span class="cast-lock">🔒</span>'}`
        + raio
        + `<span class="cast-name">${rodape}</span></button>`;
    };

    const principais = loja.lista.filter((item) => !item.extra);
    const extras = loja.lista.filter((item) => item.extra);
    const cartoes = principais.map(cartao);

    for (let i = principais.length; i < loja.slots; i++) {
      cartoes.push(`<button class="cast-card vazio" data-pick="vazio" aria-label="${t('ainda não existe')}">`
        + '<span class="cast-soon">?</span>'
        + `<span class="cast-name">${t('em breve')}</span></button>`);
    }

    if (extras.length) {
      cartoes.push(`<h3 class="cast-secao">${t('✨ Extras')}</h3>`, ...extras.map(cartao));
    }

    // O tipo vai na classe: no estilo do lobby a figurinha do unicórnio é
    // rosa e a da pista é azul, as mesmas cores das figurinhas da tela inicial.
    return `<div class="cast-grid ${kind}">${cartoes.join('')}</div>`;
  },

  // Um toque na grade abre a ficha — a mesma para quem já é seu e para quem
  // está à venda. Só o espaço vazio responde ali mesmo, porque não tem ficha
  // para abrir (e toque que não faz nada parece defeito).
  pickItem(kind, id, tile) {
    if (id === 'vazio') {
      sfx.deny();
      this.ui.shakeElement(tile);
      this.ui.toast(t('Esse ainda está sendo feito ✨'));
      return;
    }
    sfx.tap();
    // Onde a grade estava: quem fecha a ficha volta para a mesma fileira.
    this.gridScroll = this.ui.extraScroll();
    this.showItemSheet(kind, id);
  },

  // A linha abaixo do título, na grade de pistas: diz de quem é o ⚡ que
  // aparece nos cantinhos das miniaturas. A grade de unicórnios não tem
  // legenda — quem quiser saber quem é cada um abre a ficha dele.
  trackLegend() {
    return this.character.fast?.length
      ? t('⚡ {nome} corre mais rápido nas pistas marcadas', { nome: this.character.name })
      : this.track.tagline;
  },

  // Escolher unicórnio: uma tela só, com todos à vista. Tocar num retrato já
  // troca o modelo 3D atrás do cartão — sem ficha no meio do caminho e sem
  // confirmar: a escolha é a própria resposta.
  showCharacterPicker() {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'character';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);

    this.ui.showOverlay({
      picker: true,
      hint: true,
      title: t('Quem vai correr?'),
      html: this.gridHtml('character'),
      scroll: this.gridScrollOrNull(),
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id, tile) => this.pickItem('character', id, tile));
  },

  // A ficha de um unicórnio ou de uma pista. É a mesma tela nos dois casos —
  // o que muda é o botão embaixo:
  //
  //   já é seu ............ ✅ Escolher esse
  //   à venda, tem chaves .. 🔑 Trocar N chaves
  //   à venda, faltam ...... 🗺️ Buscar chaves (leva para onde elas nascem)
  //
  // É um momento, não um menu: retrato grande, a historinha inteira e um só
  // botão — que é onde a criança lê quem é aquele antes de escolher.
  showItemSheet(kind, id) {
    this.fecharViewer();
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    if (!item) return loja.voltar();

    this.state = STATE.READY;
    this.screen = 'sheet';
    this.ui.showPause(false);

    const meu = this.isOwned(kind, id);
    // Enquanto não for conquistado, ele é um mistério: nem nome, nem
    // história, nem poder, nem as pistas dele. É o que a história pede — na
    // página do livro ninguém sabe quem mora na torre.
    const oculto = !meu && !!item.earned;
    // Quem o palco mostra enquanto a ficha está aberta (ver atualizarProvador).
    this.fichaAberta = { kind, id, oculto };
    const preco = loja.preco(item);
    const tenho = this.wallet;
    const falta = preco - tenho;
    this.ui.setWallet(tenho, !meu);
    if (!oculto) speak(item.name);

    // Quem se conquista não tem botão de compra: tem o que falta fazer.
    const botao = !meu && item.earned
      ? {
        label: t('🏆 Liberte todos os amigos'),
        hint: t(this.missingFriends === 1
          ? 'falta 1 unicórnio para descobrir quem é'
          : 'faltam {n} unicórnios para descobrir quem é', { n: this.missingFriends }),
        huge: true,
        onClick: () => loja.voltar(),
      }
      : meu
      ? {
        label: t('✅ Escolher esse'),
        hint: item.id === loja.atual().id ? t('já é o escolhido') : loja.chamada(item),
        huge: true,
        onClick: () => { loja.aplicar(id); loja.voltar(); },
      }
      : falta > 0
        ? {
          label: t('🗺️ Buscar chaves'),
          hint: t(falta === 1
            ? 'ainda falta {n} · as chaves aparecem nas Fases'
            : 'ainda faltam {n} · as chaves aparecem nas Fases', { n: falta }),
          huge: true,
          onClick: () => this.goFindKeys(),
        }
        : {
          label: t('🔑 Trocar {preco} chaves', { preco }),
          hint: loja.chamada(item),
          huge: true,
          onClick: () => this.buyItem(kind, id),
        };

    // A característica especial dele. É o que responde "por que escolher
    // este?", então vem antes das pistas rápidas, que são o complemento.
    const poder = !oculto && kind === 'character' && item.power
      ? `<b>✨ ${item.power}</b>`
      : '';

    // As pistas em que ele corre mais rápido: é o que diferencia um
    // unicórnio do outro além da cor, então aparece na ficha.
    // (O parâmetro se chamava `t` e sombreava a função de tradução — foi por
    // isso que esta frase ficou em português no jogo em inglês.)
    // Na ficha da pista, o contrário: quem corre mais rápido **nela**. É a
    // mesma informação vista do outro lado, e é o que responde "por que
    // comprar esta?" — sem ela a pista era só uma paisagem.
    //
    // O Eco fica de fora enquanto for mistério: ele corre rápido na Bruma e
    // no Vilarejo, e o nome dele ali entregaria que existe um 22º.
    const possui = (c) => this.isOwned('character', c.id);
    const rapidasDaPista = kind === 'track' ? rapidasDaPistaHtml(item, possui) : '';

    const rapidas = !oculto && kind === 'character' ? rapidasDoUnicornio(item) : '';

    // O preço só aparece em quem ainda não é seu; na pista, o lugar dele é a
    // música, que é o outro jeito de reconhecer o cenário.
    const rodape = meu
      ? (kind === 'track' ? `<p class="shop-note">🎵 ${music.themeName(item.id)}</p>` : '')
      : item.earned
        ? `<p class="shop-price falta">${t('Ele não se compra: aparece quando <b>todos os amigos estiverem livres</b>')}</p>`
        : `<p class="shop-price${falta > 0 ? ' falta' : ''}">`
          + `${t('Custa <b>🔑 {preco}</b> · você tem <b>🔑 {tenho}</b>', { preco, tenho })}</p>`;

    // Ver de perto e girar: uma etiquetinha no canto do retrato, e não um
    // botão na fileira de baixo — ali embaixo mora a decisão da tela
    // (comprar, escolher, buscar chaves), e um segundo botão grande do lado
    // disputaria com ela. Não aparece para o mistério: o Eco não pode ser
    // examinado antes de ser encontrado.
    const ver3d = kind === 'character' && !oculto
      ? `<button class="ver3d" data-pick="ver3d" title="${t('Ver em 3D')}">🧊 3D</button>`
      : '';

    // Ouvir, para quem ainda não lê. Dois botões, porque são duas coisas
    // diferentes: quem é ele (a história) e o que ele faz (o poder e as
    // pistas). Quem já sabe a história e quer só saber o poder não precisa
    // ouvir tudo de novo.
    //
    // Só aparecem com a voz ligada — sem ela o botão não faria nada, e um
    // botão que não faz nada é pior que nenhum.
    //
    // As falas são montadas em falas.js (é lá também que saem os emoji e o
    // HTML).
    const falaHistoria = montarFalaHistoria(kind, item, oculto);
    const falaPoder = montarFalaPoder(kind, item, oculto, possui);

    const botaoOuvir = (qual) => `<button class="ouvir" data-pick="${qual}" title="${t('Ouvir')}">🔊</button>`;
    const ouvir = speechOn() ? botaoOuvir('ouvir') : '';
    const ouvirPoder = speechOn() && falaPoder ? botaoOuvir('ouvir-poder') : '';

    this.ui.showOverlay({
      picker: true,
      title: oculto ? '❓ ???' : `${item.emoji} ${item.name}`,
      html: `
        <div class="shop">
          <span class="shop-retrato">
            <img class="shop-face${oculto ? ' sombra' : ''}" src="${loja.retratos()[item.id]}" alt="" />
            ${ver3d}
          </span>
          ${!oculto && loja.subtitulo(item) ? `<p class="shop-title">${loja.subtitulo(item)}</p>` : ''}
          <p class="shop-story">${ouvir}${oculto
            ? t('Ninguém sabe quem é. Dizem que alguém espera na torre da neblina, e que só aparece no dia em que o último amigo sair de trás da porta dele.')
            : loja.descricao(item)}</p>
          ${poder ? `<p class="shop-power">${ouvirPoder}${poder}</p>` : ''}
          ${rapidas || rapidasDaPista
            ? `<p class="shop-fast">${poder ? '' : ouvirPoder}${rapidas || rapidasDaPista}</p>`
            : ''}
          ${rodape}
        </div>
      `,
      buttons: [botao],
      back: () => loja.voltar(),
    });

    this.ui.bindExtra((qual) => {
      if (qual === 'ver3d') { sfx.tap(); this.showItemViewer(kind, id); }
      if (qual === 'ouvir') { sfx.tap(); speak(falaHistoria); }
      if (qual === 'ouvir-poder') { sfx.tap(); speak(falaPoder); }
    });
  },

  // O unicórnio de perto, girando com o dedo.
  //
  // O retrato da ficha é sempre o mesmo perfil; aqui dá para ver o outro
  // lado da crina, a marca da anca e as asas por trás.
  showItemViewer(kind, id) {
    const loja = this.shopOf(kind);
    const item = loja.obter(id);
    if (!item || kind !== 'character') return this.showItemSheet(kind, id);

    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'viewer';
    this.ui.showPause(false);

    const voltar = () => this.showItemSheet(kind, id);

    this.ui.showOverlay({
      picker: true,
      title: `${item.emoji} ${item.name}`,
      html: '<div class="viewer-vaga"></div>'
        + `<p class="viewer-dica">${t('gire com o dedo ou o mouse')}</p>`,
      buttons: [{ label: t('⬅️ Voltar'), huge: true, onClick: voltar }],
      back: voltar,
    });

    // A tela 3D não cabe no `html` do cartão (é um <canvas> vivo, não texto),
    // então entra depois, na vaga deixada acima.
    const vaga = document.querySelector('#overlay-extra .viewer-vaga');
    if (!vaga) return;
    this.viewer = createViewer3d(item, {
      altura: Math.max(200, Math.min(340, Math.round(innerHeight * 0.4))),
    });
    vaga.appendChild(this.viewer.dom);
  },

  // O Eco chegando: o mesmo portal das outras conquistas, mas com confete —
  // é o último unicórnio do jogo, e o fim da história.
  revealEco() {
    const eco = CHARACTER_LIST.find((c) => c.earned);
    if (!eco) return this.showHome();
    // Já escolhido antes de o portal abrir: quando ele fechar, é o Eco que
    // está na pista.
    this.setCharacter(eco.id);
    this.ui.confetti();
    return this.revealUnlock('character', eco, () => {
      this.ui.toast(`${eco.emoji} ${t('{nome} veio correr com você!', { nome: eco.name })}`);
      this.showHome();
    });
  },

  // O portal se abrindo.
  //
  // Trocar chaves por um unicórnio ou uma pista é a maior conquista do jogo
  // — custa dezenas de corridas —, e antes disso era só um aviso passando na
  // tela. Agora é o portal do livro da história (a página "O segredo do
  // arco-íris") abrindo de verdade: o cadeado cede, as portas giram e lá
  // dentro está quem estava trancado, saindo do escuro para a cor.
  //
  // O desenho é todo CSS por cima do retrato que a grade já usa (ver
  // #reveal no style.css); aqui só se monta o quadro e se marca o tempo.
  revealUnlock(kind, item, aoFim) {
    const loja = this.shopOf(kind);
    const camada = document.getElementById('reveal');
    if (!camada) return aoFim();

    this.screen = 'reveal';
    this.ui.hideOverlay();

    // As faíscas saem do meio para fora, uma por direção.
    const faiscas = Array.from({ length: 10 }, (_, i) => {
      const angulo = (Math.PI * 2 * i) / 10 + 0.3;
      const raio = 120 + (i % 3) * 34;
      const atraso = 1.35 + (i % 5) * 0.05;
      return `<img class="portal-faisca" src="${iconUrl('✨')}" alt="" aria-hidden="true"`
        + ` style="--fx:${(Math.cos(angulo) * raio).toFixed(0)}px;`
        + `--fy:${(Math.sin(angulo) * raio).toFixed(0)}px;animation-delay:${atraso}s" />`;
    }).join('');

    camada.innerHTML = `
      <div class="portal">
        <div class="portal-arco"></div>
        <div class="portal-vao">
          <img class="portal-retrato${kind === 'track' ? ' lugar' : ''}" src="${loja.retratos()[item.id]}" alt="" />
          <div class="portal-luz"></div>
          <div class="portal-porta esq"></div>
          <div class="portal-porta dir"></div>
        </div>
        <div class="portal-selo">${withIcons(item.emoji)}</div>
        <svg class="portal-cadeado" viewBox="0 0 60 76" aria-hidden="true">
          <path class="cadeado-haste" d="M18 34 V22 a12 12 0 0 1 24 0 v12"
                fill="none" stroke="#e9a81c" stroke-width="8" stroke-linecap="round"/>
          <rect x="6" y="32" width="48" height="40" rx="9" fill="#ffd166" stroke="#c98f10" stroke-width="2.5"/>
          <circle cx="30" cy="48" r="6" fill="#a8760c"/>
          <path d="M30 52 l-3.5 12 h7 Z" fill="#a8760c"/>
        </svg>
        ${faiscas}
      </div>
      <p class="portal-nome">${withIcons(item.name)}<small>${loja.chamada(item)}</small></p>
    `;
    camada.hidden = false;
    camada.classList.remove('saindo');

    // O som acompanha o desenho: a chave girando quando o cadeado cede, a
    // fanfarra quando o retrato aparece.
    const chave = setTimeout(() => sfx.key(), 800);      // o cadeado cede
    const fanfarra = setTimeout(() => sfx.win(), 1450);   // o retrato aparece
    const fala = setTimeout(() => speak(falaEhSua(item, kind)), 2100);

    // Sai sozinho, ou no primeiro toque de quem já viu (e vai ver de novo a
    // cada compra — impaciência aqui é justa).
    let fechado = false;
    const fechar = () => {
      if (fechado) return;
      fechado = true;
      clearTimeout(chave);
      clearTimeout(fanfarra);
      clearTimeout(fala);
      clearTimeout(sozinho);
      camada.removeEventListener('click', fechar);
      removeEventListener('keydown', fechar);
      camada.classList.add('saindo');
      setTimeout(() => {
        camada.hidden = true;
        camada.innerHTML = '';
        camada.classList.remove('saindo');
        aoFim();
      }, 350);
    };
    const sozinho = setTimeout(fechar, REVEAL_TIME);
    // Um respiro antes de aceitar toque: senão o dedo que apertou "Trocar"
    // fecha o portal antes de ele abrir.
    setTimeout(() => {
      camada.addEventListener('click', fechar);
      addEventListener('keydown', fechar);
    }, 500);
  },

  // Escolher pista: a mesma tela da escolha de unicórnio, com o mesmo gesto
  // e a mesma grade. Repetir o padrão importa: a criança aprende uma vez e
  // usa nas duas.
  showTrackPicker() {
    this.state = STATE.READY;
    // A vitória e o fim de jogo calam a música (`music.cut`); toda tela de
    // escolha a traz de volta. Se o tema já está tocando, não reinicia.
    music.play(this.track.id);
    music.setSparkle(false);    // fora da corrida não há poder valendo
    this.screen = 'track';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);

    this.ui.showOverlay({
      picker: true,
      hint: true,
      title: t('Por onde vamos?'),
      // A legenda vai no `text`, que fica acima da grade e fora da área que
      // rola: embaixo de 15 miniaturas ela nunca seria lida.
      text: this.trackLegend(),
      html: this.gridHtml('track'),
      scroll: this.gridScrollOrNull(),
      buttons: [{ label: t('✅ Pronto'), huge: true, onClick: () => this.showHome() }],
      back: () => this.showHome(),
    });
    this.ui.bindExtra((id, tile) => this.pickItem('track', id, tile));
  },
};
