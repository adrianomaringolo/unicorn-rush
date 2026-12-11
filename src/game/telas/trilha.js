// A trilha das fases: o mapa de cada pista com as 12 paradas, o cenário
// pintado em volta, o unicórnio caminhando de uma parada para a outra e a
// rolagem até a fase da vez. Ver "Fases por pista" no README.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import * as music from '../music.js';
import { getModelPhotos, getAmbiencePhotos } from '../../models/portraits.js';
import { LEVEL_COUNT, levelData } from '../levels.js';
import { sfx } from '../audio.js';
import { getSave, update } from '../storage.js';
import { t } from '../i18n.js';
import { STATE } from '../config.js';

export const metodosDaTrilha = {
  // Grade das doze fases. A que ainda não abriu fica do mesmo tamanho das
  // outras (criança mira mal: tile pequeno colado num grande vira toque
  // errado) e responde ao toque com uma chacoalhada — toque que não faz
  // nada parece defeito.
  // `caminhar`: { de, para } — vindo do "Próxima fase", a trilha abre com o
  // unicórnio na fase que acabou e ele anda até a próxima, que começa
  // sozinha quando ele chega (ver caminharNaTrilha). Vale mesmo para quem
  // escolheu ver em grade.
  showLevels({ caminhar = null } = {}) {
    this.state = STATE.READY;
    // A vitória e o fim de jogo calam a música (`music.cut`); toda tela de
    // escolha a traz de volta. Se o tema já está tocando, não reinicia.
    music.play(this.track.id);
    music.setSparkle(false);    // fora da corrida não há poder valendo
    this.ui.showPause(false);
    this.screen = 'levels';
    this.mode = this.levelMode(this.level);
    this.reset();

    const { unlocked, done } = this.trackLevels();
    const vista = caminhar || this.save.choices.vistaFases !== 'grade' ? 'trilha' : 'grade';
    // A fase da vez, onde o unicórnio fica parado na trilha: a próxima a
    // abrir; com a pista toda feita, a última que ela jogou.
    const atual = caminhar ? caminhar.para : done[unlocked] ? Math.min(this.level, unlocked) : unlocked;

    // As duas formas de ver as fases, lado a lado no alto. A escolha fica
    // guardada no save de cada criança.
    const alternar = ['trilha', 'grade'].map((v) => (
      `<button class="vista-fases-botao${v === vista ? ' ativa' : ''}" data-pick="vista:${v}"`
      + ` aria-pressed="${v === vista}">${v === 'trilha' ? `🗺️ ${t('Trilha')}` : `🔢 ${t('Grade')}`}</button>`
    )).join('');

    const corpo = vista === 'trilha'
      ? this.trilhaDasFases(unlocked, done, atual, caminhar?.de)
      : `<div class="levels-grid">${Array.from({ length: LEVEL_COUNT }, (_, i) => {
        const number = i + 1;
        const open = number <= unlocked;
        const state = done[number] ? 'done' : open ? 'open' : 'locked';
        return `<button class="level-tile ${state}" data-pick="${number}">`
          + `<span class="level-number">${open ? number : '🔒'}</span>`
          + `<span class="level-keys">${open ? `🔑 ${levelData(number).keys}` : ''}</span>`
          + `${done[number] ? '<span class="level-done">⭐</span>' : ''}</button>`;
      }).join('')}</div>`;

    this.ui.showOverlay({
      // O nome da pista no título: cada pista tem o seu caminho de fases, e
      // é preciso ficar claro em qual delas a criança está.
      title: t('Fases · {emoji} {pista}', { emoji: this.track.emoji, pista: this.track.name }),
      html: `<div class="vista-fases">${alternar}</div>${corpo}`,
      back: () => this.showModePicker(),
      // Na trilha quem rola é a gente, logo abaixo: a fase da vez no meio.
      scroll: vista === 'trilha' ? 0 : null,
    });
    // Na caminhada, centra entre as duas fases: as duas ficam à vista.
    if (vista === 'trilha') this.rolarTrilhaAteAVez(caminhar ? 48 : 0);
    if (caminhar) this.caminharNaTrilha(caminhar.de, caminhar.para);
    this.ui.bindExtra((escolha, tile) => {
      if (escolha.startsWith('vista:')) {
        const nova = escolha.slice(6);
        if (nova === vista) return;
        sfx.pick();
        update((save) => { save.choices.vistaFases = nova; });
        this.save = getSave();
        this.showLevels();
        return;
      }
      const n = Number(escolha);
      if (n > unlocked) {
        sfx.deny();
        this.ui.shakeElement(tile);
        this.ui.toast(t('Essa ainda não abriu 🔒'));
        return;
      }
      sfx.pick();
      this.startLevel(n);
    });
  },

  // O cenário da trilha é o da própria pista, com os modelos dela
  // fotografados (ver getModelPhotos e getAmbiencePhotos, em portraits.js):
  // os enfeites da beira e os obstáculos dos dois lados do caminho, e os
  // bichinhos — borboletas, vagalumes, bolhas, neve… — passando por cima,
  // cada um com o seu jeito de se mexer.
  //
  // As fotos vão uma vez só, em variáveis CSS no quadro da trilha
  // (`this.fotosDaTrilha`), e cada peça só aponta para a sua: com a foto
  // repetida em cada uma, o HTML da tela passava de meio mega.
  cenarioDaTrilha(altura, PASSO, TOPO) {
    const pista = this.track;
    const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const entre = (a, b) => a + Math.random() * (b - a);
    const enfeites = pista.decorations || [];
    const obstaculos = (pista.obstacles || []).filter((o) => o !== 'jumpBar');
    const fotos = getModelPhotos([...enfeites, ...obstaculos]);
    const tipos = (pista.ambience || []).map((a) => a.kind);
    const bichos = getAmbiencePhotos(tipos);

    const variavel = (nome) => `--m-${nome}`;
    this.fotosDaTrilha = [...new Set([...enfeites, ...obstaculos])]
      .map((n) => `${variavel(n)}:url(${fotos[n]})`)
      .concat([...new Set(tipos)].map((k) => `${variavel(k)}:url(${bichos[k].url})`))
      .join(';');

    // Onde a estrada passa numa altura qualquer: a mesma curva das fases.
    const estradaEm = (y) => 50 + 28 * Math.sin(((y - TOPO) / PASSO) * 0.95);
    const pecas = [];
    // De cima a baixo, uma fileira a cada ~58px: um enfeite no lado que tem
    // mais chão e, de vez em quando, um obstáculo no outro.
    let fileira = 0;
    for (let y = 26; y < altura - 10; y += 58, fileira++) {
      const x = estradaEm(y);
      const esquerda = x - 17 - 3;     // o chão livre de cada lado, em %
      const direita = 97 - (x + 17);
      const lados = esquerda > direita ? ['esq', 'dir'] : ['dir', 'esq'];
      const lugarNo = (lado, folga) => (lado === 'esq'
        ? entre(3 + folga, Math.max(3 + folga, x - 17 - folga))
        : entre(Math.min(97 - folga, x + 17 + folga), 97 - folga));
      if (enfeites.length && Math.max(esquerda, direita) > 12) {
        const tam = Math.round(entre(58, 80));
        pecas.push({ nome: sorteia(enfeites), x: lugarNo(lados[0], 9), y: y + entre(-10, 10), tam, classe: 'trilha-enfeite' });
      }
      if (obstaculos.length && fileira % 2 === 1 && Math.min(esquerda, direita) > 10) {
        const tam = Math.round(entre(36, 46));
        pecas.push({ nome: sorteia(obstaculos), x: lugarNo(lados[1], 6), y: y + entre(-8, 8), tam, classe: 'trilha-obstaculo' });
      }
    }
    // Quem está mais embaixo fica na frente, como no chão de verdade.
    const cenario = pecas.map((p) => (
      `<span class="${p.classe}" style="left:${p.x.toFixed(1)}%;top:${Math.round(p.y)}px;`
      + `width:${p.tam}px;height:${p.tam}px;z-index:${Math.round(p.y / 10)};`
      + `background-image:var(${variavel(p.nome)})${Math.random() < 0.5 ? ';scale:-1 1' : ''}"></span>`
    )).join('');

    // Os bichinhos: quantos cada pista tem na corrida, em escala de trilha.
    const JEITO = {
      snow: 'cai', rain: 'cai', leaf: 'cai', confetti: 'cai',
      bubble: 'sobe', spark: 'sobe', smoke: 'sobe', note: 'sobe',
      meteorite: 'risca', ant: 'anda',
    };
    const TAMANHO = {
      butterfly: 36, bee: 28, fly: 20, bird: 42, parrot: 46, seagull: 50, fish: 40, ant: 22,
      firefly: 26, snow: 20, rain: 16, leaf: 28, confetti: 16, bubble: 26, spark: 18, smoke: 56,
      note: 28, meteorite: 44,
    };
    const DURACAO = { cai: [6, 10], sobe: [6, 11], risca: [5, 8], anda: [7, 11], voa: [5, 9] };
    const voando = (pista.ambience || []).flatMap(({ kind, count }) => {
      const quantos = Math.min(12, Math.max(3, Math.round(count / 3)));
      const foto = bichos[kind];
      const jeito = JEITO[kind] || 'voa';
      return Array.from({ length: quantos }, () => {
        const [d0, d1] = DURACAO[jeito];
        const tam = Math.round(TAMANHO[kind] * entre(0.85, 1.15));
        const quadros = foto.quadros > 1
          ? `;--fim:${((foto.quadros / (foto.quadros - 1)) * 100).toFixed(2)}%`
            + `;--batida:${foto.periodo.toFixed(2)}s;background-size:${foto.quadros * 100}% 100%`
          : '';
        return `<span class="trilha-bicho ${jeito}" style="left:${entre(4, 96).toFixed(1)}%;`
          + `top:${Math.round(entre(20, altura - 30))}px;width:${tam}px;height:${tam}px;`
          + `animation-duration:${entre(d0, d1).toFixed(1)}s;animation-delay:-${entre(0, 10).toFixed(1)}s;`
          + `animation-direction:${Math.random() < 0.5 ? 'normal' : 'reverse'}">`
          + `<i class="${foto.quadros > 1 ? 'bate' : ''}" style="background-image:var(${variavel(kind)})${quadros}"></i></span>`;
      });
    }).join('');

    // Em duas camadas: o chão (enfeites e obstáculos) fica embaixo da
    // estrada; os bichinhos, em cima dela e embaixo das fases.
    return {
      chao: `<div class="trilha-camada">${cenario}</div>`,
      ar: `<div class="trilha-camada">${voando}</div>`,
    };
  },

  // O unicórnio da trilha anda de uma fase até a outra pela curva da
  // estrada (a mesma Bézier do SVG), pulando de leve, e a fase começa
  // sozinha logo depois que ele chega. Tocar em qualquer fase aberta no
  // meio do caminho joga na hora; sair da tela cancela (o `vez` muda).
  caminharNaTrilha(de, para) {
    const uni = document.querySelector('.trilha-uni');
    const { pontos, PASSO } = this.trilhaPontos || {};
    if (!uni || !pontos?.[para - 1]) return;
    const a = pontos[de - 1];
    const b = pontos[para - 1];
    const vez = (this.caminhada = (this.caminhada || 0) + 1);
    const aindaAqui = () => this.caminhada === vez && this.screen === 'levels' && this.state === STATE.READY;
    const bezier = (t, p0, p1, p2, p3) => {
      const u = 1 - t;
      return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    };
    const devagar = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ESPERA = 450;                      // um respiro antes de sair andando
    const DURACAO = devagar ? 300 : 1500;
    uni.dataset.pick = String(para);
    setTimeout(() => {
      if (!aindaAqui()) return;
      uni.classList.add('andando');
      const inicio = performance.now();
      const passo = (agora) => {
        if (!aindaAqui()) return;
        const t = Math.min(1, (agora - inicio) / DURACAO);
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;   // sai e chega devagar
        const x = bezier(e, a.x, a.x, b.x, b.x);
        const y = bezier(e, a.y, a.y + PASSO / 2, b.y - PASSO / 2, b.y);
        uni.style.left = `${x.toFixed(2)}%`;
        uni.style.top = `${y.toFixed(1)}px`;
        if (t < 1) { requestAnimationFrame(passo); return; }
        // Chegou: para de pular, brilha a fase e começa.
        uni.classList.remove('andando');
        uni.classList.toggle('vira', (pontos[para]?.x ?? b.x) > b.x);
        sfx.pick();
        setTimeout(() => { if (aindaAqui()) this.startLevel(para); }, devagar ? 300 : 750);
      };
      requestAnimationFrame(passo);
    }, ESPERA);
  },

  // Rola a trilha até a fase da vez, com o unicórnio em cima dela, no meio
  // do pedaço que sobra abaixo dos botões Trilha/Grade (eles ficam presos
  // no alto; centrar na tela toda escondia o unicórnio atrás deles quando
  // o celular está deitado).
  rolarTrilhaAteAVez(subir = 0) {
    const no = document.querySelector('.trilha-no.atual');
    const area = no?.closest('.trilha')?.parentElement;
    if (!area) return;
    const botoes = area.querySelector('.vista-fases')?.offsetHeight || 0;
    const caixa = area.getBoundingClientRect();
    const bola = no.getBoundingClientRect();
    // O meio do conjunto unicórnio + bolinha fica uns 30px acima do centro
    // da bolinha (o unicórnio sobe 104px; a plaquinha das chaves desce).
    const meio = bola.top + bola.height / 2 - 30 - subir - caixa.top + area.scrollTop;
    area.scrollTop = Math.max(0, meio - (botoes + area.clientHeight) / 2);
  },

  // As doze fases como um caminho que serpenteia de cima para baixo, da 1
  // até a bandeira. O pedaço já andado fica pontilhado de rosa, e o
  // unicórnio da criança (o retrato, com os enfeites) espera parado em cima
  // da fase da vez, balançando de leve. Tocar nele ou na bolinha joga.
  //
  // O desenho é um SVG esticado na largura (viewBox de 100 de largura, em
  // pixels na altura): as bolinhas ficam em % na horizontal e em px na
  // vertical, e caem em cima da linha em qualquer largura de bandeja.
  trilhaDasFases(unlocked, done, atual, de = atual) {
    const PASSO = 96;          // distância vertical entre duas fases
    const TOPO = 78;           // espaço do unicórnio em cima da fase 1
    const altura = TOPO + (LEVEL_COUNT - 1) * PASSO + 56;
    const pontos = Array.from({ length: LEVEL_COUNT }, (_, i) => ({
      x: 50 + 28 * Math.sin(i * 0.95),
      y: TOPO + i * PASSO,
    }));

    const trechos = pontos.slice(1).map((b, i) => {
      const a = pontos[i];
      const meio = PASSO / 2;
      const d = `M${a.x.toFixed(1)} ${a.y} C${a.x.toFixed(1)} ${a.y + meio} ${b.x.toFixed(1)} ${b.y - meio} ${b.x.toFixed(1)} ${b.y}`;
      return { d, andado: i + 2 <= unlocked };
    });
    const linha = (classe, d) => `<path class="${classe}" d="${d}" vector-effect="non-scaling-stroke"/>`;
    const svg = `<svg class="trilha-caminho" viewBox="0 0 100 ${altura}" preserveAspectRatio="none" aria-hidden="true">`
      + trechos.map((tr) => linha('trilha-borda', tr.d)).join('')
      + trechos.map((tr) => linha('trilha-chao', tr.d)).join('')
      + trechos.map((tr) => linha(tr.andado ? 'trilha-passos andado' : 'trilha-passos', tr.d)).join('')
      + '</svg>';

    const nos = pontos.map((p, i) => {
      const numero = i + 1;
      const aberta = numero <= unlocked;
      const estado = done[numero] ? 'done' : aberta ? 'open' : 'locked';
      const lugar = `left:${p.x.toFixed(1)}%;top:${p.y}px`;
      return `<button class="trilha-no ${estado}${numero === atual ? ' atual' : ''}" data-pick="${numero}"`
        + ` style="${lugar}" aria-label="${t('Fase {n}', { n: numero })}">`
        + `<span class="trilha-numero">${aberta ? numero : '🔒'}</span>`
        + `${done[numero] ? '<span class="trilha-estrela">⭐</span>' : ''}`
        + `${aberta ? `<span class="trilha-chaves">🔑 ${levelData(numero).keys}</span>` : ''}`
        + '</button>';
    }).join('');

    const cenario = this.cenarioDaTrilha(altura, PASSO, TOPO);

    // As cores da própria pista: o céu no alto, o chão no resto, e a
    // estrada com o chão e o meio-fio dela.
    const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
    const pista = this.track;
    const cores = `--ceu1:${pista.sky[0]};--ceu2:${pista.sky[1]};`
      + `--chao:${pista.ground == null ? pista.sky[1] : hex(pista.ground)};`
      + `--estrada:${hex(pista.path)};--meio-fio:${hex(pista.kerb)}`;

    const fim = pontos[LEVEL_COUNT - 1];
    const bandeira = `<span class="trilha-bandeira" style="left:${(fim.x > 50 ? fim.x - 24 : fim.x + 24).toFixed(1)}%;top:${fim.y}px">🏁</span>`;
    // Guardado para a caminhada (ver caminharNaTrilha), que segue a mesma
    // curva da estrada.
    this.trilhaPontos = { pontos, PASSO };
    const p = pontos[de - 1];
    const retrato = this.retratosDosUnicornios()[this.character.id];
    // O retrato olha para a esquerda; vira quando a próxima fase fica à
    // direita, para o unicórnio olhar para onde vai.
    const proxima = pontos[de] || p;
    const vira = proxima.x > p.x ? ' vira' : '';
    const unicornio = `<span class="trilha-uni${vira}" data-pick="${atual}" style="left:${p.x.toFixed(1)}%;top:${p.y}px">`
      + `<img src="${retrato}" alt="${this.character.name}" /></span>`;

    return `<div class="trilha" style="height:${altura}px;${cores};${this.fotosDaTrilha}">`
      + `${cenario.chao}${svg}${cenario.ar}${nos}${bandeira}${unicornio}</div>`;
  },
};
