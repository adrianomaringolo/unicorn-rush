// Ícones dos enfeites (laço, óculos, colar…) e do álbum de figurinhas.
//
// Cada enfeite tem o seu emoji em `src/models/accessories.js`, e ele aparece
// na tela (o toast de "é seu!", o título da tela de enfeites): sem o ícone
// aqui, a tela voltava a mostrar o emoji do aparelho.
import {
  O, st, brilho, traco, estrela, coracao, uniao, faisca,
} from './base.mjs';

// As quatro asas da borboleta, de um lado; o outro é o espelho.
const ASA_CIMA = 'M62 58 Q40 14 18 22 Q4 30 14 50 Q24 66 62 64 Z';
const ASA_BAIXO = 'M62 66 Q30 68 26 88 Q24 106 42 104 Q58 100 62 72 Z';

// Flor de cinco pétalas redondas (🌼, 🌺): `cor` é a das pétalas.
function florRedonda(c, cor, miolo, raio = 22, dist = 30) {
  return [0, 72, 144, 216, 288].map((a) => `<ellipse cx="64" cy="${64 - dist}" rx="${raio * 0.85}" ry="${raio}" fill="${c.g(cor, 64 - dist - raio, 64 - dist + raio)}" ${st()} transform="rotate(${a} 64 64)"/>`).join('')
    + `<circle cx="64" cy="64" r="17" fill="${c.g(miolo, 47, 81)}" ${st()}/>`;
}

// Pétala do 🌸: arredondada, com o chanfro na ponta.
const PETALA = 'M64 64 Q44 46 48 26 Q52 14 60 18 L64 24 L68 18 Q76 14 80 26 Q84 46 64 64 Z';

