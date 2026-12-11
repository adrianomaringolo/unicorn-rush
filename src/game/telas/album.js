// O álbum de figurinhas: qual figurinha nasce na corrida, o que o baú pode
// dar, pegar o cartão na pista, a tela do álbum e a figurinha aberta grande
// (que inclina com o dedo). Ver "Álbum de figurinhas" no README.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { fotoDeFigurinha, pedirFotosDeFigurinhas } from '../../models/portraits.js';
import { FIGURINHAS, FIGURINHA, figurinhasDaPista, FIGURINHAS_PRATEADAS, colecaoDe, PREMIO, STICKERS_PER_PAGE } from '../../models/stickers.js';
import { TRACKS, TRACK_LIST } from '../tracks.js';
import { pistasAbertas, soObjetos } from '../capitulos.js';
import { sfx } from '../audio.js';
import { getSave, update, isTestMode } from '../storage.js';
import { speak } from '../speech.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';

export const metodosDoAlbum = {
  // Qual figurinha nasce nesta corrida. Três montes, cada um com o seu
  // peso: a dourada desta pista, a arco-íris desta pista e a prateada (de
  // qualquer unicórnio, que nasce em qualquer pista). Só entram os montes
  // que ainda têm alguma faltando.
  //
  // A arco-íris vem **na ordem**: é sempre o próximo capítulo da história
  // da pista, para ela ir sendo contada do começo.
  sortearFigurinhaDaCorrida() {
    const falta = (lista) => lista.filter((f) => !this.temFigurinha(f.id));
    const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const montes = [
      [0.5, falta(figurinhasDaPista(this.track.id, 'dourada')), sorteia],
      // Sem o capítulo 2 aberto o álbum é só de objetos (ver capitulos.js).
      [0.3, soObjetos() ? [] : falta(figurinhasDaPista(this.track.id, 'arcoiris')), (lista) => lista[0]],
      [0.2, soObjetos() ? [] : falta(FIGURINHAS_PRATEADAS), sorteia],
    ].filter(([, lista]) => lista.length);
    if (!montes.length) return null;
    let sorte = Math.random() * montes.reduce((soma, [peso]) => soma + peso, 0);
    for (const [peso, lista, escolhe] of montes) {
      sorte -= peso;
      if (sorte < 0) return escolhe(lista).id;
    }
    const [, lista, escolhe] = montes[montes.length - 1];
    return escolhe(lista).id;
  },

  // As figurinhas que um baú pode dar: as que faltam das pistas abertas
  // (da arco-íris, só o próximo capítulo de cada história) e as prateadas.
  figurinhasParaOBau() {
    const falta = (lista) => lista.filter((f) => !this.temFigurinha(f.id));
    const abertas = pistasAbertas(TRACK_LIST).filter((p) => this.isOwned('track', p.id));
    return [
      ...abertas.flatMap((p) => falta(figurinhasDaPista(p.id, 'dourada'))),
      ...(soObjetos() ? [] : [
        ...abertas.map((p) => falta(figurinhasDaPista(p.id, 'arcoiris'))[0]).filter(Boolean),
        ...falta(FIGURINHAS_PRATEADAS),
      ]),
    ];
  },

  // A figurinha acabou de ser colada (`nova`): se ela fechou a coleção dela
  // — a página dourada da pista, a história arco-íris ou as prateadas —,
  // vem o prêmio em chaves. Devolve quantas chaves deu (0 se não fechou).
  premiarColecao(figurinha, nova) {
    if (!nova || !colecaoDe(figurinha).every((f) => this.temFigurinha(f.id))) return 0;
    const chaves = PREMIO[figurinha.tipo];
    update((save) => { save.stats.keys = (save.stats.keys || 0) + chaves; });
    this.save = getSave();
    this.ui.setWallet(this.wallet, false);
    return chaves;
  },

  // A frase de quando ela fecha a coleção.
  fraseDeColecaoCompleta(figurinha, n) {
    if (figurinha.tipo === 'arcoiris') return t('🌈 História completa! +{n} chaves', { n });
    if (figurinha.tipo === 'prateada') return t('📒 Todos os unicórnios prateados! +{n} chaves', { n });
    return t('📒 Página completa! +{n} chaves', { n });
  },

  // Pegou o cartão: a figurinha vai para o álbum. Se ela fechou a coleção
  // dela, vem junto o prêmio em chaves.
  collectSticker(entity, index) {
    const figurinha = FIGURINHA[entity.userData.figurinha];
    const cor = { prateada: 0xdfe8f7, arcoiris: 0xff9ad5 }[figurinha?.tipo] ?? 0xffd166;
    this.world.burst(entity.position, cor);
    this.world.group.remove(entity);
    this.world.entities.splice(index, 1);
    if (!figurinha) return;

    const nova = !this.temFigurinha(figurinha.id);
    update((save) => {
      save.figurinhas = { ...(save.figurinhas || {}), [figurinha.id]: (save.figurinhas?.[figurinha.id] || 0) + 1 };
      // Nova: ganha o selo na bolha do álbum até ela abrir o álbum.
      if (nova) save.figurinhasNovas = [...(save.figurinhasNovas || []), figurinha.id];
    });
    this.save = getSave();
    this.ui.pop();

    const chaves = this.premiarColecao(figurinha, nova);
    if (chaves) {
      sfx.key();
      this.ui.toast(this.fraseDeColecaoCompleta(figurinha, chaves));
    } else {
      sfx.star();
      this.ui.toast(figurinha.tipo === 'prateada'
        ? t('📒 Figurinha prateada: {nome}!', { nome: figurinha.name })
        : figurinha.tipo === 'arcoiris'
          ? t('🌈 Figurinha arco-íris: {nome}!', { nome: figurinha.name })
          : t('📒 Figurinha nova: {nome}!', { nome: figurinha.name }));
    }
    speak(figurinha.name);
  },

  // No álbum: a colada aparece, e no modo teste aparecem todas (para ver
  // as fotos e os textos sem ter de achar uma por uma). O sorteio da
  // corrida continua olhando só as coladas de verdade.
  figurinhaAMostra(id) {
    return isTestMode() || this.temFigurinha(id);
  },

  temFigurinha(id) {
    return (this.save.figurinhas?.[id] || 0) > 0;
  },

  // O álbum inteiro numa tela que rola. Em cima, os unicórnios prateados;
  // depois uma seção por pista, com a página dourada (os quatro modelos) e a
  // história arco-íris (os quatro capítulos). Abre na seção da pista
  // escolhida agora; voltando de uma figurinha (`scroll`), volta para onde
  // estava.
  //
  // As fotos são tiradas só quando a seção aparece na tela (um
  // IntersectionObserver): fotografar todas de uma vez travava a abertura.
  // Até lá a seção mostra os cartões vazios.
  showAlbum(scroll = null) {
    this.fecharViewer();
    this.state = STATE.READY;
    this.screen = 'album';
    this.ui.showPause(false);
    this.ui.setWallet(this.wallet, true);
    this.albumObserver?.disconnect();

    // As figurinhas que chegaram desde a última visita (`figurinhasNovas`,
    // o número no selo da bolha) ganham a fitinha "Nova!". Ao abrir o
    // álbum elas deixam de ser novas no save — o selo some —, mas a fitinha
    // fica enquanto ela não voltar ao lobby (`novasNoAlbum`), inclusive
    // depois de abrir uma e voltar.
    const chegaram = this.save.figurinhasNovas || [];
    if (chegaram.length) {
      this.novasNoAlbum = new Set([...(this.novasNoAlbum || []), ...chegaram]);
      update((save) => { save.figurinhasNovas = []; });
      this.save = getSave();
    }
    const novas = this.novasNoAlbum || new Set();

    // Sem o capítulo 2: só as douradas (objetos) das pistas abertas.
    const doAlbum = soObjetos()
      ? FIGURINHAS.filter((f) => f.tipo === 'dourada' && pistasAbertas([{ id: f.pista }]).length)
      : FIGURINHAS;
    const total = doAlbum.filter((f) => this.figurinhaAMostra(f.id)).length;
    const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    const slot = (f) => {
      const tem = this.figurinhaAMostra(f.id);
      const nova = tem && novas.has(f.id);
      return `<button class="album-slot ${f.tipo}${tem ? ' tem' : ''}${nova ? ' nova' : ''}" data-pick="f:${f.id}" aria-label="${tem ? f.name : '?'}">`
        + `<img class="album-foto" data-figurinha="${f.id}" src="${fotoDeFigurinha(f.id) || VAZIO}" alt="" />`
        + (nova ? `<span class="album-nova">${t('Nova!')}</span>` : '')
        + `<span class="album-nome">${tem ? f.name : '?'}</span></button>`;
    };
    const contagem = (lista) => lista.filter((f) => this.figurinhaAMostra(f.id)).length;

    const pratas = FIGURINHAS_PRATEADAS;
    const nPratas = contagem(pratas);
    const secaoPrata = soObjetos() ? '' : `<section class="album-secao prateada${nPratas === pratas.length ? ' completa' : ''}" data-secao="prata">`
      + `<h3 class="album-pista">${t('🦄 Unicórnios prateados')}`
      + `<span class="album-quantas">${nPratas}/${pratas.length}</span></h3>`
      + `<div class="album-grade">${pratas.map(slot).join('')}</div>`
      + `<p class="album-conta">${nPratas === pratas.length ? t('✨ Coleção completa!') : t('Os cartões prateados aparecem correndo em qualquer pista')}</p></section>`;

    const secoes = pistasAbertas(TRACK_LIST).map((pista) => {
      const douradas = figurinhasDaPista(pista.id, 'dourada');
      const historia = soObjetos() ? [] : figurinhasDaPista(pista.id, 'arcoiris');
      const nDouradas = contagem(douradas);
      const nHistoria = contagem(historia);
      const aberta = this.isOwned('track', pista.id);
      const completa = nDouradas === douradas.length && nHistoria === historia.length;
      const soDouradas = soObjetos();
      const rodape = completa
        ? t('✨ Página completa!')
        : aberta
          ? (soDouradas ? t('Os cartões dourados aparecem correndo nesta pista') : t('Os cartões dourados e arco-íris aparecem correndo nesta pista'))
          : t('🔒 Abra esta pista para achar as figurinhas dela');
      return `<section class="album-secao${completa ? ' completa' : ''}" data-secao="${pista.id}">`
        + `<h3 class="album-pista">${pista.emoji} ${pista.name}`
        + `<span class="album-quantas">${nDouradas + nHistoria}/${douradas.length + historia.length}</span></h3>`
        + `<div class="album-grade">${douradas.map(slot).join('')}</div>`
        + (soDouradas ? '' : `<h4 class="album-historia">${t('🌈 A história')} <span>${nHistoria}/${historia.length}</span>`
        // Com os quatro capítulos, a história vira um livrinho (lerHistoria).
        + (nHistoria === historia.length ? `<button class="album-ler" data-pick="ler:${pista.id}">${t('📖 Ler')}</button>` : '')
        + '</h4>'
        + `<div class="album-grade">${historia.map(slot).join('')}</div>`)
        + `<p class="album-conta">${rodape}</p></section>`;
    }).join('');

    this.ui.showOverlay({
      title: t('📒 Álbum · {n} de {total}', { n: total, total: doAlbum.length }),
      html: `<div class="album">${secaoPrata}${secoes}</div>`,
      buttons: [{ label: t('⬅️ Voltar'), onClick: () => this.showHome() }],
      back: () => this.showHome(),
      scroll: scroll ?? 0,
    });
    if (scroll === null) {
      // Abre onde está a novidade (a primeira figurinha nova), ou na pista
      // escolhida.
      const primeira = doAlbum.find((f) => novas.has(f.id));
      const secao = primeira ? (primeira.tipo === 'prateada' ? 'prata' : primeira.pista) : this.track.id;
      document.querySelector(`.album-secao[data-secao="${secao}"]`)?.scrollIntoView({ block: 'start' });
    }

    // A foto de cada seção é pedida quando ela chega perto da tela, e
    // chega aos poucos (ver filaDeFotos, em portraits.js): o pedido da seção
    // que acabou de aparecer passa na frente. O álbum de antes, se ainda
    // tinha foto na fila, é esquecido.
    pedirFotosDeFigurinhas([], () => {}, { limpar: true });
    const porFoto = (id, url) => {
      for (const img of document.querySelectorAll(`#overlay-extra img[data-figurinha="${id}"]`)) {
        if (img.getAttribute('src') !== url) img.src = url;
      }
    };
    const revelar = (secao) => {
      const ids = [...secao.querySelectorAll('img[data-figurinha]')].map((img) => img.dataset.figurinha);
      pedirFotosDeFigurinhas(ids, porFoto);
    };
    const secoesNaTela = document.querySelectorAll('.album-secao');
    if (typeof IntersectionObserver === 'undefined') {
      secoesNaTela.forEach(revelar);
    } else {
      this.albumObserver = new IntersectionObserver((vistas, observador) => {
        for (const vista of vistas) {
          if (!vista.isIntersecting) continue;
          revelar(vista.target);
          observador.unobserve(vista.target);
        }
      }, { rootMargin: '200px 0px' });
      secoesNaTela.forEach((secao) => this.albumObserver.observe(secao));
    }

    this.ui.bindExtra((qual, el) => {
      if (qual.startsWith('ler:')) { sfx.tap(); this.lerHistoria(qual.slice(4), 0, this.ui.extraScroll()); return; }
      if (!qual.startsWith('f:')) return;
      const id = qual.slice(2);
      if (this.figurinhaAMostra(id)) { sfx.tap(); this.showFigurinha(id, this.ui.extraScroll()); return; }
      // A que falta não abre: chacoalha e diz onde ela se acha.
      const f = FIGURINHA[id];
      el.classList.remove('nao');
      void el.offsetWidth;
      el.classList.add('nao');
      if (f.tipo === 'prateada') {
        this.ui.toast(t('📒 Ache correndo em qualquer pista!'));
        return;
      }
      const pista = TRACKS[f.pista];
      const anterior = f.tipo === 'arcoiris' && figurinhasDaPista(f.pista, 'arcoiris').some((o) => o.ordem < f.ordem && !this.figurinhaAMostra(o.id));
      this.ui.toast(!this.isOwned('track', pista.id)
        ? t('🔒 Abra esta pista para achar as figurinhas dela')
        : anterior
          ? t('🌈 A história vem em ordem: ache antes o capítulo que falta')
          : t('📒 Ache correndo na pista {pista}!', { pista: pista.name }));
    });
  },

  // Uma figurinha do álbum, grande: o cartão com a foto, o nome, a
  // história e o número dela na coleção. Voltar devolve o álbum rolado onde
  // estava. A moldura é da cor do tipo (dourada, prateada ou arco-íris).
  // A história arco-íris completa de uma pista, como livrinho: os quatro
  // capítulos em sequência, cada um com a foto e o texto lido em voz alta,
  // e botões de virar a página. É a figurinha grande, com navegação.
  lerHistoria(pistaId, pagina, scroll) {
    const capitulos = figurinhasDaPista(pistaId, 'arcoiris');
    const f = capitulos[pagina];
    if (!f) return this.showAlbum(scroll);
    this.showFigurinha(f.id, scroll, { pagina, total: capitulos.length, pistaId });
  },

  showFigurinha(id, scroll, livro = null) {
    const f = FIGURINHA[id];
    const pista = TRACKS[f.pista];
    const foto = fotoDeFigurinha(f.id) || '';
    const numero = f.tipo === 'prateada'
      ? `${f.ordem + 1} / ${FIGURINHAS_PRATEADAS.length}`
      : f.tipo === 'arcoiris'
        ? t('Capítulo {n} de {total}', { n: f.ordem + 1, total: STICKERS_PER_PAGE })
        : `${f.ordem + 1} / ${STICKERS_PER_PAGE}`;
    this.screen = 'figurinha';
    this.ui.showOverlay({
      title: livro ? `📖 ${pista.name}` : f.tipo === 'prateada' ? t('🦄 Unicórnios prateados') : `${pista.emoji} ${pista.name}`,
      html: `
        <div class="figurinha-palco">
          <div class="figurinha-grande ${f.tipo}">
            <img class="figurinha-foto" src="${foto}" alt="" />
            <span class="figurinha-nome">${f.name}</span>
            <p class="figurinha-historia">${f.story}</p>
            <span class="figurinha-numero">${numero}</span>
          </div>
        </div>`,
      buttons: livro
        ? [
          livro.pagina < livro.total - 1
            ? { label: t('➡️ Continuar'), huge: true, onClick: () => { sfx.tap(); this.lerHistoria(livro.pistaId, livro.pagina + 1, scroll); } }
            : { label: t('✅ Fim'), huge: true, onClick: () => { sfx.star(); this.showAlbum(scroll); } },
          ...(livro.pagina > 0
            ? [{ label: t('⬅️ Página anterior'), secondary: true, onClick: () => { sfx.tap(); this.lerHistoria(livro.pistaId, livro.pagina - 1, scroll); } }]
            : []),
        ]
        : [{ label: t('📒 Voltar ao álbum'), huge: true, onClick: () => this.showAlbum(scroll) }],
      back: () => this.showAlbum(scroll),
    });
    const cartao = document.querySelector('.figurinha-grande');
    if (!foto) {
      pedirFotosDeFigurinhas([f.id], (qual, url) => {
        const img = qual === f.id && document.querySelector('.figurinha-grande .figurinha-foto');
        if (img) img.src = url;
      });
    }
    this.encaixarFigurinha(cartao);
    // A foto pode chegar depois (é tirada na hora): refaz a conta com ela.
    cartao?.querySelector("img")?.addEventListener("load", () => this.encaixarFigurinha(cartao), { once: true });
    this.inclinarFigurinha(cartao);
    speak(`${f.name}. ${f.story}`);
  },

  // O cartão grande cabe na bandeja sem rolar: se o que sobra de altura é
  // menos do que ele precisa (celular pequeno, ou deitado), ele estreita —
  // a foto é quadrada, então cada pixel a menos de largura é quase um a
  // menos de altura. Como o texto quebra em mais linhas quando estreita,
  // a conta é refeita algumas vezes.
  encaixarFigurinha(cartao) {
    const area = document.querySelector('#overlay-extra');
    const palco = cartao?.parentElement;
    if (!area || !palco) return;
    // O que passa é o que a bandeja teria de rolar (os botões de baixo
    // entram na conta sozinhos).
    for (let i = 0; i < 5; i++) {
      const sobra = area.scrollHeight - area.clientHeight;
      if (sobra <= 0) break;
      cartao.style.width = `${Math.max(210, cartao.offsetWidth - sobra * 1.15 - 2)}px`;
    }
  },

  // A figurinha grande inclina para onde o dedo (ou o mouse) está, como
  // uma figurinha de verdade virada contra a luz: o cartão gira em 3D e um
  // brilho corre por cima dele (o CSS faz o desenho com --rx, --ry, --gx e
  // --gy). No celular é arrastando o dedo por cima; ao soltar, ela volta.
  inclinarFigurinha(cartao) {
    if (!cartao || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const GIRO = 22;   // graus, no canto
    const mover = (e) => {
      const caixa = cartao.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - caixa.left) / caixa.width));
      const y = Math.min(1, Math.max(0, (e.clientY - caixa.top) / caixa.height));
      cartao.style.setProperty('--ry', `${((x - 0.5) * GIRO).toFixed(2)}deg`);
      cartao.style.setProperty('--rx', `${((0.5 - y) * GIRO).toFixed(2)}deg`);
      cartao.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      cartao.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      cartao.classList.add('inclinada');
    };
    const soltar = () => {
      cartao.classList.remove('inclinada');
      for (const v of ['--rx', '--ry', '--gx', '--gy']) cartao.style.removeProperty(v);
    };
    cartao.addEventListener('pointerdown', (e) => {
      // O dedo fica preso ao cartão enquanto arrasta, mesmo saindo dele.
      if (e.pointerType !== 'mouse') cartao.setPointerCapture?.(e.pointerId);
      mover(e);
    });
    cartao.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || cartao.hasPointerCapture?.(e.pointerId)) mover(e);
    });
    cartao.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') soltar(); });
    cartao.addEventListener('pointercancel', soltar);
    cartao.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') soltar(); });
  },
};
