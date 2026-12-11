// Gera assets/logo-adrianomaringolo-dev.svg: a assinatura "adrianomaringolo"
// em letras geométricas retas (traços de espessura única, sem fonte
// nenhuma — o desenho é nosso, então não depende de licença nem de fonte
// instalada) e o ".dev" numa caixa escura com as letras vazadas.
//
// Uso: node scripts/logo-autor.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const COR = '#2a1b4d';     // o roxo-escuro do jogo
const W = 2.7;             // espessura do traço
const BASE = 20;           // linha de base; altura-x em 8, ascendente em 0
const GAP = 4.2;           // espaço entre letras

// Cada letra: { w: largura, d: caminhos (traço) , quadrados: [[x,y,l]] }.
// Coordenadas locais, y para baixo; a letra sai com x somado ao avanço.
const o = (r = 4.7) => `M${5.7 - r} 14 a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const L = {
  a: { w: 11.4, d: [o(), 'M10.4 8 V20'] },
  d: { w: 11.4, d: [o(), 'M10.4 0 V20'] },
  o: { w: 11.4, d: [o()] },
  g: { w: 11.4, d: [o(), 'M10.4 8 V21 a4 4 0 0 1 -4 4 H2.5'] },
  e: { w: 11.4, d: ['M1 14 H10.4 A4.7 4.7 0 1 0 9.1 17.3'] },
  r: { w: 8, d: ['M1.3 8 V20', 'M1.3 14 C1.3 10 4 8 7.6 8'] },
  n: { w: 10.4, d: ['M1.3 8 V20', 'M1.3 13.5 A4.4 4.4 0 0 1 9.1 12.5 V20'] },
  m: { w: 17.4, d: ['M1.3 8 V20', 'M1.3 13.5 A3.9 3.9 0 0 1 8.7 12.5 V20', 'M8.7 13.5 A3.9 3.9 0 0 1 16.1 12.5 V20'] },
  l: { w: 2.6, d: ['M1.3 0 V20'] },
  i: { w: 2.6, d: ['M1.3 8 V20'], quadrados: [[0, 0.6, 2.6]] },
  // O vértice do v em bisel: com a ponta viva ele vazaria da linha de base.
  v: { w: 11.4, d: ['!M0.8 8 L5.7 19.2 L10.6 8'] },
  '.': { w: 2.6, d: [], quadrados: [[0, 17.4, 2.6]] },
};

function compor(texto, x0) {
  let x = x0;
  const tracos = [];
  const quadrados = [];
  for (const c of texto) {
    const g = L[c];
    for (const d of g.d) {
      const bisel = d.startsWith('!');
      tracos.push(`<path transform="translate(${x.toFixed(2)} 0)"${bisel ? ' stroke-linejoin="bevel"' : ''} d="${bisel ? d.slice(1) : d}"/>`);
    }
    for (const [qx, qy, ql] of g.quadrados || []) {
      quadrados.push(`<rect x="${(x + qx).toFixed(2)}" y="${qy}" width="${ql}" height="${ql}"/>`);
    }
    x += g.w + GAP;
  }
  return { tracos, quadrados, fim: x - GAP };
}

const nome = compor('adrianomaringolo', 0);
const CAIXA_X = nome.fim + 5.5;
const PAD = 5;
const dev = compor('.dev', CAIXA_X + PAD);
const CAIXA_W = dev.fim + PAD - CAIXA_X;
const LARGURA = CAIXA_X + CAIXA_W;
const Y0 = -4;
const ALTURA = 33;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 ${Y0} ${(LARGURA + 2).toFixed(2)} ${ALTURA}" role="img" aria-label="adrianomaringolo.dev">
  <title>adrianomaringolo.dev</title>
  <defs>
    <!-- A caixa do .dev: tudo branco, e as letras em preto furam o fundo. -->
    <mask id="vazado" maskUnits="userSpaceOnUse" x="${CAIXA_X.toFixed(2)}" y="-3" width="${CAIXA_W.toFixed(2)}" height="27">
      <rect x="${CAIXA_X.toFixed(2)}" y="-3" width="${CAIXA_W.toFixed(2)}" height="27" fill="#fff"/>
      <g fill="none" stroke="#000" stroke-width="${W}" stroke-linejoin="miter">
        ${dev.tracos.join('\n        ')}
      </g>
      <g fill="#000">
        ${dev.quadrados.join('\n        ')}
      </g>
    </mask>
  </defs>
  <g fill="none" stroke="${COR}" stroke-width="${W}" stroke-linejoin="miter">
    ${nome.tracos.join('\n    ')}
  </g>
  <g fill="${COR}">
    ${nome.quadrados.join('\n    ')}
  </g>
  <rect x="${CAIXA_X.toFixed(2)}" y="-3" width="${CAIXA_W.toFixed(2)}" height="27" rx="2.2" fill="${COR}" mask="url(#vazado)"/>
</svg>
`;
writeFileSync(join(import.meta.dirname, '..', 'assets', 'logo-adrianomaringolo-dev.svg'), svg);
console.log(`✅ assets/logo-adrianomaringolo-dev.svg (${LARGURA.toFixed(0)}×${ALTURA})`);