export const ENFEITES = {
  ribbon: {
    emoji: '🎀',
    desenho: (c) => `<path d="M58 70 L40 112 L52 108 L58 118 L64 76 Z" fill="${c.g(['#ff8fb8', '#d9306a'], 70, 118)}" ${st()}/>`
      + `<path d="M70 70 L88 112 L76 108 L70 118 L64 76 Z" fill="${c.g(['#ff8fb8', '#d9306a'], 70, 118)}" ${st()}/>`
      + `<path d="M64 60 Q40 26 18 34 Q6 40 8 60 Q10 82 28 84 Q46 84 64 66 Z" fill="${c.g('rosa', 30, 86)}" ${st()}/>`
      + `<path d="M64 60 Q88 26 110 34 Q122 40 120 60 Q118 82 100 84 Q82 84 64 66 Z" fill="${c.g('rosa', 30, 86)}" ${st()}/>`
      + `<path d="M30 50 Q42 52 52 62 M98 50 Q86 52 76 62" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round" opacity=".45"/>`
      + `<rect x="52" y="50" width="24" height="28" rx="10" fill="${c.g(['#ff9cc2', '#e8417c'], 50, 78)}" ${st()}/>`
      + brilho(26, 46, 8, 4, -30, 0.7) + brilho(58, 56, 3, 5, 0, 0.6),
  },
  ledger: {
    emoji: '📒',
    // O álbum: capa azul (a cor da bolha do lobby), argolas do lado e uma
    // figurinha dourada colada na frente.
    desenho: (c) => `<rect x="26" y="12" width="84" height="104" rx="12" fill="${c.g(['#7fd0ff', '#2a7fbf'], 12, 116)}" ${st()}/>`
      + `<rect x="34" y="18" width="70" height="92" rx="8" fill="${c.g('azul', 18, 110)}"/>`
      + [30, 52, 74, 96].map((y) => `<rect x="14" y="${y}" width="26" height="10" rx="5" fill="${c.g('cinza', y, y + 10)}" ${st(4)}/>`).join('')
      + `<rect x="50" y="34" width="44" height="54" rx="7" fill="${c.g('creme', 34, 88)}" ${st(5)} transform="rotate(6 72 61)"/>`
      + `<polygon points="${estrela(72, 62, 16, 7)}" fill="${c.g('ouro', 46, 78)}" ${st(4)} transform="rotate(6 72 61)"/>`
      + brilho(48, 24, 10, 3.5, 0, 0.55),
  },
  butterfly: {
    emoji: '🦋',
    desenho: (c) => {
      const lado = (espelho) => `<g ${espelho ? 'transform="translate(128 0) scale(-1 1)"' : ''}>`
        + `<path d="${ASA_BAIXO}" fill="${c.g('roxo', 66, 106)}" ${st()}/>`
        + `<path d="${ASA_CIMA}" fill="${c.g('azul', 16, 66)}" ${st()}/>`
        + `<circle cx="32" cy="38" r="7" fill="#fff" opacity=".85" ${st(3)}/>`
        + `<circle cx="42" cy="88" r="5" fill="#ffd166" ${st(3)}/>`
        + '</g>';
      return lado(false) + lado(true)
        + `<path d="M60 30 Q54 14 44 10 M68 30 Q74 14 84 10" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`
        + `<rect x="56" y="28" width="16" height="78" rx="8" fill="${c.g('escuro', 28, 106)}" ${st()}/>`
        + brilho(26, 34, 7, 3.5, -30, 0.7);
    },
  },
  cherry_blossom: {
    emoji: '🌸',
    desenho: (c) => [0, 72, 144, 216, 288]
      .map((a) => `<path d="${PETALA}" fill="${c.g(['#ffe0ec', '#ff7fae'], 14, 64)}" ${st()} transform="rotate(${a} 64 64) translate(0 2)"/>`).join('')
      + `<circle cx="64" cy="64" r="15" fill="${c.g('ouro', 49, 79)}" ${st()}/>`
      + [0, 72, 144, 216, 288].map((a) => `<circle cx="64" cy="45" r="3.5" fill="#ff4f88" transform="rotate(${a} 64 64)"/>`).join('')
      + brilho(52, 30, 6, 3, -20, 0.7),
  },
  dark_sunglasses: {
    emoji: '🕶️',
    desenho: (c) => traco('M12 46 Q8 40 4 42 M116 46 Q120 40 124 42', c.g('escuro', 38, 50), 5)
      + traco('M54 52 Q64 44 74 52', c.g('escuro', 44, 56), 7)
      + `<path d="M8 48 H56 Q58 84 34 86 Q10 86 8 60 Z" fill="${c.g('escuro', 46, 88)}" ${st()}/>`
      + `<path d="M72 48 H120 Q118 84 94 86 Q70 84 72 48 Z" fill="${c.g('escuro', 46, 88)}" ${st()}/>`
      + `<path d="M16 56 L30 56 L20 72 Z M80 56 L94 56 L84 72 Z" fill="#fff" opacity=".45"/>`,
  },
  prayer_beads: {
    emoji: '📿',
    // No jogo é o colar de pérolas: um anel de pérolas com um pingente cor
    // de rosa embaixo.
    desenho: (c) => {
      const n = 14;
      const perolas = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = 64 + Math.cos(a) * 42;
        const y = 56 + Math.sin(a) * 38;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="${c.g('branco', y - 10, y + 10)}" ${st(4)}/>`
          + brilho(x - 3, y - 3, 3, 2, -30, 0.9);
      }).join('');
      return perolas
        + `<path d="M64 92 L52 106 L64 122 L76 106 Z" fill="${c.g('rosa', 92, 122)}" ${st(5)}/>`
        + brilho(60, 102, 2.5, 4, 30, 0.8);
    },
  },
  scarf: {
    emoji: '🧣',
    desenho: (c) => {
      const listras = (recorte, y0) => `<g clip-path="${recorte}" fill="#fff4ec">`
        + [0, 1, 2, 3].map((i) => `<rect x="0" y="${y0 + i * 22}" width="128" height="9"/>`).join('') + '</g>';
      const ponta1 = 'M66 58 L84 60 L82 112 L64 110 Z';
      const ponta2 = 'M80 56 L100 52 L108 104 L90 108 Z';
      const gola = 'M12 40 Q64 66 116 40 L114 60 Q64 88 14 60 Z';
      return `<path d="${ponta2}" fill="${c.g('vermelho', 52, 108)}"/>` + listras(c.clip(`<path d="${ponta2}"/>`), 66) + `<path d="${ponta2}" fill="none" ${st()}/>`
        + `<path d="${ponta1}" fill="${c.g('vermelho', 58, 112)}"/>` + listras(c.clip(`<path d="${ponta1}"/>`), 74) + `<path d="${ponta1}" fill="none" ${st()}/>`
        + `<path d="M64 110 V120 M70 111 V121 M76 112 V122 M82 112 V120 M90 108 V118 M97 107 V117 M104 105 V115" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`
        + `<path d="${gola}" fill="${c.g('vermelho', 40, 84)}"/>`
        + `<path d="M10 50 Q64 76 118 50" fill="none" stroke="#fff4ec" stroke-width="8" clip-path="${c.clip(`<path d="${gola}"/>`)}"/>`
        + `<path d="${gola}" fill="none" ${st()}/>`
        + brilho(30, 50, 8, 3, 20, 0.6);
    },
  },
  smiling_face_with_heart_eyes: {
    emoji: '😍',
    desenho: (c) => `<circle cx="64" cy="66" r="50" fill="${c.g('ouro', 16, 116)}" ${st()}/>`
      + [42, 86].map((x) => `<path d="${coracao}" fill="${c.g('vermelho', 40, 70)}" ${st(4)} transform="translate(${x - 64 * 0.24} 40) scale(0.24)"/>`).join('')
      + `<path d="M38 80 Q64 108 90 80 Z" fill="${O}" ${st(4)}/>`
      + `<path d="M48 90 Q64 100 80 90 Q72 98 64 98 Q56 98 48 90 Z" fill="#ff8fa8"/>`
      + brilho(40, 34, 10, 5, -30, 0.6),
  },
  sports_medal: {
    emoji: '🏅',
    desenho: (c) => `<path d="M34 6 H56 L72 54 L54 60 Z" fill="${c.g('azul', 6, 60)}" ${st()}/>`
      + `<path d="M94 6 H72 L56 54 L74 60 Z" fill="${c.g('azul', 6, 60)}" ${st()}/>`
      + `<path d="M45 6 L63 57" stroke="#fff" stroke-width="5" opacity=".6"/>`
      + `<circle cx="64" cy="84" r="34" fill="${c.g('ouro', 50, 118)}" ${st()}/>`
      + `<circle cx="64" cy="84" r="23" fill="none" stroke="#e58e00" stroke-width="4" opacity=".6"/>`
      + `<polygon points="${estrela(64, 85, 15, 7)}" fill="#fff" opacity=".9"/>`
      + brilho(46, 68, 7, 4, -40, 0.7),
  },
  blossom: {
    emoji: '🌼',
    desenho: (c) => florRedonda(c, ['#fff8d6', '#ffd23d'], ['#ffb347', '#e0700a'])
      + brilho(52, 24, 7, 3.5, -20, 0.7) + brilho(58, 58, 4, 2.5, -30, 0.7),
  },
  hibiscus: {
    emoji: '🌺',
    desenho: (c) => florRedonda(c, ['#ff8fae', '#e5304a'], ['#ffe07a', '#ffb000'], 24, 30)
      + `<path d="M64 64 L86 38" stroke="${O}" stroke-width="5" stroke-linecap="round"/>`
      + `<circle cx="88" cy="36" r="7" fill="${c.g('ouro', 29, 43)}" ${st(4)}/>`
      + brilho(50, 22, 8, 4, -20, 0.6),
  },
  socks: {
    emoji: '🧦',
    // As polainas: listradas rosa e lilás, com o punho fofo em cima.
    desenho: (c) => {
      const meia = 'M40 30 H82 V78 Q82 84 88 88 L106 98 Q118 106 110 116 Q104 122 92 118 L54 104 Q40 98 40 84 Z';
      const recorte = c.clip(`<path d="${meia}"/>`);
      return `<path d="${meia}" fill="${c.g('rosa', 30, 120)}"/>`
        + `<g clip-path="${recorte}" fill="${c.g('roxo', 30, 120)}">${[44, 70, 96].map((y) => `<rect x="20" y="${y}" width="110" height="13"/>`).join('')}</g>`
        + `<path d="${meia}" fill="none" ${st()}/>`
        + `<rect x="34" y="12" width="54" height="24" rx="10" fill="${c.g('branco', 12, 36)}" ${st()}/>`
        + brilho(50, 56, 4, 12, 0, 0.5);
    },
  },
  santa_claus: {
    emoji: '🎅',
    // O gorro de Papai Noel sozinho — é o que o enfeite é.
    desenho: (c) => `<path d="M22 92 Q30 30 72 18 Q100 14 108 44 L112 66 L98 62 Q94 40 80 40 Q64 44 106 92 Z" fill="${c.g('vermelho', 14, 92)}" ${st()}/>`
      + `<circle cx="104" cy="72" r="13" fill="${c.g('branco', 59, 85)}" ${st()}/>`
      + `<rect x="12" y="86" width="104" height="28" rx="14" fill="${c.g('branco', 86, 114)}" ${st()}/>`
      + brilho(44, 50, 5, 13, 30, 0.45) + brilho(100, 68, 3, 2.5, -30, 0.9),
  },
  deer: {
    emoji: '🦌',
    // Os chifres de rena com o nariz vermelho embaixo.
    desenho: (c) => {
      const chifre = 'M54 92 Q50 60 34 40 Q24 28 14 26 M40 48 Q30 50 22 58 M46 62 Q34 64 26 76 M36 36 Q40 22 34 10';
      const espelho = 'transform="translate(128 0) scale(-1 1)"';
      return traco(chifre, c.g('marrom', 10, 92), 9) + `<g ${espelho}>${traco(chifre, c.g('marrom', 10, 92), 9)}</g>`
        + `<circle cx="64" cy="100" r="20" fill="${c.g('vermelho', 80, 120)}" ${st()}/>`
        + brilho(57, 93, 6, 4, -30, 0.8);
    },
  },
  christmas_tree: {
    emoji: '🎄',
    desenho: (c) => `<rect x="54" y="98" width="20" height="22" rx="4" fill="${c.g('marrom', 98, 120)}" ${st()}/>`
      + `<path d="M64 14 L104 102 Q64 112 24 102 Z" fill="${c.g('verde', 14, 106)}" ${st()}/>`
      + `<path d="M40 66 Q64 80 90 62 M32 88 Q64 102 98 84" fill="none" stroke="#ffd23d" stroke-width="4" stroke-linecap="round"/>`
      + [[52, 56, '#ff3b4f'], [76, 72, '#4fc3ff'], [46, 84, '#b455ff'], [84, 94, '#ff3b4f'], [62, 92, '#ffd23d']]
        .map(([x, y, cor]) => `<circle cx="${x}" cy="${y}" r="6" fill="${cor}" ${st(3)}/>`).join('')
      + `<polygon points="${estrela(64, 16, 15, 7)}" fill="${c.g('ouro', 1, 31)}" ${st(4)}/>`
      + brilho(54, 40, 3, 8, 25, 0.5),
  },
  // A cabeça de um dragãozinho de perfil, verde, de chifrinhos e focinho
  // comprido — para as asas de dragão.
  athletic_shoe: {
    emoji: '👟',
    desenho: (c) => `<path d="M14 92 L14 74 Q14 62 26 60 L50 54 Q60 40 72 44 L80 60 Q104 64 112 78 Q116 92 106 96 L18 98 Z" fill="${c.g('branco', 44, 98)}" ${st()}/>`
      + `<path d="M14 90 H112 Q114 104 104 106 H20 Q12 104 14 90 Z" fill="${c.g('roxo', 90, 106)}" ${st()}/>`
      + `<path d="M84 64 Q104 68 110 80 Q100 84 84 80 Z" fill="${c.g('rosa', 64, 84)}" ${st(4)}/>`
      + `<path d="M54 58 L66 70 M60 52 L72 64 M66 48 L76 58" fill="none" stroke="#ff4f88" stroke-width="5" stroke-linecap="round"/>`
      + `<path d="M28 80 Q46 70 66 80" fill="none" stroke="#33c6dc" stroke-width="6" stroke-linecap="round"/>`
      + brilho(30, 68, 8, 3, -15, 0.6),
  },
  womans_boot: {
    emoji: '👢',
    desenho: (c) => `<path d="M38 14 H76 V72 Q100 74 110 88 Q114 100 102 102 H30 Q24 102 26 92 L38 70 Z" fill="${c.g('ouro', 14, 102)}" ${st()}/>`
      + `<path d="M26 96 H112 Q112 112 100 112 H32 Q24 112 26 96 Z" fill="${c.g('laranja', 96, 112)}" ${st()}/>`
      + `<rect x="32" y="10" width="50" height="16" rx="8" fill="${c.g(['#fff6c4', '#ffe066'], 10, 26)}" ${st(5)}/>`
      + `<circle cx="58" cy="54" r="9" fill="#fff" ${st(4)}/><circle cx="58" cy="54" r="4" fill="#ff8fc6"/>`
      + brilho(48, 40, 4, 12, 0, 0.55),
  },
  ballet_shoes: {
    emoji: '🩰',
    desenho: (c) => traco('M56 18 Q40 40 50 58', '#ff9fc6', 6) + traco('M74 18 Q90 40 80 58', '#ff9fc6', 6)
      + `<path d="M24 64 Q24 54 36 54 H58 Q70 58 70 72 Q70 108 46 110 Q22 108 24 64 Z" fill="${c.g('rosa', 54, 110)}" ${st()}/>`
      + `<path d="M60 64 Q60 54 72 54 H94 Q106 58 106 72 Q106 108 82 110 Q58 108 60 64 Z" fill="${c.g(['#ffd6e6', '#ff8fc0'], 54, 110)}" ${st()}/>`
      + `<ellipse cx="46" cy="70" rx="12" ry="8" fill="#e8457e" opacity=".55"/><ellipse cx="82" cy="70" rx="12" ry="8" fill="#e8457e" opacity=".55"/>`
      + brilho(34, 84, 4, 10, 0, 0.55) + brilho(70, 84, 4, 10, 0, 0.55),
  },
  roller_skate: {
    emoji: '🛼',
    desenho: (c) => `<path d="M34 16 H70 V60 Q98 62 106 76 Q110 88 100 90 H28 Q22 88 24 78 L34 58 Z" fill="${c.g('roxo', 16, 90)}" ${st()}/>`
      + `<rect x="20" y="86" width="90" height="12" rx="6" fill="${c.g('branco', 86, 98)}" ${st()}/>`
      + [[34, 'rosa'], [58, 'ouro'], [82, 'verde']].map(([x, cor]) => `<circle cx="${x}" cy="106" r="11" fill="${c.g(cor, 95, 117)}" ${st()}/><circle cx="${x}" cy="106" r="3.5" fill="#fff"/>`).join('')
      + `<path d="M104 84 Q116 86 114 98 L104 96 Z" fill="${c.g('rosa', 84, 98)}" ${st(4)}/>`
      + `<path d="M44 30 L60 40 M44 42 L60 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
      + brilho(42, 26, 8, 3, -10, 0.6),
  },
  fox: {
    emoji: '🦊',
    desenho: (c) => `<path d="M20 18 L50 40 L78 40 L108 18 L104 62 Q100 98 64 112 Q28 98 24 62 Z" fill="${c.g('laranja', 18, 112)}" ${st()}/>`
      + `<path d="M30 30 L46 44 L32 52 Z M98 30 L82 44 L96 52 Z" fill="#4a2a1a" opacity=".7"/>`
      + `<path d="M30 64 Q46 72 64 70 Q82 72 98 64 Q92 96 64 108 Q36 96 30 64 Z" fill="${c.g('branco', 64, 108)}" ${st(4)}/>`
      + `<circle cx="46" cy="58" r="6" fill="${O}"/><circle cx="82" cy="58" r="6" fill="${O}"/>`
      + `<ellipse cx="64" cy="90" rx="8" ry="6" fill="${O}"/>`
      + brilho(40, 40, 8, 4, -30, 0.5),
  },
  lion: {
    emoji: '🦁',
    desenho: (c) => `<circle cx="64" cy="64" r="50" fill="${c.g(['#e39a3b', '#a3521c'], 14, 114)}" ${st()}/>`
      + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<circle cx="${(64 + Math.cos(a) * 44).toFixed(1)}" cy="${(64 + Math.sin(a) * 44).toFixed(1)}" r="10" fill="#c46a26"/>`;
      }).join('')
      + `<circle cx="64" cy="66" r="32" fill="${c.g('ouro', 34, 98)}" ${st()}/>`
      + `<circle cx="38" cy="40" r="8" fill="${c.g('ouro', 32, 48)}" ${st(4)}/><circle cx="90" cy="40" r="8" fill="${c.g('ouro', 32, 48)}" ${st(4)}/>`
      + `<circle cx="52" cy="60" r="5" fill="${O}"/><circle cx="76" cy="60" r="5" fill="${O}"/>`
      + `<path d="M56 74 H72 L64 82 Z" fill="${O}" ${st(3)}/>`
      + `<path d="M64 82 Q58 90 50 86 M64 82 Q70 90 78 86" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round"/>`
      + brilho(48, 48, 7, 3, -30, 0.55),
  },
  knot: {
    emoji: '🪢',
    desenho: (c) => {
      // Uma trança de três mechas, de cima para baixo, com o laço no fim.
      const cores = ['rosa', 'roxo', 'azul'];
      let tranca = '';
      for (let i = 0; i < 6; i++) {
        const y = 18 + i * 14;
        const lado = i % 2 ? 1 : -1;
        tranca += `<ellipse cx="${64 + lado * 9}" cy="${y + 7}" rx="15" ry="10" fill="${c.g(cores[i % 3], y - 3, y + 17)}" transform="rotate(${lado * -30} ${64 + lado * 9} ${y + 7})" ${st(4)}/>`;
      }
      return tranca
        + `<path d="M56 100 L44 120 M64 102 V122 M72 100 L84 120" fill="none" stroke="${O}" stroke-width="12" stroke-linecap="round"/>`
        + `<path d="M56 100 L44 120" stroke="#ff8fc6" stroke-width="6" stroke-linecap="round"/><path d="M64 102 V122" stroke="#b197fc" stroke-width="6" stroke-linecap="round"/><path d="M72 100 L84 120" stroke="#5cc1ff" stroke-width="6" stroke-linecap="round"/>`
        + `<path d="M64 98 L42 86 L44 108 Z M64 98 L86 86 L84 108 Z" fill="${c.g('rosa', 86, 108)}" ${st(4)}/><circle cx="64" cy="98" r="6" fill="#ff4f88" ${st(3)}/>`;
    },
  },
  peacock: {
    emoji: '🦚',
    desenho: (c) => {
      let leque = '';
      for (let i = 0; i < 7; i++) {
        const a = (-70 + i * (140 / 6)) * Math.PI / 180;
        const x = 64 + Math.sin(a) * 48;
        const y = 92 - Math.cos(a) * 48;
        leque += traco(`M64 96 L${x.toFixed(1)} ${y.toFixed(1)}`, '#3fbf7f', 5)
          + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${c.g('ouro', y - 11, y + 11)}" ${st(4)}/>`
          + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#2fbf9a"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#2a5fd6"/>`;
      }
      return leque
        + `<path d="M50 112 Q46 86 60 76 Q60 60 70 58 Q80 60 76 70 L84 72 L76 76 Q80 96 74 112 Z" fill="${c.g('azul', 58, 112)}" ${st()}/>`
        + `<circle cx="70" cy="64" r="2.5" fill="${O}"/>`
        + brilho(60, 92, 3, 9, 0, 0.5);
    },
  },
  dragon: {
    emoji: '🐉',
    desenho: (c) => `<path d="M42 36 L34 10 L56 30 Z" fill="${c.g('creme', 10, 36)}" ${st()}/>`
      + `<path d="M70 30 L84 8 L82 36 Z" fill="${c.g('creme', 8, 36)}" ${st()}/>`
      + `<path d="M20 70 Q16 34 56 30 Q84 28 96 48 Q118 56 116 76 Q114 96 90 96 L42 98 Q22 94 20 70 Z" fill="${c.g('verde', 30, 98)}" ${st()}/>`
      + `<path d="M58 84 Q84 90 108 80" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round" opacity=".6"/>`
      + `<path d="M24 72 L12 64 L22 82 Z" fill="${c.g('verde', 64, 82)}" ${st(4)}/>`
      + `<ellipse cx="56" cy="56" rx="11" ry="13" fill="${c.g('branco', 43, 69)}" ${st(4)}/>`
      + `<circle cx="59" cy="58" r="6" fill="${O}"/>`
      + `<circle cx="96" cy="64" r="3.5" fill="${O}"/><circle cx="106" cy="66" r="3.5" fill="${O}"/>`
      + brilho(40, 44, 9, 4, -30, 0.55),
  },
  headphone: {
    emoji: '🎧',
    desenho: (c) => traco('M22 76 V62 Q22 18 64 18 Q106 18 106 62 V76', c.g('roxo', 14, 76), 11)
      + [[14, 'rosa'], [86, 'rosa']].map(([x, cor]) => `<rect x="${x}" y="62" width="28" height="48" rx="12" fill="${c.g(cor, 62, 110)}" ${st()}/>`).join('')
      + `<rect x="34" y="68" width="10" height="36" rx="5" fill="${c.g('branco', 68, 104)}" ${st(4)}/>`
      + `<rect x="84" y="68" width="10" height="36" rx="5" fill="${c.g('branco', 68, 104)}" ${st(4)}/>`
      + `<path d="M60 92 V70 L74 66 V86" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<ellipse cx="56" cy="92" rx="6" ry="5" fill="${c.g('ouro', 87, 97)}" ${st(3)}/><ellipse cx="70" cy="86" rx="6" ry="5" fill="${c.g('ouro', 81, 91)}" ${st(3)}/>`
      + brilho(22, 72, 3, 9, 0, 0.6) + brilho(94, 72, 3, 9, 0, 0.6) + brilho(40, 30, 7, 3, -30, 0.5),
  },
  bell: {
    emoji: '🔔',
    desenho: (c) => `<circle cx="64" cy="104" r="11" fill="${c.g(['#d9a020', '#8a5a00'], 93, 115)}" ${st()}/>`
      + `<path d="M64 14 Q34 16 32 54 Q30 78 18 90 Q16 98 26 98 H102 Q112 98 110 90 Q98 78 96 54 Q94 16 64 14 Z" fill="${c.g('ouro', 14, 98)}" ${st()}/>`
      + `<path d="M64 6 V14" stroke="${O}" stroke-width="7" stroke-linecap="round"/>`
      + brilho(46, 44, 5, 14, 15, 0.6),
  },
  // --- Halloween ---
  mage: {
    emoji: '🧙',
    // No jogo é o chapéu de bruxa: roxo, a ponta caindo de lado, a faixa
    // laranja com fivela e uma estrelinha.
    desenho: (c) => `<ellipse cx="64" cy="102" rx="56" ry="15" fill="${c.g(['#9a7ae0', '#3d2a66'], 87, 117)}" ${st()}/>`
      + `<path d="M34 100 Q48 64 58 36 Q64 18 80 12 Q98 8 110 22 Q96 18 88 28 Q80 40 88 70 Q92 86 96 100 Q64 108 34 100 Z" fill="${c.g(['#a58ae8', '#4a3380'], 10, 104)}" ${st()}/>`
      + `<path d="M40 82 Q64 90 91 82 L95 98 Q64 106 35 98 Z" fill="${c.g('laranja', 82, 104)}" ${st(4)}/>`
      + `<rect x="56" y="84" width="16" height="15" rx="3" fill="none" stroke="${O}" stroke-width="8"/>`
      + `<rect x="56" y="84" width="16" height="15" rx="3" fill="none" stroke="#ffd166" stroke-width="3.5"/>`
      + `<polygon points="${estrela(70, 56, 10, 4.5)}" fill="${c.g('ouro', 46, 66)}" ${st(3)}/>`
      + brilho(52, 52, 4, 12, 20, 0.5),
  },
  performing_arts: {
    emoji: '🎭',
    // No jogo é a máscara de fantasia: roxa, de gatinho, com os furos dos
    // olhos e uma estrelinha no canto.
    desenho: (c) => `<path fill-rule="evenodd" d="M8 46 Q12 32 30 36 Q50 40 64 50 Q78 40 98 36 Q116 32 120 46 Q124 74 104 86 Q86 96 72 82 Q68 78 64 78 Q60 78 56 82 Q42 96 24 86 Q4 74 8 46 Z M30 60 Q40 50 52 60 Q40 70 30 60 Z M76 60 Q88 50 98 60 Q88 70 76 60 Z" fill="${c.g('roxo', 32, 94)}" ${st()}/>`
      + traco('M8 46 Q2 38 4 28', '#ffb02e', 4)
      + `<path d="${faisca(108, 30, 12)}" fill="${c.g('ouro', 18, 42)}" ${st(3)}/>`
      + brilho(26, 48, 8, 3.5, -20, 0.6),
  },
  jack_o_lantern: {
    emoji: '🎃',
    desenho: (c) => uniao('<ellipse cx="40" cy="74" rx="28" ry="38"/><ellipse cx="88" cy="74" rx="28" ry="38"/><ellipse cx="64" cy="74" rx="30" ry="40"/>', c.g('laranja', 34, 114))
      + `<path d="M50 40 Q40 74 50 108 M78 40 Q88 74 78 108" fill="none" stroke="${O}" stroke-width="3.5" opacity=".45" stroke-linecap="round"/>`
      + `<path d="M58 38 Q56 22 64 12 Q74 12 72 20 Q66 28 70 38 Z" fill="${c.g('verde', 12, 40)}" ${st(5)}/>`
      + `<path d="M34 68 L46 50 L58 70 Z M70 70 L82 50 L94 68 Z" fill="${c.g(['#fff3a6', '#ffb000'], 50, 70)}" ${st(4)}/>`
      + `<path d="M30 82 Q64 112 98 82 L90 84 L84 92 L76 86 L64 96 L52 86 L44 92 L38 84 Z" fill="${c.g(['#fff3a6', '#ffb000'], 82, 100)}" ${st(4)}/>`
      + brilho(24, 58, 5, 12, 15, 0.5),
  },
  spider: {
    emoji: '🕷️',
    // Aranhinha fofa: corpo redondo, olhões e bochechas.
    desenho: (c) => {
      const pernas = ['M54 62 Q34 38 16 46', 'M52 72 Q28 62 10 76', 'M52 84 Q30 88 18 106', 'M56 92 Q44 106 40 120'];
      const lado = pernas.map((d) => traco(d, c.g('escuro', 36, 120), 5)).join('');
      return lado + `<g transform="translate(128 0) scale(-1 1)">${lado}</g>`
        + `<ellipse cx="64" cy="84" rx="26" ry="28" fill="${c.g('escuro', 56, 112)}" ${st()}/>`
        + `<circle cx="64" cy="50" r="20" fill="${c.g('escuro', 30, 70)}" ${st()}/>`
        + `<circle cx="56" cy="48" r="8" fill="#fff" ${st(3)}/><circle cx="72" cy="48" r="8" fill="#fff" ${st(3)}/>`
        + `<circle cx="57" cy="49" r="3.5" fill="${O}"/><circle cx="73" cy="49" r="3.5" fill="${O}"/>`
        + `<ellipse cx="50" cy="60" rx="4" ry="2.5" fill="#ff8fb8"/><ellipse cx="78" cy="60" rx="4" ry="2.5" fill="#ff8fb8"/>`
        + brilho(52, 76, 4, 10, 20, 0.45);
    },
  },
  ghost: {
    emoji: '👻',
    desenho: (c) => `<path d="M28 106 V58 Q28 16 64 16 Q100 16 100 58 V106 Q91 96 82 106 Q73 116 64 106 Q55 96 46 106 Q37 116 28 106 Z" fill="${c.g('branco', 16, 112)}" ${st()}/>`
      + `<path d="M28 66 Q14 70 12 60 M100 66 Q114 70 116 60" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/>`
      + `<ellipse cx="50" cy="56" rx="7" ry="10" fill="${O}"/><ellipse cx="78" cy="56" rx="7" ry="10" fill="${O}"/>`
      + `<circle cx="52" cy="52" r="2.5" fill="#fff"/><circle cx="80" cy="52" r="2.5" fill="#fff"/>`
      + `<ellipse cx="64" cy="76" rx="6" ry="7" fill="${O}"/>`
      + `<ellipse cx="40" cy="70" rx="6" ry="3.5" fill="#ff9cc2"/><ellipse cx="88" cy="70" rx="6" ry="3.5" fill="#ff9cc2"/>`
      + brilho(44, 32, 10, 5, -30, 0.7),
  },
  candy: {
    emoji: '🍬',
    // No jogo é a bala de milho do chifre: amarela, laranja e branca.
    desenho: (c) => {
      const d = 'M64 10 Q72 10 76 20 L108 100 Q112 116 96 116 H32 Q16 116 20 100 L52 20 Q56 10 64 10 Z';
      const recorte = c.clip(`<path d="${d}"/>`);
      return `<g clip-path="${recorte}">`
        + `<rect x="0" y="0" width="128" height="46" fill="${c.g('branco', 8, 46)}"/>`
        + `<rect x="0" y="46" width="128" height="36" fill="${c.g('laranja', 46, 82)}"/>`
        + `<rect x="0" y="82" width="128" height="40" fill="${c.g('ouro', 82, 118)}"/></g>`
        + `<path d="M40 46 H88 M27 82 H101" stroke="${O}" stroke-width="3.5" opacity=".4"/>`
        + `<path d="${d}" fill="none" ${st()}/>`
        + brilho(54, 36, 4, 12, 20, 0.6);
    },
  },
  // --- Chapéus (leva 4) -----------------------------------------------------
  womans_hat: {
    emoji: '👒',
    // O chapéu de palha: aba larga, fita rosa e uma flor do lado.
    desenho: (c) => `<ellipse cx="64" cy="84" rx="58" ry="20" fill="${c.g(['#fff0b8', '#e0a845'], 64, 104)}" ${st()}/>`
      + `<path d="M30 84 Q28 40 64 36 Q100 40 98 84 Q64 92 30 84 Z" fill="${c.g(['#fff3c4', '#e8b456'], 36, 90)}" ${st()}/>`
      + `<path d="M30 70 Q64 80 98 70 L98 82 Q64 92 30 82 Z" fill="${c.g('rosa', 70, 90)}" ${st(4)}/>`
      + `<path d="M18 92 Q64 104 110 92" fill="none" stroke="${O}" stroke-width="3" opacity=".35" stroke-linecap="round"/>`
      + [0, 72, 144, 216, 288].map((a) => `<circle cx="94" cy="68" r="7" fill="#fff" ${st(3)} transform="rotate(${a} 94 76)"/>`).join('')
      + `<circle cx="94" cy="76" r="6" fill="#ffd166" ${st(3)}/>`
      + brilho(48, 52, 5, 11, 20, 0.55),
  },
  billed_cap: {
    emoji: '🧢',
    // O boné de aba virada, azul, com o botão no alto e uma estrelinha.
    desenho: (c) => `<path d="M66 84 Q104 74 122 88 Q122 102 100 102 Q80 100 66 94 Z" fill="${c.g(['#8fd2ff', '#1f7fd1'], 76, 102)}" ${st()}/>`
      + `<path d="M14 90 Q12 34 62 28 Q110 30 110 86 Q64 96 14 90 Z" fill="${c.g('azul', 28, 94)}" ${st()}/>`
      + `<path d="M62 30 Q58 60 62 92 M36 36 Q30 60 34 90" fill="none" stroke="${O}" stroke-width="3.5" opacity=".35" stroke-linecap="round"/>`
      + `<circle cx="62" cy="26" r="7" fill="${c.g('vermelho', 19, 33)}" ${st(4)}/>`
      + `<polygon points="${estrela(86, 62, 13, 6)}" fill="${c.g('ouro', 49, 75)}" ${st(3.5)}/>`
      + brilho(34, 52, 5, 12, 25, 0.55),
  },
  cowboy_hat_face: {
    emoji: '🤠',
    // No jogo é o chapéu de caubói, sozinho: marrom, aba curvada e uma
    // estrela de xerife na faixa.
    desenho: (c) => `<path d="M6 70 Q14 92 36 92 H92 Q114 92 122 70 Q118 104 64 106 Q10 104 6 70 Z" fill="${c.g(['#e3b27f', '#7a4420'], 70, 106)}" ${st()}/>`
      + `<path d="M30 88 Q26 42 42 28 Q54 38 64 30 Q74 38 86 28 Q102 42 98 88 Q64 96 30 88 Z" fill="${c.g('marrom', 26, 94)}" ${st()}/>`
      + `<path d="M30 74 Q64 82 98 74 L98 86 Q64 94 30 86 Z" fill="${c.g(['#7a4a2a', '#3d2314'], 74, 94)}" ${st(4)}/>`
      + `<polygon points="${estrela(64, 82, 11, 5)}" fill="${c.g('ouro', 71, 93)}" ${st(3)}/>`
      + brilho(46, 50, 5, 12, 15, 0.45),
  },
  graduation_cap: {
    emoji: '🎓',
    // O capelo: a placa em losango, a touca embaixo e a borla dourada.
    desenho: (c) => `<path d="M30 54 V80 Q64 98 98 80 V54 Q64 70 30 54 Z" fill="${c.g('escuro', 54, 96)}" ${st()}/>`
      + `<polygon points="64,16 122,42 64,68 6,42" fill="${c.g(["#8a82ad", "#2a2438"], 16, 68)}" ${st()}/>`
      + traco('M64 42 Q96 44 106 52 L106 88', c.g('ouro', 40, 90), 5)
      + `<path d="M98 86 H114 L118 112 H94 Z" fill="${c.g('ouro', 86, 112)}" ${st(4)}/>`
      + `<circle cx="64" cy="42" r="6" fill="${c.g('ouro', 36, 48)}" ${st(3)}/>`
      + brilho(42, 38, 4, 10, -60, 0.45),
  },
  yarn: {
    emoji: '🧶',
    // No jogo é o gorro de lã: roxo, barra rosa canelada e pompom.
    desenho: (c) => `<path d="M18 86 Q16 36 64 30 Q112 36 110 86 Z" fill="${c.g('roxo', 30, 88)}" ${st()}/>`
      + `<path d="M24 60 Q64 50 104 60" fill="none" stroke="#ff8fc6" stroke-width="9" stroke-linecap="round"/>`
      + `<rect x="12" y="78" width="104" height="30" rx="14" fill="${c.g('rosa', 78, 108)}" ${st()}/>`
      + `<path d="M30 84 V102 M46 84 V102 M62 84 V102 M78 84 V102 M94 84 V102" stroke="${O}" stroke-width="3" opacity=".35" stroke-linecap="round"/>`
      + `<circle cx="64" cy="24" r="16" fill="${c.g('branco', 8, 40)}" ${st()}/>`
      + brilho(40, 50, 5, 11, 25, 0.5) + brilho(58, 18, 4, 3, -30, 0.9),
  },
  mushroom: {
    emoji: '🍄',
    // O chapéu de cogumelo: vermelho de bolinhas brancas sobre o pé creme.
    desenho: (c) => `<rect x="44" y="66" width="40" height="46" rx="14" fill="${c.g('creme', 66, 112)}" ${st()}/>`
      + `<path d="M8 74 Q10 20 64 18 Q118 20 120 74 Q64 88 8 74 Z" fill="${c.g('vermelho', 18, 84)}" ${st()}/>`
      + [[38, 44, 10], [70, 32, 8], [96, 54, 10], [60, 62, 7], [24, 64, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${st(3.5)}/>`).join('')
      + brilho(34, 34, 4, 9, 30, 0.5),
  },
  // --- Óculos (leva 4) ------------------------------------------------------
  goggles: {
    emoji: '🥽',
    // Os óculos de natação: conchas azuis de borda rosa e a tira atrás.
    desenho: (c) => traco('M6 64 Q64 44 122 64', c.g(['#ff8fc6', '#d9306a'], 44, 70), 12)
      + [36, 92].map((x) => `<circle cx="${x}" cy="66" r="27" fill="${c.g('rosa', 39, 93)}" ${st()}/>`
        + `<circle cx="${x}" cy="66" r="17" fill="${c.g('azul', 49, 83)}" ${st(4)}/>`
        + brilho(x - 6, 59, 5, 3.5, -30, 0.9)).join('')
      + traco('M58 62 Q64 58 70 62', '#ff4f88', 5),
  },
  eyeglasses: {
    emoji: '👓',
    // Os óculos de leitura: aros de ouro retangulares e vidro clarinho.
    desenho: (c) => traco('M14 58 L4 46 M114 58 L124 46', c.g('ouro', 40, 60), 5)
      + [[10, 'M12 52'], [70, 'M72 52']].map(([x]) => `<rect x="${x}" y="50" width="48" height="34" rx="12" fill="${c.g(['#f4fbff', '#bfe3ff'], 50, 84)}" stroke="${O}" stroke-width="${6 + 12}"/>`
        + `<rect x="${x}" y="50" width="48" height="34" rx="12" fill="${c.g(['#f4fbff', '#bfe3ff'], 50, 84)}" stroke="${c.g('ouro', 44, 90)}" stroke-width="8"/>`
        + brilho(x + 14, 60, 4, 8, 30, 0.8)).join('')
      + traco('M58 60 Q64 54 70 60', c.g('ouro', 50, 64), 5),
  },
  star_struck: {
    emoji: '🤩',
    // No jogo são os óculos de estrela: duas estrelas amarelas e a ponte rosa.
    desenho: (c) => traco('M50 62 Q64 54 78 62', '#ff5fa2', 6)
      + [34, 94].map((x) => `<polygon points="${estrela(x, 66, 32, 15)}" fill="${c.g('ouro', 34, 98)}" ${st()}/>`
        + brilho(x - 6, 56, 4, 7, 30, 0.75)).join(''),
  },
  robot: {
    emoji: '🤖',
    // No jogo é o visor futurista: uma faixa de vidro ciano, frisos de
    // prata e uma luzinha rosa em cada ponta.
    desenho: (c) => `<path d="M14 48 Q64 34 114 48 L114 82 Q64 96 14 82 Z" fill="${c.g('ciano', 40, 92)}" ${st()}/>`
      + traco('M16 50 Q64 37 112 50', c.g('cinza', 38, 54), 5) + traco('M16 80 Q64 93 112 80', c.g('cinza', 78, 94), 5)
      + `<path d="M40 54 L60 52 L46 78 L28 80 Z" fill="#fff" opacity=".55"/>`
      + [12, 116].map((x) => `<circle cx="${x}" cy="65" r="11" fill="${c.g(['#ffc2f0', '#ff3fbf'], 54, 76)}" ${st(4)}/>`).join(''),
  },
  face_with_monocle: {
    emoji: '🧐',
    // No jogo é o monóculo: aro de ouro, vidro clarinho e a correntinha.
    desenho: (c) => traco('M64 92 Q70 108 88 112 Q106 114 112 100', c.g('ouro', 90, 116), 4, { extra: 'stroke-dasharray="1 9"' })
      + `<circle cx="56" cy="54" r="38" fill="${c.g(['#f4fbff', '#bfe3ff'], 16, 92)}" stroke="${O}" stroke-width="22"/>`
      + `<circle cx="56" cy="54" r="38" fill="none" stroke="${c.g('ouro', 16, 92)}" stroke-width="10"/>`
      + `<path d="M36 44 Q42 30 56 28" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>`,
  },
  // --- Rosto (leva 5) -------------------------------------------------------
  ring: {
    emoji: '💍',
    // No jogo são os brincos de argola: duas argolas de ouro com a
    // continha rosa embaixo.
    desenho: (c) => [[38, 60], [90, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="${O}" stroke-width="${10 + 2 * 6}"/>`
      + `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="${c.g('ouro', y - 26, y + 26)}" stroke-width="10"/>`
      + `<circle cx="${x}" cy="${y + 30}" r="9" fill="${c.g('rosa', y + 21, y + 39)}" ${st(4)}/>`
      + `<path d="M${x - 18} ${y - 14} Q${x - 10} ${y - 24} ${x} ${y - 25}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>`).join(''),
  },
  two_hearts: {
    emoji: '💕',
    // Os brincos de coração: dois corações rosa pendurados em correntinhas.
    desenho: (c) => [[36, 0.5], [92, 0.42]].map(([x, k]) => {
      const t = `translate(${x - 64 * k} ${58 - 20 * k}) scale(${k})`;
      return traco(`M${x} 8 V${58 - 20 * k + 24 * k}`, c.g('ouro', 8, 50), 3)
        + `<path d="${coracao}" transform="${t}" fill="${c.g('rosa', 14, 114)}" stroke="${O}" stroke-width="${6 / k}" stroke-linejoin="round"/>`
        + brilho(x - 12 * k * 2, 58 - 20 * k + 34 * k, 4, 7, -30, 0.7);
    }).join('')
      + [36, 92].map((x) => `<circle cx="${x}" cy="10" r="6" fill="${c.g('ouro', 4, 16)}" ${st(3)}/>`).join(''),
  },
  disguised_face: {
    emoji: '🥸',
    // No jogo é o bigode: dois rolos castanhos que enrolam nas pontas.
    desenho: (c) => `<path d="M64 58 Q50 46 34 56 Q22 64 14 56 Q8 48 14 40 Q4 44 4 58 Q6 80 30 80 Q50 80 64 68 Q78 80 98 80 Q122 80 124 58 Q124 44 114 40 Q120 48 114 56 Q106 64 94 56 Q78 46 64 58 Z" fill="${c.g('marrom', 36, 82)}" ${st()}/>`
      + `<path d="M64 60 V70" stroke="${O}" stroke-width="3" opacity=".35" stroke-linecap="round"/>`
      + brilho(40, 64, 8, 3, -10, 0.45) + brilho(88, 64, 8, 3, 10, 0.45),
  },
  clown_face: {
    emoji: '🤡',
    // No jogo é o nariz de palhaço: a bolinha vermelha com brilho.
    desenho: (c) => `<circle cx="64" cy="66" r="44" fill="${c.g('vermelho', 22, 110)}" ${st()}/>`
      + brilho(48, 46, 12, 8, -35, 0.85) + brilho(84, 92, 5, 3, -35, 0.3),
  },
  blush: {
    emoji: '😊',
    // No jogo são as bochechas coradas: duas manchinhas rosa com purpurina.
    desenho: (c) => [[28, 74], [100, 74]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="23" ry="17" fill="${c.g(['#ffc2da', '#ff6fa6'], y - 17, y + 17)}" ${st()}/>`).join('')
      + [[22, 40, 11], [54, 34, 8], [104, 38, 11], [82, 104, 7]].map(([x, y, r]) => `<polygon points="${estrela(x, y, r, r * 0.45)}" fill="${c.g('ouro', y - r, y + r)}" ${st(3)}/>`).join(''),
  },
  // --- Pescoço (leva 6) -----------------------------------------------------
  necktie: {
    emoji: '👔',
    // No jogo é a gravata: azul de bolinhas amarelas, com o colarinho branco.
    desenho: (c) => `<path d="M56 40 H72 L94 100 L64 124 L34 100 Z" fill="${c.g(['#6fb2ff', '#1f5fd1'], 40, 124)}" ${st()}/>`
      + [[64, 58], [56, 76], [72, 76], [64, 94], [50, 100], [78, 100], [64, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffd23d"/>`).join('')
      + `<path d="M48 22 H80 L74 44 H54 Z" fill="${c.g(['#6fb2ff', '#1f5fd1'], 22, 44)}" ${st()}/>`
      + `<path d="M22 10 L56 22 L50 46 Z M106 10 L72 22 L78 46 Z" fill="${c.g('branco', 10, 46)}" ${st()}/>`
      + brilho(58, 70, 3, 10, 15, 0.45),
  },
  camera: {
    emoji: '📷',
    // A câmera de turista: corpo escuro com faixa rosa e a lente azul.
    desenho: (c) => `<rect x="36" y="22" width="30" height="16" rx="4" fill="${c.g('escuro', 22, 38)}" ${st()}/>`
      + `<rect x="88" y="24" width="16" height="12" rx="4" fill="${c.g('vermelho', 24, 36)}" ${st(4)}/>`
      + `<rect x="10" y="34" width="108" height="78" rx="16" fill="${c.g('escuro', 34, 112)}" ${st()}/>`
      + `<rect x="10" y="66" width="108" height="20" fill="${c.g('rosa', 66, 86)}" stroke="${O}" stroke-width="3.5"/>`
      + `<circle cx="64" cy="74" r="28" fill="${c.g(['#5d5677', '#2a2438'], 46, 102)}" ${st()}/>`
      + `<circle cx="64" cy="74" r="16" fill="${c.g('azul', 58, 90)}" ${st(4)}/>`
      + `<rect x="94" y="44" width="14" height="10" rx="3" fill="#fff" ${st(3)}/>`
      + brilho(58, 68, 5, 3.5, -30, 0.9) + brilho(28, 46, 3, 8, 20, 0.35),
  },
  // --- Patas (leva 7) -------------------------------------------------------
  rabbit_face: {
    emoji: '🐰',
    // No jogo são as pantufas de coelhinho: a carinha branca, orelhas em pé.
    desenho: (c) => [[42, -12], [86, 12]].map(([x, r]) => `<g transform="rotate(${r} ${x} 46)"><ellipse cx="${x}" cy="34" rx="15" ry="30" fill="${c.g('branco', 4, 64)}" ${st()}/><ellipse cx="${x}" cy="36" rx="7" ry="20" fill="#ffa6c9"/></g>`).join('')
      + `<ellipse cx="64" cy="84" rx="46" ry="38" fill="${c.g('branco', 46, 122)}" ${st()}/>`
      + `<circle cx="46" cy="80" r="6" fill="${O}"/><circle cx="82" cy="80" r="6" fill="${O}"/>`
      + `<circle cx="44" cy="78" r="2" fill="#fff"/><circle cx="80" cy="78" r="2" fill="#fff"/>`
      + `<ellipse cx="64" cy="94" rx="8" ry="6" fill="#ff7fb0" ${st(3)}/>`
      + `<ellipse cx="32" cy="98" rx="9" ry="6" fill="#ffc2da" opacity="0.8"/><ellipse cx="96" cy="98" rx="9" ry="6" fill="#ffc2da" opacity="0.8"/>`
      + brilho(44, 62, 10, 6, -30, 0.7),
  },
  thong_sandal: {
    emoji: '🩴',
    // O chinelo de praia visto de cima: sola azul, palmilha amarela, tira rosa.
    desenho: (c) => `<path d="M64 8 C92 8 102 34 98 62 C94 90 92 120 64 120 C36 120 34 90 30 62 C26 34 36 8 64 8 Z" fill="${c.g('azul', 8, 120)}" ${st()}/>`
      + `<path d="M64 18 C86 18 92 38 89 62 C86 86 84 110 64 110 C44 110 42 86 39 62 C36 38 42 18 64 18 Z" fill="${c.g('ouro', 18, 110)}"/>`
      + traco('M36 72 C40 50 54 38 64 32 C74 38 88 50 92 72', '#ff5d8f', 10)
      + `<circle cx="64" cy="32" r="9" fill="#fff" ${st(4)}/><circle cx="64" cy="32" r="3.5" fill="#ffd23d"/>`
      + brilho(48, 30, 4, 10, 15, 0.5),
  },
  wing: {
    emoji: '🪽',
    // A asinha dos pés: três penas brancas abertas em leque.
    desenho: (c) => uniao(`<path d="M18 92 C26 54 60 22 112 14 C104 40 90 58 70 66 C92 64 104 70 110 76 C96 88 80 92 62 90 C76 96 84 104 86 110 C64 116 40 112 18 92 Z"/>`, c.g('branco', 14, 116))
      + `<path d="M34 90 C52 74 72 60 98 30 M40 98 C60 90 76 82 96 78 M46 104 C58 102 68 102 78 106" fill="none" stroke="#c9bfe6" stroke-width="4" stroke-linecap="round"/>`
      + `<circle cx="22" cy="94" r="11" fill="${c.g('ouro', 83, 105)}" ${st(4)}/>`
      + brilho(60, 44, 5, 14, 50, 0.6),
  },
  glowing_star: {
    emoji: '🌟',
    // A estrelinha da tornozeleira, com o brilho em volta.
    desenho: (c) => `<polygon points="${estrela(64, 66, 54, 24)}" fill="#fff3b0" opacity="0.7"/>`
      + `<polygon points="${estrela(64, 68, 44, 20)}" fill="${c.g('ouro', 24, 112)}" ${st()}/>`
      + [[18, 22, 8], [110, 26, 7], [108, 108, 6]].map(([x, y, r]) => `<polygon points="${estrela(x, y, r, r * 0.4, 4)}" fill="#fff" ${st(3)}/>`).join('')
      + brilho(52, 52, 7, 4, -30, 0.85),
  },
  // --- Chifres (leva 8) ------------------------------------------------------
  dotted_line_face: {
    emoji: '🫥',
    // O chifre invisível: um chifre só de contorno tracejado, com cintilâncias.
    desenho: (c) => `<path d="M64 8 L92 114 H36 Z" fill="#eef7ff" opacity="0.55"/>`
      + `<path d="M64 8 L92 114 H36 Z" fill="none" stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-dasharray="11 9"/>`
      + [[30, 40, 12], [98, 58, 10], [72, 84, 9], [22, 92, 7]].map(([x, y, r]) => `<polygon points="${estrela(x, y, r, r * 0.38, 4)}" fill="${c.g('azul', y - r, y + r)}" ${st(3)}/>`).join(''),
  },
  soft_ice_cream: {
    emoji: '🍦',
    // O sorvete de máquina: espiral rosa e creme na casquinha, cereja no alto.
    desenho: (c) => `<path d="M40 70 L64 124 L88 70 Z" fill="${c.g(['#ffd79a', '#d98a3a'], 70, 124)}" ${st()}/>`
      + `<path d="M50 84 L74 102 M60 74 L82 90 M46 96 L66 110" stroke="#b86d28" stroke-width="3" stroke-linecap="round"/>`
      + `<path d="M30 72 C22 58 34 48 44 50 C38 36 50 26 62 30 C60 18 72 12 80 20 C90 24 92 38 84 44 C98 46 104 60 96 72 Z" fill="${c.g(['#ffe1ee', '#ff8fbe'], 14, 72)}" ${st()}/>`
      + `<path d="M40 60 C56 66 74 64 88 56 M50 44 C60 48 72 46 78 40" fill="none" stroke="#fff6fa" stroke-width="5" stroke-linecap="round"/>`
      + `<circle cx="74" cy="14" r="10" fill="${c.g('vermelho', 4, 24)}" ${st(4)}/>`
      + brilho(48, 50, 4, 8, -30, 0.6),
  },
  carrot: {
    emoji: '🥕',
    // O chifre de cenoura: laranja com ranhuras e o tufo de folhas.
    desenho: (c) => uniao(`<path d="M52 38 C38 18 44 8 54 14 C56 4 70 4 68 18 C78 8 90 14 80 34 Z"/>`, c.g('verde', 4, 40))
      + `<path d="M40 40 C52 30 76 30 88 40 L66 122 C64 126 62 126 60 122 Z" fill="${c.g('laranja', 34, 124)}" ${st()}/>`
      + `<path d="M48 58 H62 M70 76 H82 M54 92 H66 M66 106 H72" stroke="#c8540a" stroke-width="4" stroke-linecap="round"/>`
      + brilho(54, 52, 4, 10, 15, 0.55),
  },
  candle: {
    emoji: '🕯️',
    // A vela de aniversário: listras em espiral e a chaminha acesa.
    desenho: (c) => `<rect x="46" y="48" width="36" height="72" rx="6" fill="${c.g('branco', 48, 120)}" ${st()}/>`
      + `<g clip-path="${c.clip('<rect x="46" y="48" width="36" height="72" rx="6"/>')}">`
      + [48, 72, 96, 120].map((y) => `<path d="M40 ${y + 10} L90 ${y - 10} L90 ${y + 2} L40 ${y + 22} Z" fill="#ff7fb0"/>`).join('') + `</g>`
      + `<rect x="46" y="48" width="36" height="72" rx="6" fill="none" ${st()}/>`
      + `<path d="M64 48 V38" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M64 6 C76 20 80 30 74 38 C70 43 58 43 54 38 C48 30 54 18 64 6 Z" fill="${c.g('laranja', 6, 42)}" ${st(4)}/>`
      + `<ellipse cx="64" cy="32" rx="5" ry="8" fill="#fff4b0"/>`
      + brilho(54, 62, 3, 9, 10, 0.55),
  },
  // --- Conjunto camaleão ---------------------------------------------------
  lizard: {
    emoji: '🦎',
    // O camaleão que dá nome ao conjunto que muda de cor: o corpo num
    // degradê de arco-íris, o rabo enrolado e o olhão.
    desenho: (c) => {
      return traco('M44 82 C26 84 14 98 22 110 C30 120 46 112 40 102 C36 96 28 100 30 104', '#ffb347', 12)
        + `<path d="M36 80 C40 52 66 38 92 42 C110 44 120 58 116 70 C112 82 96 86 80 86 C64 88 46 90 36 80 Z" fill="${c.g(['#ffd23d', '#ff7fb0'], 38, 90)}" ${st()}/>`
        + `<path d="M58 44 C62 34 74 30 82 36" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>`
        + traco('M56 86 L50 102 M88 86 L94 102', '#7fd4ff', 9)
        + `<circle cx="98" cy="58" r="12" fill="${c.g('verde', 46, 70)}" ${st(4)}/>`
        + `<circle cx="100" cy="58" r="5" fill="${O}"/>`
        + `<path d="M112 72 C106 76 100 76 96 74" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round"/>`
        + [[60, 66, '#7fd4ff'], [74, 58, '#5fd38a'], [72, 76, '#c39bff']].map(([x, y, cor]) => `<circle cx="${x}" cy="${y}" r="6" fill="${cor}"/>`).join('')
        + brilho(66, 52, 10, 4, -15, 0.6);
    },
  },
  // --- Caudas (leva 9) -------------------------------------------------------
  cat_face: {
    emoji: '🐱',
    // A cauda de gatinho: a carinha laranja listrada, de orelhas pontudas.
    desenho: (c) => [[1, 30], [-1, 98]].map(([lado, x]) => `<path d="M${x - lado * 4} 60 L${x - lado * 6} 14 L${x + lado * 30} 40 Z" fill="${c.g('laranja', 14, 62)}" ${st()}/><path d="M${x - lado * 2} 50 L${x - lado * 2} 26 L${x + lado * 18} 42 Z" fill="#ffc2da"/>`).join('')
      + `<ellipse cx="64" cy="76" rx="48" ry="40" fill="${c.g('laranja', 36, 116)}" ${st()}/>`
      + `<path d="M56 40 L58 52 M64 38 V52 M72 40 L70 52" fill="none" stroke="#c85f1c" stroke-width="5" stroke-linecap="round"/>`
      + `<ellipse cx="46" cy="74" rx="6" ry="8" fill="${O}"/><ellipse cx="82" cy="74" rx="6" ry="8" fill="${O}"/>`
      + `<circle cx="44" cy="71" r="2.2" fill="#fff"/><circle cx="80" cy="71" r="2.2" fill="#fff"/>`
      + `<path d="M58 88 L70 88 L64 95 Z" fill="#ff7fb0" ${st(3)}/>`
      + `<path d="M64 95 C62 102 54 102 52 98 M64 95 C66 102 74 102 76 98" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round"/>`
      + `<path d="M8 84 L34 88 M10 98 L34 94 M120 84 L94 88 M118 98 L94 94" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round"/>`
      + brilho(40, 52, 10, 5, -25, 0.6),
  },
  // --- Conjunto gatinho ------------------------------------------------------
  smiley_cat: {
    emoji: '😺',
    // As orelhas de gatinho: a tiara rosa em arco com as duas orelhas
    // laranja, de ponta mais escura e o rosa por dentro.
    desenho: (c) => `<path d="M14 112 C14 54 114 54 114 112" fill="none" stroke="${O}" stroke-width="${14 + 2 * 6}" stroke-linecap="round"/>`
      + `<path d="M14 112 C14 54 114 54 114 112" fill="none" stroke="${c.g('rosa', 56, 112)}" stroke-width="14" stroke-linecap="round"/>`
      + [[1, 34], [-1, 94]].map(([lado, x]) => `<g transform="rotate(${-lado * 14} ${x} 70)">`
        + `<path d="M${x - 24} 76 L${x - lado * 4} 10 L${x + 24} 76 Z" fill="${c.g(['#ffa95a', '#e8621a'], 10, 76)}" ${st()}/>`
        + `<path d="M${x - lado * 4 - 7} 30 L${x - lado * 4} 10 L${x - lado * 4 + 7} 30 Z" fill="#c8641e"/>`
        + `<path d="M${x - 10} 68 L${x - lado * 3} 38 L${x + 10} 68 Z" fill="${c.g(['#ffd2e4', '#ff8fbf'], 38, 68)}" ${st(4)}/>`
        + `</g>`).join('')
      + brilho(22, 58, 3, 8, -20, 0.55),
  },
  kissing_cat: {
    emoji: '😽',
    // Os bigodes e o nariz: o focinho creme de duas almofadas, o narizinho
    // rosa de triângulo e três bigodes de cada lado.
    desenho: (c) => `<path d="M6 58 L40 66 M4 78 L40 76 M8 98 L40 86 M122 58 L88 66 M124 78 L88 76 M120 98 L88 86" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>`
      + uniao(`<circle cx="48" cy="80" r="24"/><circle cx="80" cy="80" r="24"/>`, c.g('creme', 56, 104))
      + `<path d="M64 80 V94" stroke="${O}" stroke-width="4" stroke-linecap="round" opacity=".5"/>`
      + `<path d="M42 44 Q40 34 50 34 H78 Q88 34 86 44 Q80 62 64 70 Q48 62 42 44 Z" fill="${c.g('rosa', 34, 70)}" ${st()}/>`
      + brilho(54, 42, 7, 3.5, -10, 0.7) + brilho(40, 72, 6, 3, -30, 0.55),
  },
  cat: {
    emoji: '🐈',
    // A coleira de gatinho: o anel rosa de bolinhas brancas visto de
    // frente, a fivela dourada, o sininho grande e a plaquinha de peixe.
    desenho: (c) => `<ellipse cx="64" cy="44" rx="48" ry="25" fill="none" stroke="${O}" stroke-width="${15 + 12}"/>`
      + `<ellipse cx="64" cy="44" rx="48" ry="25" fill="none" stroke="${c.g('rosa', 19, 69)}" stroke-width="15"/>`
      + [[16, 44], [31, 26], [64, 19], [97, 26], [112, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#fff"/>`).join('')
      + `<rect x="26" y="54" width="13" height="21" rx="3" fill="${c.g('ouro', 54, 75)}" ${st(4)} transform="rotate(-35 32 64)"/>`
      + `<path d="M88 90 Q98 82 108 90 L118 83 V97 L108 91 Q98 98 88 90 Z" fill="${c.g('azul', 82, 98)}" ${st(4)}/>`
      + `<circle cx="64" cy="118" r="7" fill="${c.g(['#d9a020', '#8a5a00'], 111, 125)}" ${st(4)}/>`
      + `<path d="M64 70 Q44 72 44 96 Q44 108 36 114 H92 Q84 108 84 96 Q84 72 64 70 Z" fill="${c.g('ouro', 70, 114)}" ${st()}/>`
      + `<circle cx="64" cy="69" r="5" fill="none" stroke="${O}" stroke-width="4"/>`
      + brilho(54, 92, 3.5, 9, 10, 0.6) + brilho(30, 30, 8, 3, -25, 0.55),
  },
  paw_prints: {
    emoji: '🐾',
    // As patas de gatinho: a marca da pata em rosa, a almofada grande e os
    // quatro feijõezinhos em leque.
    desenho: (c) => `<path d="M64 62 C80 62 100 78 100 96 C100 110 88 114 78 110 C70 107 58 107 50 110 C40 114 28 110 28 96 C28 78 48 62 64 62 Z" fill="${c.g('rosa', 62, 114)}" ${st()}/>`
      + [[20, 56, -25], [46, 30, -8], [82, 30, 8], [108, 56, 25]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="17" fill="${c.g('rosa', y - 17, y + 17)}" ${st()} transform="rotate(${r} ${x} ${y})"/>`).join('')
      + brilho(48, 76, 9, 4, -25, 0.6) + brilho(42, 24, 3, 6, -10, 0.6) + brilho(78, 24, 3, 6, 10, 0.6),
  },
  confetti_ball: {
    emoji: '🎊',
    // A cauda de serpentina: a bola de festa partida em duas metades que
    // abrem como concha, com as fitas e os confetes saltando do meio.
    desenho: (c) => traco('M60 92 C50 70 34 64 26 40 C22 28 30 18 38 24', '#5fb8ff', 7)
      + traco('M64 90 C66 66 58 46 66 26 C70 16 80 14 82 22', '#ff5d8f', 7)
      + traco('M68 92 C80 72 98 66 100 44 C102 32 112 28 116 36', '#5fd38a', 7)
      + `<path d="M64 116 C40 116 22 100 22 78 L64 78 Z" fill="${c.g('ouro', 70, 116)}" ${st()} transform="rotate(-28 64 116)"/>`
      + `<path d="M64 116 C88 116 106 100 106 78 L64 78 Z" fill="${c.g('ouro', 70, 116)}" ${st()} transform="rotate(28 64 116)"/>`
      + [[44, 14, '#ffd23d', 20], [100, 14, '#b48cff', -30], [14, 62, '#ff5d8f', 40], [116, 64, '#ffd23d', 10], [84, 46, '#5fb8ff', -20]].map(([x, y, cor, r]) => `<rect x="${x - 6}" y="${y - 4}" width="12" height="8" rx="2" fill="${cor}" ${st(3)} transform="rotate(${r} ${x} ${y})"/>`).join('')
      + brilho(34, 90, 8, 4, 30, 0.6),
  },
  chipmunk: {
    emoji: '🐿️',
    // A cauda de esquilo: o rabão fofo enrolado atrás do esquilinho sentado.
    desenho: (c) => `<path d="M70 112 C112 110 124 72 112 44 C102 20 74 14 66 32 C60 46 78 52 86 44 C96 58 92 82 70 92 Z" fill="${c.g('marrom', 14, 112)}" ${st()}/>`
      + `<path d="M84 30 C96 30 106 40 108 52" fill="none" stroke="#f3c58a" stroke-width="7" stroke-linecap="round"/>`
      + `<path d="M28 116 C22 96 26 76 40 68 C56 60 72 72 72 92 C72 106 66 116 56 116 Z" fill="${c.g('laranja', 62, 116)}" ${st()}/>`
      + `<path d="M40 114 C38 100 42 88 50 86 C58 88 60 100 58 114 Z" fill="#fff1d6"/>`
      + `<path d="M30 44 L28 22 L44 34 Z" fill="${c.g('laranja', 22, 44)}" ${st(4)}/>`
      + `<ellipse cx="42" cy="54" rx="24" ry="20" fill="${c.g('laranja', 34, 74)}" ${st()}/>`
      + `<circle cx="48" cy="50" r="5" fill="${O}"/><circle cx="46.5" cy="48.5" r="1.8" fill="#fff"/>`
      + `<circle cx="22" cy="58" r="4" fill="${O}"/>`
      + `<ellipse cx="38" cy="64" rx="7" ry="4" fill="#ffc2da" opacity="0.8"/>`
      + brilho(36, 42, 8, 4, -25, 0.6),
  },
};
