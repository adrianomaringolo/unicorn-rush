// Modelo do unicórnio: construído inteiramente com formas simples (low poly),
// sem arquivos externos. Retorna um grupo com as partes nomeadas para animar.
//
// Hierarquia:
//   unicorn (raiz, fica no chão)
//     ├─ torso  → corpo, pescoço, cabeça, crina, rabo e asas (galopa junto)
//     └─ 4 pivôs de perna (giram no ombro/quadril)
import * as THREE from 'three';
import { CHARACTERS } from './characters.js';
import { asaDeFogo } from './fogo.js';
import { animarCamaleao } from './camaleao.js';

const mat = (color, opts = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts });

// ---------------------------------------------------------------------------
// Crina e rabo
//
// Cada mecha é uma corrente de elos: o elo seguinte nasce na ponta do anterior
// e afina um pouquinho. Girando cada elo alguns graus, a mecha vira uma curva
// contínua de cabelo — nada de bolinhas soltas.
// ---------------------------------------------------------------------------
// `curva` é o quanto cada nó dobra em relação ao anterior: com 0 a mecha é
// um espeto, e com 0,2 ela vira uma onda. É o que separa "fio de cabelo" de
// "cabelo de desenho", que é o que as ilustrações do livro têm.
// `achatarEm` diz em que eixo a mecha é fina. O padrão é `x` (fina de lado,
// larga de frente), que serve para crina e franja. O rabo precisa do
// contrário — ver o porquê em makeTail.
// `afunila` é o quanto a mecha estreita da base até a ponta: 0,66 deixa a
// ponta com um terço da largura (mecha de cabelo), 0,92 fecha quase num bico
// (a ponta do rabo da escultura).
// `juntas` põe uma bolinha em cada junta, do tamanho da mecha ali: com a
// mecha dobrando, os elos abriam uma quina em cada junta e a mecha saía em
// degraus. Com a bolinha a curva fica contínua, como um cacho.
function makeLock(color, { length = 0.9, width = 0.14, segments = 5, flatten = 0.45, fiery = false, curva = 0, achatarEm = 'x', afunila = 0.66, juntas = false } = {}) {
  const root = new THREE.Group();
  const joints = [];
  const segLength = length / segments;
  let parent = root;

  for (let i = 0; i < segments; i++) {
    // Afina até um terço: em bico vira espinho de cacto, e sem afinar
    // nenhum vira tábua. O meio-termo é o que lê como mecha.
    const top = width * (1 - (i / segments) * afunila);
    const bottom = width * (1 - ((i + 1) / segments) * afunila);

    const joint = new THREE.Group();
    if (i > 0) joint.position.y = -segLength;

    // `color` pode ser uma cor só (crina, franja) ou uma lista — aí cada nó
    // pega a sua, e a mecha sai listrada ao longo do comprimento. É o que o
    // rabo usa: listra que se vê de qualquer ângulo, ao contrário da cor por
    // mecha, que só aparece de um lado.
    const cor = Array.isArray(color) ? color[i % color.length] : color;
    const material = fiery
      ? mat(cor, { emissive: cor, emissiveIntensity: 0.9 })
      : mat(cor);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, segLength * 1.06, 8),
      material
    );
    mesh.position.y = -segLength / 2;
    mesh.scale[achatarEm] = flatten;   // fina num eixo: mecha de cabelo, não tubo
    mesh.castShadow = true;

    joint.add(mesh);
    if (juntas && i > 0) {
      const bolinha = new THREE.Mesh(new THREE.SphereGeometry(top, 8, 6), material);
      bolinha.scale[achatarEm] = flatten;
      joint.add(bolinha);
    }
    parent.add(joint);
    parent = joint;
    joints.push(joint);
  }

  // Fogo: uma línguinha clara na ponta da mecha.
  if (fiery) {
    const lingua = new THREE.Mesh(
      new THREE.ConeGeometry(width * 0.34, segLength * 1.5, 5),
      mat(0xfff3c4, { emissive: 0xffd166, emissiveIntensity: 1 })
    );
    lingua.position.y = -segLength * 0.9;
    parent.add(lingua);
  }

  root.userData.joints = joints;
  root.userData.curva = curva;
  root.userData.phase = 0;
  root.userData.fiery = fiery;
  return root;
}

// Um cacho de crina: um tubo liso que segue uma curva e afina da raiz até
// a ponta, numa peça só. As mechas montadas em elos (makeLock), dobradas
// em cacho, saíam como cones empilhados: cada elo uma quina. Aqui a curva
// é contínua e o sombreado é suave, como o cabelo de desenho.
//
// Fica dentro de um "elo" só, para o animateLock balançar o cacho inteiro
// com o vento, do mesmo jeito que balança as outras mechas.
function makeCacho(color, pontos, raio) {
  const curva = new THREE.CatmullRomCurve3(pontos, false, 'catmullrom', 0.5);
  const ANEIS = 16, LADOS = 8;
  const geo = new THREE.TubeGeometry(curva, ANEIS, raio, LADOS);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / (LADOS + 1)) / ANEIS;
    const centro = curva.getPoint(t);
    // Gordinho logo depois da raiz e fechando numa ponta.
    const k = Math.sin(Math.min(1, t * 3 + 0.35) * Math.PI / 2) * (1 - t * 0.85);
    pos.setXYZ(i,
      centro.x + (pos.getX(i) - centro.x) * k,
      centro.y + (pos.getY(i) - centro.y) * k,
      centro.z + (pos.getZ(i) - centro.z) * k);
  }
  geo.computeVertexNormals();
  const root = new THREE.Group();
  const joint = new THREE.Group();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
  mesh.castShadow = true;
  joint.add(mesh);
  root.add(joint);
  root.userData.joints = [joint];
  root.userData.curva = 0;
  root.userData.phase = 0;
  return root;
}

// Crina: uma fileira de cachos lisos ao longo da crista do pescoço. Cada um
// sobe da crista, vira para trás e cai para um lado, enrolando a ponta para
// cima. Os lados se alternam, então de trás (a câmera do jogo) se vê a
// crina dos dois lados do pescoço, e de perfil a silhueta é de ondas.
//
// A crina de fogo do Brasa continua sendo a fileira em pé de antes (ver
// makeManeDeFogo): labareda sobe, não cai.
function makeMane(colors, fiery = false) {
  if (fiery) return makeManeDeFogo(colors);
  const mane = new THREE.Group();
  const locks = [];
  const rows = 9;
  for (let row = 0; row < rows; row++) {
    const u = row / (rows - 1);        // 0 = nuca, 1 = cernelha
    const lado = row % 2 ? 1 : -1;
    const k = 0.8 + Math.sin(u * Math.PI * 0.85) * 0.35;   // maiores no meio
    const P = (x, y, z) => new THREE.Vector3(lado * x * k, y * k, z * k);
    const lock = makeCacho(colors[row % colors.length], [
      P(0, -0.04, 0), P(0.04, 0.12, 0.08), P(0.13, 0.1, 0.22),
      P(0.22, -0.06, 0.26), P(0.24, -0.2, 0.18), P(0.18, -0.2, 0.1),
    ], 0.15);
    lock.position.set(0, 1.9 - u * 0.62, -0.76 + u * 0.5);
    // Acompanha a inclinação do pescoço.
    lock.rotation.x = 0.35 - u * 0.25;
    lock.userData.phase = row * 0.5;
    mane.add(lock);
    locks.push(lock);
  }
  // Não há "raiz" por baixo dos cachos: a faixa que havia ali para o
  // pescoço não aparecer careca tinha a ponta de cima saindo do meio da
  // crina como uma bola, e os cachos já cobrem a crista sozinhos.

  mane.userData.locks = locks;
  return mane;
}

function makeManeDeFogo(colors, fiery = true) {
  const mane = new THREE.Group();
  const locks = [];
  const rows = 7;

  for (let row = 0; row < rows; row++) {
    const u = row / (rows - 1);        // 0 = nuca, 1 = cernelha

    // Crista no **alto** do pescoço, e não mechas caindo dos dois lados.
    //
    // É o que a escultura de referência faz, e resolve um problema antigo:
    // caindo pelas laterais, as mechas ficavam de perfil para a câmera do
    // jogo (que vem de trás) e liam como plaquinhas coloridas grudadas no
    // pescoço. Em cima, elas formam uma silhueta recortada que se reconhece
    // de longe — que é o que uma crina faz num bicho correndo.
    const lock = makeLock(colors[row % colors.length], {
      length: 0.26 + Math.sin(u * Math.PI * 0.85) * 0.22,
      width: 0.3,
      segments: 3,
      flatten: fiery ? 0.62 : 0.2,      // placa fina, vista de lado
      curva: fiery ? 0 : 0.12,
      fiery,
    });
    lock.position.set(0, 1.86 - u * 0.62, -0.76 + u * 0.5);
    // A mecha nasce apontando para baixo; isto a põe em pé e tombada para
    // trás, acompanhando a inclinação do pescoço.
    lock.rotation.x = -2.62 + u * 0.5;
    lock.userData.phase = row * 0.5;
    mane.add(lock);
    locks.push(lock);
  }

  mane.userData.locks = locks;
  return mane;
}


// Rabo: um feixe de mechas grossas e redondas, uma por cor, agrupadas em
// roda (e não lado a lado), saindo da garupa e caindo numa curva que vira
// para trás na ponta. Em roda, sempre se vê mais de uma cor, de qualquer
// ângulo; redondas, elas têm volume.
//
// O de antes eram mechas chapadas lado a lado, retas e quase na
// horizontal: de lado lia como uma espátula e de trás como uma placa. O de
// fogo do Brasa continua como era (ver makeTailDeFogo).
function makeTail(colors, fiery = false) {
  if (fiery) return makeTailDeFogo(colors);
  const tail = new THREE.Group();
  const locks = [];
  const count = Math.max(colors.length, 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const lock = makeLock(colors[i % colors.length], {
      length: 1.25 - (i % 2) * 0.12,
      width: 0.15,
      segments: 7,
      flatten: 0.78,
      afunila: 0.85,
      // Positiva: cada junta puxa a mecha para baixo — o rabo sai para trás
      // da garupa e cai numa vírgula.
      curva: 0.08,
      juntas: true,
    });
    // Em roda na raiz, quase paralelas: o feixe fica unido do começo ao
    // fim, e as pontas não abrem em leque.
    lock.position.set(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.05);
    lock.rotation.set(Math.sin(a) * 0.05, 0, -Math.cos(a) * 0.05);
    lock.userData.phase = i * 0.6;
    tail.add(lock);
    locks.push(lock);
  }
  tail.userData.locks = locks;
  return tail;
}

function makeTailDeFogo(colors, fiery = true) {
  const tail = new THREE.Group();
  const locks = [];
  // Uma mecha por cor — é o que faz o listrado correr **na vertical**, ao
  // longo do rabo, como mechas de cabelo de verdade, em vez de em faixas
  // atravessando ele (o desenho antigo, cor por nó em três fios grossos).
  // Mais mechas e mais finas é o que evita o problema que tinha tirado essa
  // ideia da primeira vez: com só três bem grossas, de trás — o ângulo da
  // câmera do jogo — uma cobria as outras e virava uma placa da cor dela
  // só (um "escudo" na garupa). Com mais fios finos, sempre sobra mais de
  // uma cor à vista, de qualquer ângulo.
  const count = colors.length;

  // Na garupa as mechas abrem em leque (é o que deixa as cores separadas);
  // na ponta elas quase se tocam, para o rabo terminar fino e as mechas se
  // unirem, em vez de continuarem espalhadas como uma vassourinha.
  const abertura = 0.1;    // meio-afastamento de cada mecha na base
  const juncao = 0.012;    // meio-afastamento que sobra na ponta

  for (let i = 0; i < count; i++) {
    // -1 (mais à esquerda) a 1 (mais à direita), com 0 no meio — funciona
    // para qualquer quantidade de cores, par ou ímpar.
    const t = (i - (count - 1) / 2) / ((count - 1) / 2);
    const length = 1.5 - Math.abs(t) * 0.16;   // as de fora, um tico mais curtas
    const lock = makeLock(colors[i], {
      length,
      width: 0.15,                        // mais fina que antes: são mais fios
      segments: 8,
      afunila: 0.92,                     // fechando numa ponta
      // O mesmo do rabo de fogo para todo mundo: reto, varrendo para trás.
      // A curva que os outros tinham enrolava a ponta para baixo e engrossava
      // a silhueta; sem ela o rabo acompanha a linha da garupa.
      flatten: 0.8,
      curva: 0,
      fiery,
    });
    const baseX = t * abertura;
    const tipX = t * juncao;
    // Gira cada mecha (reta, sem curva) o ângulo exato que leva a base
    // aberta até a ponta quase junto ao centro — não é um leque avulso, é
    // a mesma reta virada para dentro.
    lock.position.set(baseX, 0, Math.abs(t) * 0.045);
    lock.rotation.z = Math.asin(THREE.MathUtils.clamp((tipX - baseX) / length, -1, 1));
    lock.userData.phase = i * 0.4;
    tail.add(lock);
    locks.push(lock);
  }

  tail.userData.locks = locks;
  return tail;
}






// ---------------------------------------------------------------------------
// Asas
//
// As penas nascem espalhadas ao longo do braço da asa (e não todas do mesmo
// ponto): as curtas ficam junto ao corpo e as compridas na ponta, varrendo
// para trás — é isso que dá o formato de asa de pássaro.
// ---------------------------------------------------------------------------
function makeFeather(length, width) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.35, width, length * 0.75, width * 0.85, length, width * 0.12);
  shape.bezierCurveTo(length * 0.72, -width * 0.5, length * 0.35, -width * 0.75, 0, 0);
  return shape;
}

// Raio de sol, ou labareda: comprido, pontudo e curvo — a borda de cima
// abaulada e a de baixo voltando em S até a raiz. Era um losango de quatro
// retas, e o leque deles saía quadrado, de tábuas.
function makeRay(length, width) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.3, width * 1.1, length * 0.7, width * 0.95, length, width * 0.15);
  shape.bezierCurveTo(length * 0.78, 0, length * 0.5, -width * 0.75, 0, 0);
  return shape;
}

// Pétala de véu: arredondada e macia, para asas de noite.
function makeVeil(length, width) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.2, width * 1.5, length * 0.8, width * 1.3, length, 0);
  shape.bezierCurveTo(length * 0.8, -width * 1.3, length * 0.2, -width * 1.5, 0, 0);
  return shape;
}

// Tamanho normal da asa. O ⚡ multiplica isto (ver Game.applyRushWings), por
// isso ele é exportado em vez de ficar solto no meio do código.
export const WING_SCALE = 0.95;

// Membrana de morcego: um arco entre dois "dedos", com a borda de baixo
// recortada. Em leque, três dessas dão a asa fechada e coriácea do Sombra —
// nada de pena.
function makeBat(length, width) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length * 0.96, width * 0.35);          // o dedo comprido
  shape.lineTo(length, -width * 0.05);
  // A borda de baixo volta em festões, que é o que faz parecer membrana.
  shape.bezierCurveTo(length * 0.82, -width * 0.9, length * 0.72, -width * 0.05, length * 0.6, -width * 0.62);
  shape.bezierCurveTo(length * 0.5, -width * 1.1, length * 0.4, -width * 0.1, length * 0.3, -width * 0.7);
  shape.bezierCurveTo(length * 0.2, -width * 1.12, length * 0.1, -width * 0.1, 0, 0);
  return shape;
}

// Asa de borboleta: um lobo largo e redondo, mais gordo na ponta. Dois
// deles — o da frente maior, o de trás mais curto e virado para trás — dão
// o par de asas de borboleta (um enfeite, ver accessories.js).
function makeLobe(length, width) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.1, width * 1.2, length * 0.9, width * 1.4, length, width * 0.2);
  shape.bezierCurveTo(length * 1.02, -width * 0.6, length * 0.5, -width * 0.7, 0, 0);
  return shape;
}

const WING_STYLES = {
  // Borboleta: duas asas desenhadas inteiras, não um leque (ver asaDeBorboleta).
  butterfly: { borboleta: true, count: 0, coverts: 0, shape: makeLobe },
  // Fogo: labaredas que tremulam no lugar das penas (ver fogo.js).
  fogo: { fogo: true, count: 0, coverts: 0, shape: makeRay },
  feather: {
    count: 6, shape: makeFeather, arm: 0.45,
    near: 0.6, far: 1.15, width: 0.25, taper: 0.04,
    sweepNear: 0.15, sweepFar: 1.15, coverts: 3,
  },
  ray: {
    count: 7, shape: makeRay, arm: 0.44,
    near: 0.6, far: 1.1, width: 0.27, taper: 0.05,
    sweepNear: 0.15, sweepFar: 1.1, coverts: 3,
  },
  veil: {
    count: 5, shape: makeVeil, arm: 0.4,
    near: 0.65, far: 1.15, width: 0.28, taper: 0.03,
    sweepNear: 0.12, sweepFar: 1.05, coverts: 2,
  },
  // Dragão: a mesma membrana do morcego, maior e com um dedo a mais.
  dragon: {
    count: 4, shape: makeBat, arm: 0.55,
    near: 0.85, far: 1.4, width: 0.46, taper: 0.08,
    sweepNear: 0.05, sweepFar: 1.0, coverts: 2,
  },
  // Morcego: não é leque de penas, é uma membrana só (ver asaDeMorcego).
  bat: { membrana: true, count: 0, coverts: 0, shape: makeBat },
};

// Pena fina: com 0,05 de espessura e um chanfro grosso, cada pena tinha
// mais de 1 dm e o leque empilhado virava uma tábua — de trás, a asa era
// um remo. Fina, ela continua com volume (o chanfro arredonda a borda),
// mas lê como pena.
function extrudeShape(shape) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.02, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.012, bevelSegments: 1,
  });
}

// O quanto a asa fica erguida em repouso. Deitada na horizontal, de trás
// (o ângulo da câmera do jogo) ela era só uma risca; erguida, ela faz o V
// de asa de anjinho de desenho e as penas aparecem.
const WING_LIFT = 0.55;
// E inclinada, com a borda de trás mais baixa, como asa planando. A asa
// erguida em V continuava de quina para a câmera do jogo, que vem de trás:
// correndo, cada asa era um risco. Inclinada, a superfície das penas fica
// virada para trás e para cima, que é de onde se olha.
const WING_PITCH = 0.35;

// A asa fechada: afastada para o flanco (o corpo tem ~0,42 de raio) e um
// pouco abaixo do ombro, em pé ao lado do corpo. Ver animateUnicorn.
const ASA_FECHADA = { x: 0.42, y: -0.04, z: -0.38, rx: -0.85, ry: 0.3, rz: -Math.PI / 2, tamanho: 0.78 };

// `wing` é o do personagem (`{ style, colors, scale }`) ou o de um enfeite
// de asa, que pode trazer também `material` (o que muda no material de cada
// pena: transparência das asas invisíveis e de gelo) e `brilho` (a asa
// acende na própria cor, como a de fogo — e a luz da pista não mexe nela,
// ver `ownGlow` em Game.applyTrackGlow).
// O que um enfeite de asa pode pôr na ponta de cada pena (`wing.ponta`):
// uma estrelinha dourada acesa ou a garra do dedo de uma asa de dragão.
const ESTRELINHA = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.065 : 0.16;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
  geo.translate(0, 0, -0.015);
  return geo;
})();
function pontaDaPena(tipo) {
  if (tipo === 'estrela') {
    const m = new THREE.Mesh(ESTRELINHA.clone(), new THREE.MeshLambertMaterial({ color: 0xffe066, emissive: 0xffc23d, emissiveIntensity: 0.7, flatShading: true }));
    m.userData.ownGlow = true;
    return m;
  }
  if (tipo === 'garra') {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), new THREE.MeshLambertMaterial({ color: 0xfff1d6, flatShading: true }));
    m.rotation.z = -Math.PI / 2;            // aponta para fora, na direção da pena
    return m;
  }
  return null;
}

// A asa de morcego de verdade: o braço vai do ombro ao pulso, e do pulso
// saem três dedos compridos, abertos em leque para trás. Uma membrana única
// fica esticada entre eles e volta ao corpo, e a borda de trás afunda em
// arco entre uma ponta de dedo e a próxima — é esse recorte que diz
// "morcego" de qualquer ângulo. Os ossos ficam por cima, num tom mais
// claro, e uma garrinha sai do pulso para a frente.
//
// Era um leque de três membranas de festão, cada uma uma tábua de borda
// ondulada: de trás (a câmera do jogo) ela lia como três remos empilhados.
//
// Tudo no plano do leque (o mesmo das penas): X para fora, +Y para a
// frente do unicórnio. Devolve as peças que a batida mexe.
const OSSOS_MORCEGO = {
  pulso: [0.52, 0.14],
  dedos: [[1.32, 0.02], [1.12, -0.46], [0.8, -0.78]],
  corpo: [0.1, -0.5],                 // onde a membrana volta ao corpo
};
function asaDeMorcego(fan, wing, mat) {
  const { pulso, dedos, corpo } = OSSOS_MORCEGO;
  const [px, py] = pulso;
  // O arco entre duas pontas afunda na direção do pulso.
  const arco = (a, b, fundo) => [
    (a[0] + b[0]) / 2 + (px - (a[0] + b[0]) / 2) * fundo,
    (a[1] + b[1]) / 2 + (py - (a[1] + b[1]) / 2) * fundo,
  ];
  const forma = new THREE.Shape();
  forma.moveTo(0, 0.05);
  forma.lineTo(px, py + 0.04);                       // borda da frente: o braço
  forma.lineTo(dedos[0][0], dedos[0][1] + 0.02);     // e o dedo comprido
  let anterior = dedos[0];
  for (const dedo of dedos.slice(1)) {
    forma.quadraticCurveTo(...arco(anterior, dedo, 0.42), dedo[0], dedo[1]);
    anterior = dedo;
  }
  forma.quadraticCurveTo(...arco(anterior, corpo, 0.3), corpo[0], corpo[1]);
  forma.quadraticCurveTo(-0.02, -0.2, 0, 0.05);
  const membrana = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, {
    depth: 0.014, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1,
  }), mat(wing.colors[0]));
  membrana.castShadow = true;

  // Os ossos: cilindros finos, do ombro ao pulso e do pulso a cada ponta,
  // no tom da membrana puxado para o claro — no tom de uma das cores da
  // asa eles sumiam nela.
  const corOsso = mat(new THREE.Color(wing.colors[0]).lerp(new THREE.Color(0xffffff), 0.3));
  const osso = (a, b, raio) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const comp = Math.hypot(dx, dy);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.6, raio, comp, 6), corOsso);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.007);
    m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    m.castShadow = true;
    return m;
  };
  const asa = new THREE.Group();
  asa.add(membrana, osso([0, 0.05], pulso, 0.045));
  for (const dedo of dedos) asa.add(osso(pulso, dedo, 0.03));
  // Nó do pulso e a garrinha apontando para a frente.
  const no = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 5), corOsso);
  no.position.set(px, py, 0.007);
  const garra = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 5), corOsso);
  garra.position.set(px + 0.02, py + 0.09, 0.007);
  garra.rotation.z = -0.25;
  asa.add(no, garra);

  // A batida e o recolher mexem a membrana inteira, como uma pena grande.
  asa.position.x = 0.1;
  asa.rotation.z = -0.12;
  asa.userData.t = 0.6;
  asa.userData.baseRotation = asa.rotation.z;
  fan.add(asa);
  return [asa];
}

// Asa de borboleta: a de cima (anterior) grande, quase um triângulo de
// ponta arredondada que sobe para a frente; a de baixo (posterior) um lobo
// redondo que desce para trás e termina numa caudinha. Cada uma com a
// borda escura e uma mancha redonda com miolo claro — é o contorno e o
// "olho" que dizem borboleta, mais que a cor.
//
// Eram dois ovais lisos de cada lado, que de trás liam como raquetes.
//
// No plano do leque, como as penas: X para fora, +Y para a frente.
function asaDeBorboleta(fan, wing, mat) {
  const desenho = (pontos) => {
    const s = new THREE.Shape();
    s.moveTo(...pontos[0]);
    for (let i = 1; i < pontos.length; i += 2) s.quadraticCurveTo(...pontos[i], ...pontos[i + 1]);
    return s;
  };
  // [início, (controle, ponto)…] — curvas quadráticas encadeadas.
  const ANTERIOR = desenho([
    [0, 0.04],
    [0.28, 0.5], [0.78, 0.72],          // borda da frente, subindo
    [1.22, 0.86], [1.18, 0.4],          // a ponta larga e arredondada
    [1.14, 0.0], [0.82, -0.1],          // borda de fora, descendo
    [0.4, -0.1], [0, 0.04],             // de volta à raiz
  ]);
  const POSTERIOR = desenho([
    [0, -0.02],
    [0.5, 0.02], [0.78, -0.22],         // encosta na de cima
    [0.92, -0.5], [0.66, -0.66],        // o lobo redondo
    [0.56, -0.74], [0.5, -0.92],        // a caudinha
    [0.4, -0.72], [0.26, -0.62],
    [0.02, -0.46], [0, -0.02],
  ]);
  const grossura = { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 1 };
  const corDe = (i) => new THREE.Color(wing.colors[i % wing.colors.length]);

  const montar = (forma, cor, mancha, raioMancha) => {
    const grupo = new THREE.Group();
    const asa = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, grossura), mat(cor));
    asa.castShadow = true;
    // A borda: a mesma forma um pouco maior, escura, logo atrás.
    const borda = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { ...grossura, bevelSize: 0.06 }), mat(cor.clone().multiplyScalar(0.35)));
    borda.position.z = -0.004;
    borda.scale.z = 0.8;
    grupo.add(borda, asa);
    // A mancha dos dois lados da asa, com o miolo claro.
    for (const z of [0.036, -0.022]) {
      const fora = new THREE.Mesh(new THREE.CircleGeometry(raioMancha, 14), mat(corDe(2)));
      const dentro = new THREE.Mesh(new THREE.CircleGeometry(raioMancha * 0.42, 10), mat(0xffffff));
      fora.position.set(mancha[0], mancha[1], z);
      dentro.position.set(mancha[0], mancha[1], z + Math.sign(z) * 0.002);
      if (z < 0) { fora.rotation.y = Math.PI; dentro.rotation.y = Math.PI; }
      grupo.add(fora, dentro);
    }
    fan.add(grupo);
    return grupo;
  };
  const anterior = montar(ANTERIOR, corDe(0), [0.82, 0.38], 0.15);
  const posterior = montar(POSTERIOR, corDe(1), [0.52, -0.42], 0.1);
  posterior.position.z = -0.03;            // a de baixo fica por trás da de cima

  // Batem juntas, a de baixo um pouco atrasada.
  anterior.position.x = posterior.position.x = 0.08;
  anterior.userData = { t: 0.5, baseRotation: 0 };
  posterior.userData = { t: 0.9, baseRotation: -0.1 };
  posterior.rotation.z = -0.1;
  return [anterior, posterior];
}

export function makeWing(side, wing) {
  const style = WING_STYLES[wing.style] || WING_STYLES.feather;
  const pivot = new THREE.Group();
  const extra = wing.material || {};
  const mat = (cor) => {
    const m = new THREE.MeshLambertMaterial({ color: cor, flatShading: true, ...extra });
    if (wing.brilho) m.emissive.copy(m.color).multiplyScalar(wing.brilho);
    return m;
  };

  // As penas são desenhadas em pé (plano XY) e o leque inteiro é deitado
  // depois, para a asa abrir na horizontal. Nesse plano deitado, +Y local
  // aponta para a frente do unicórnio — por isso os ângulos são negativos:
  // as penas varrem para trás.
  const fan = new THREE.Group();
  fan.rotation.x = -Math.PI / 2;
  fan.scale.x = side;                 // espelha a asa do outro lado
  pivot.add(fan);

  const feathers = style.membrana ? asaDeMorcego(fan, wing, mat)
    : style.borboleta ? asaDeBorboleta(fan, wing, mat)
    : style.fogo ? asaDeFogo(fan) : [];
  // A asa que se mexe sozinha (o fogo tremulando) — chamada a cada quadro.
  pivot.userData.animar = fan.userData.animar || null;

  // Penas grandes, espalhadas do ombro até a ponta da asa.
  for (let i = 0; i < style.count; i++) {
    const t = style.count > 1 ? i / (style.count - 1) : 0;
    const geo = extrudeShape(style.shape(
      style.near + (style.far - style.near) * t,
      style.width - t * style.taper
    ));
    // Uma pena sim, outra não sai um tom mais escura, para o leque não virar
    // uma mancha só quando visto de longe.
    const tone = new THREE.Color(wing.colors[i % wing.colors.length]);
    if (i % 2 === 1) tone.multiplyScalar(0.9);
    const feather = new THREE.Mesh(geo, mat(tone));
    feather.castShadow = true;
    // Cada pena um degrau acima da anterior e as de fora mais inclinadas
    // para cima: o leque se abre em escada e a ponta da asa curva para o
    // alto, em vez de as penas se empilharem num bloco só.
    feather.position.set(0.12 + t * style.arm, 0, t * 0.05 + i * 0.012);
    feather.rotation.y = -t * 0.32;
    feather.rotation.z = -(style.sweepNear + t * (style.sweepFar - style.sweepNear));
    feather.userData.t = t;
    feather.userData.baseRotation = feather.rotation.z;
    const ponta = wing.ponta && pontaDaPena(wing.ponta);
    if (ponta) {
      const comprimento = style.near + (style.far - style.near) * t;
      ponta.position.set(comprimento + 0.04, (style.width - t * style.taper) * 0.12, 0.01);
      ponta.castShadow = true;
      feather.add(ponta);
    }
    fan.add(feather);
    feathers.push(feather);
  }

  // Coberteiras: penas curtinhas por cima da raiz, para a asa não ficar chapada.
  for (let i = 0; i < style.coverts; i++) {
    const t = i / Math.max(1, style.coverts - 1);
    const geo = extrudeShape(style.shape(0.3 + t * 0.16, 0.13));
    const covert = new THREE.Mesh(geo, mat(wing.colors[(i + 1) % wing.colors.length]));
    covert.position.set(0.1 + t * style.arm * 0.5, 0, 0.1);
    covert.rotation.z = -(0.1 + t * 0.35);
    covert.userData.t = t * 0.4;
    covert.userData.baseRotation = covert.rotation.z;
    covert.castShadow = true;
    fan.add(covert);
    feathers.push(covert);
  }

  // Base da asa: uma almofadinha alongada que cobre a raiz das penas
  // (é ela que faz a borda da frente, sem virar um bastão saliente).
  // Vai do ombro até a metade do braço, afinando — é a borda da frente da
  // asa, com volume, que segura o leque visto de qualquer lado.
  // No tom do meio da asa: no primeiro (o mais claro), ela virava um disco
  // pálido em cima das costas de quem tem asa grande e escura (o Brasa).
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6), mat(wing.colors[Math.floor(wing.colors.length / 2)]));
  shoulder.scale.set(1.3, 0.3, 0.65);
  shoulder.position.set(side * 0.13, -0.02, -0.02);
  shoulder.castShadow = true;
  pivot.add(shoulder);

  pivot.userData.feathers = feathers;
  pivot.traverse((obj) => {
    if (!obj.isMesh) return;
    if (wing.brilho) obj.userData.ownGlow = true;
    // Asa quase transparente não faz sombra de asa inteira no chão.
    if (extra.transparent && (extra.opacity ?? 1) < 0.5) obj.castShadow = false;
  });
  // Asa camaleão (enfeite): as penas trocam de cor devagar, cada uma um
  // pouco depois da outra, do ombro para a ponta (ver camaleao.js).
  if (wing.camaleao) pivot.userData.animar = animarCamaleao(pivot, (o) => -(o.userData.t ?? 0) * 0.3);
  // `wing.scale` é o tamanho **do personagem** (a Lulu e o Limão têm asa
  // bem pequena; o Brasa e o Vovô, bem grande) — por cima do tamanho padrão
  // de qualquer asa, que é o `WING_SCALE`. Sem personagem nenhum pedindo
  // diferente, `?? 1` devolve o padrão de sempre.
  pivot.scale.setScalar(WING_SCALE * (wing.scale ?? 1));
  pivot.userData.escala = pivot.scale.x;
  return pivot;
}

// O par de asas abertas, esquerda e direita (nessa ordem: animateUnicorn
// conta com a esquerda primeiro). É o que o unicórnio usa e também a
// miniatura de um enfeite de asa, sozinha.
export function parDeAsas(wing) {
  const wings = new THREE.Group();
  const wingL = makeWing(1, wing);
  wingL.position.x = 0.28;
  wingL.rotation.set(WING_PITCH, -0.12, WING_LIFT);
  const wingR = makeWing(-1, wing);
  wingR.position.x = -0.28;
  wingR.rotation.set(WING_PITCH, 0.12, -WING_LIFT);
  wings.add(wingL, wingR);
  return wings;
}

// Troca as asas de um unicórnio já montado: pelas de um enfeite (`wing`) ou,
// com `null`, de volta às dele. O tamanho é o do personagem vezes o do
// enfeite — a asa de ferro da Lulu continua pequenininha. A pose fica a que
// estava; a animação continua de onde parou.
export function trocarAsas(unicorn, wing) {
  const { wings, character } = unicorn.userData;
  const asa = wing
    ? { ...wing, scale: (wing.scale ?? 1) * (character.wing?.scale ?? 1) }
    : character.wing;
  const velhas = [...wings.children];
  const novas = velhas.map((velha, i) => {
    const nova = makeWing(i === 0 ? 1 : -1, asa);
    nova.position.copy(velha.position);
    nova.rotation.copy(velha.rotation);
    nova.scale.setScalar(nova.userData.escala * (velha.scale.x / velha.userData.escala));
    return nova;
  });
  for (const velha of velhas) {
    wings.remove(velha);
    velha.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }
  wings.add(...novas);
}

// ---------------------------------------------------------------------------
// Marca da anca — o desenho que identifica cada personagem.
// ---------------------------------------------------------------------------
function markShape(kind) {
  const shape = new THREE.Shape();

  if (kind === 'heart') {
    shape.moveTo(0, -0.5);
    shape.bezierCurveTo(0, -0.1, 0.5, 0.1, 0.5, 0.45);
    shape.bezierCurveTo(0.5, 0.75, 0.2, 0.85, 0, 0.55);
    shape.bezierCurveTo(-0.2, 0.85, -0.5, 0.75, -0.5, 0.45);
    shape.bezierCurveTo(-0.5, 0.1, 0, -0.1, 0, -0.5);
    return shape;
  }

  if (kind === 'moon') {
    shape.absarc(0, 0, 0.5, Math.PI * 0.42, Math.PI * 1.58, false);
    shape.absarc(0.34, 0, 0.44, Math.PI * 1.3, Math.PI * 0.7, true);
    return shape;
  }

  if (kind === 'flame') {
    shape.moveTo(0, 0.62);
    shape.bezierCurveTo(0.34, 0.2, 0.42, -0.1, 0.24, -0.42);
    shape.bezierCurveTo(0.2, -0.16, 0.06, -0.12, 0.02, -0.3);
    shape.bezierCurveTo(-0.12, -0.12, -0.4, -0.12, -0.3, -0.34);
    shape.bezierCurveTo(-0.46, 0.02, -0.3, 0.32, 0, 0.62);
    return shape;
  }

  if (kind === 'rainbow') {
    shape.absarc(0, -0.2, 0.55, 0, Math.PI, false);
    shape.absarc(0, -0.2, 0.28, Math.PI, 0, true);
    return shape;
  }

  if (kind === 'leaf') {
    // Folha: duas curvas que se encontram na ponta, com o bico virado.
    shape.moveTo(0, 0.6);
    shape.bezierCurveTo(0.42, 0.28, 0.46, -0.24, 0.06, -0.58);
    shape.bezierCurveTo(-0.34, -0.24, -0.42, 0.28, 0, 0.6);
    return shape;
  }

  if (kind === 'wave') {
    // Onda: a crista quebrando, desenhada de um lado e fechada por baixo.
    shape.moveTo(-0.58, -0.18);
    shape.bezierCurveTo(-0.4, 0.34, 0.04, 0.5, 0.24, 0.16);
    shape.bezierCurveTo(0.36, -0.06, 0.2, -0.2, 0.06, -0.06);
    shape.bezierCurveTo(0.18, -0.3, 0.5, -0.24, 0.56, 0.06);
    shape.bezierCurveTo(0.6, 0.5, 0.06, 0.78, -0.28, 0.5);
    shape.bezierCurveTo(-0.52, 0.3, -0.6, 0.06, -0.58, -0.18);
    return shape;
  }

  if (kind === 'snowflake') {
    // Floco: seis braços com uma farpa em cada, desenhados em volta do centro.
    const bracos = 6;
    for (let i = 0; i < bracos; i++) {
      const a = (i / bracos) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
      const g = 0.075;                       // metade da grossura do braço
      if (i === 0) shape.moveTo(px * g, py * g);
      else shape.lineTo(px * g, py * g);
      shape.lineTo(dx * 0.34 + px * g, dy * 0.34 + py * g);
      shape.lineTo(dx * 0.42 + px * 0.16, dy * 0.42 + py * 0.16);   // farpa
      shape.lineTo(dx * 0.58, dy * 0.58);                            // ponta
      shape.lineTo(dx * 0.42 - px * 0.16, dy * 0.42 - py * 0.16);
      shape.lineTo(dx * 0.34 - px * g, dy * 0.34 - py * g);
      shape.lineTo(-px * g, -py * g);
    }
    shape.closePath();
    return shape;
  }

  if (kind === 'comet') {
    // Cometa: a cabeça redonda e a cauda afinando para trás.
    shape.moveTo(0.55, 0.28);
    shape.bezierCurveTo(0.1, 0.5, -0.3, 0.34, -0.42, 0.1);
    shape.bezierCurveTo(-0.6, -0.24, -0.2, -0.5, 0.12, -0.34);
    shape.bezierCurveTo(0.02, -0.12, 0.2, 0.02, 0.55, 0.28);
    return shape;
  }

  if (kind === 'shell') {
    // Concha: o leque com as ranhuras sugeridas pelo recorte da borda.
    shape.moveTo(0, -0.5);
    for (let i = 0; i <= 7; i++) {
      const a = Math.PI * (0.08 + (i / 7) * 0.84);
      const r = i % 2 === 0 ? 0.58 : 0.5;
      shape.lineTo(Math.cos(a) * r, Math.sin(a) * r - 0.12);
    }
    shape.closePath();
    return shape;
  }

  if (kind === 'bolt') {
    // Raio: o zigue-zague clássico, que lê como "elétrico".
    shape.moveTo(0.06, 0.6);
    shape.lineTo(-0.34, 0.02);
    shape.lineTo(-0.04, 0.02);
    shape.lineTo(-0.14, -0.6);
    shape.lineTo(0.32, 0.06);
    shape.lineTo(0.02, 0.06);
    shape.closePath();
    return shape;
  }

  if (kind === 'bell') {
    // Sino: a cúpula alargando até a boca, com o badalo pendurado embaixo.
    shape.moveTo(-0.52, -0.32);
    shape.bezierCurveTo(-0.38, -0.28, -0.34, 0.0, -0.3, 0.2);
    shape.bezierCurveTo(-0.28, 0.46, 0.28, 0.46, 0.3, 0.2);
    shape.bezierCurveTo(0.34, 0.0, 0.38, -0.28, 0.52, -0.32);
    shape.lineTo(0.52, -0.4);
    shape.lineTo(0.17, -0.4);
    shape.absarc(0, -0.4, 0.17, 0, Math.PI, true);   // o badalo, para baixo
    shape.lineTo(-0.52, -0.4);
    shape.closePath();
    return shape;
  }

  if (kind === 'diamond') {
    // Brilhante lapidado: a mesa em cima e o pavilhão em ponta.
    shape.moveTo(0, 0.52);
    shape.lineTo(0.46, 0.2);
    shape.lineTo(0, -0.58);
    shape.lineTo(-0.46, 0.2);
    shape.closePath();
    return shape;
  }

  if (kind === 'bubble') {
    // Bolha de chiclete: a bolha grande com um brilho na quina.
    shape.absarc(-0.06, -0.04, 0.5, 0, Math.PI * 2, false);
    const brilho = new THREE.Path();
    brilho.absarc(0.18, 0.24, 0.13, 0, Math.PI * 2, true);
    shape.holes.push(brilho);
    return shape;
  }

  // 'sun' e 'star' são estrelas com número de pontas diferente.
  const points = kind === 'sun' ? 8 : 5;
  const outer = 0.55;
  const inner = kind === 'sun' ? 0.33 : 0.24;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function makeMark(mark) {
  const geo = new THREE.ExtrudeGeometry(markShape(mark.shape), {
    depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat(mark.color));
  mesh.scale.setScalar(0.42);
  return mesh;
}

// ---------------------------------------------------------------------------

// A cor do olho.
//
// O escuro de sempre some em quem tem o corpo escuro — no Sombra, que é
// preto de verdade, o olho simplesmente não existia. Quem não declara `eye`
// e é escuro ganha um olho claro automaticamente, para nenhum personagem
// novo nascer sem cara; os que declaram mandam, e é por ali que cada um
// ganha o seu (o azul da Uni, o âmbar do Brasa, o amarelo do Relâmpago).
const ESCURO = 0x30203a;
const CLARO = 0xf2f0ff;

function luminancia(hex) {
  return 0.2126 * ((hex >> 16) & 255) / 255
    + 0.7152 * ((hex >> 8) & 255) / 255
    + 0.0722 * (hex & 255) / 255;
}

function corDoOlho(character) {
  if (character.eye !== undefined) return character.eye;
  return luminancia(character.body) < 0.34 ? CLARO : ESCURO;
}

export function createUnicorn(character = CHARACTERS.uni) {
  const unicorn = new THREE.Group();

  // Proporções: 1 é o unicórnio adulto. Um bebê tem cabeça e olhos maiores e
  // perninhas curtas — e o corpo desce junto, para os cascos ficarem no chão.
  const shape = { head: 1, legs: 1, eye: 1, ...(character.proportions || {}) };
  const legDrop = 0.95 * (1 - shape.legs);

  // Tudo que galopa junto fica no torso; as pernas ficam na raiz.
  const torso = new THREE.Group();
  torso.position.y = -legDrop;
  torso.userData.baseY = -legDrop;
  unicorn.add(torso);

  const bodyMat = mat(character.body);
  const hoofMat = mat(character.hoof);

  // Tronco
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 3, 8), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.0;
  body.castShadow = true;
  torso.add(body);

  // Peito um pouco mais largo
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), bodyMat);
  chest.position.set(0, 1.02, -0.35);
  chest.castShadow = true;
  torso.add(chest);

  // Garupa mais larguinha (ajuda a reconhecer o bichinho de costas)
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), bodyMat);
  rump.position.set(0, 1.0, 0.38);
  rump.scale.set(1.08, 1, 0.85);
  rump.castShadow = true;
  torso.add(rump);

  // Pescoço
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.75, 8), bodyMat);
  neck.position.set(0, 1.46, -0.58);
  neck.rotation.x = -0.5;
  neck.castShadow = true;
  torso.add(neck);

  // Cabeça (com focinho e orelhas)
  const head = new THREE.Group();
  head.position.set(0, 1.82, -0.85);
  head.scale.setScalar(shape.head);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), bodyMat);
  skull.castShadow = true;
  head.add(skull);

  // Focinho em cunha: afina para a frente, como na escultura. Era uma caixa
  // de lados paralelos, que dava cara de vagão. Um cilindro de quatro lados
  // é uma caixa que afina — e a geometria já nasce virada, para o eixo
  // apontar para a frente sem depender da ordem das rotações.
  const geoFocinho = new THREE.CylinderGeometry(0.115, 0.16, 0.36, 4);
  geoFocinho.rotateY(Math.PI / 4);      // quinas alinhadas com o corpo
  geoFocinho.rotateX(-Math.PI / 2);     // o topo (mais fino) vira a ponta
  const muzzle = new THREE.Mesh(geoFocinho, bodyMat);
  muzzle.position.set(0, -0.09, -0.31);
  muzzle.castShadow = true;
  head.add(muzzle);

  // Só as narinas na ponta. A bolinha que havia aqui lia como nariz de
  // palhaço, e a mancha que tentei no lugar dela deixava o focinho de
  // porquinho — duas marquinhas bastam.
  //
  // A cor sai da do personagem, escurecida: no tom original ela sumiria em
  // quem é claro, e um preto fixo destoaria de quem é escuro.
  const corNarina = new THREE.Color(character.muzzle).multiplyScalar(0.62);
  for (const side of [-1, 1]) {
    const narina = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 5), mat(corNarina));
    narina.scale.set(1, 1.5, 0.7);
    narina.position.set(side * 0.04, -0.1, -0.482);
    head.add(narina);
  }

  // Barbicha (`beard: { color }`), a do Vovô: um tufo que pende do queixo,
  // embaixo do focinho. Três cones de ponta para baixo — o do meio mais
  // comprido — com a base chata encostada na face de baixo do focinho e
  // mais estreita que ela. Enterrada dentro do focinho, a base era mais
  // larga que ele e vazava pelos lados, como bigode. É o traço que diz
  // "avô" de longe, e as páginas de pintar dele já o têm.
  if (character.beard) {
    const corBarba = mat(character.beard.color);
    const barba = new THREE.Group();
    // O focinho (ver geoFocinho) tem a face de baixo em y ≈ -0,18 e meia
    // largura ≈ 0,095 nesta altura de z.
    barba.position.set(0, -0.175, -0.34);
    barba.rotation.x = -0.25;               // a ponta vai um tico para a frente
    for (const [x, comp, raio, giro] of [[0, 0.44, 0.07, 0], [-0.035, 0.32, 0.05, -0.12], [0.035, 0.32, 0.05, 0.12]]) {
      const tufo = new THREE.Mesh(new THREE.ConeGeometry(raio, comp, 7), corBarba);
      tufo.rotation.x = Math.PI;             // ponta para baixo
      tufo.rotation.z = giro;
      tufo.position.set(x, -comp / 2, 0);
      tufo.castShadow = true;
      barba.add(tufo);
    }
    head.add(barba);
  }

  const ears = [];
  for (const side of [-1, 1]) {
    const raioOlho = 0.07 * shape.eye;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(raioOlho, 8, 8), mat(corDoOlho(character)));
    eye.position.set(side * 0.22, 0.06, -0.2);
    head.add(eye);

    // O brilho: uma bolinha branca em cima do olho, do lado de fora, que é
    // onde a luz bateria. É o que separa "olho" de "botão de casaco" — e
    // custa uma peça, não as três de um olho montado em camadas.
    const fora = new THREE.Vector3(side * 0.22, 0.06, -0.2).normalize();
    // Cílios, nas meninas: três espetinhos na borda de cima do olho,
    // abrindo para fora. É o traço que as ilustrações do livro usam para
    // diferenciar, e num modelo de poucas faces ele cabe em três peças.
    //
    // Ficam num grupo virado para fora do crânio (o mesmo `fora` do brilho),
    // e não presos ao eixo Z: assim eles acompanham a curva da cabeça e não
    // saem tortos quando o bicho é visto de perfil.
    if (character.menina) {
      const cilios = new THREE.Group();
      cilios.position.copy(eye.position);
      cilios.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fora);
      // Escuros em quem é claro; da cor do olho em quem é escuro, senão
      // sumiriam no corpo (o Sombra é preto de verdade).
      const corCilio = luminancia(character.body) < 0.34 ? corDoOlho(character) : 0x2a1f33;
      for (let k = 0; k < 3; k++) {
        // Compridos: com o tamanho do raio do olho eles liam como dois
        // pontinhos em cima da pálpebra. Cílio precisa passar da borda para
        // aparecer na silhueta.
        const ang = Math.PI / 2 + (k - 1) * side * 0.58;
        const cilio = new THREE.Mesh(
          new THREE.ConeGeometry(raioOlho * 0.13, raioOlho * (1.9 - Math.abs(k - 1) * 0.35), 4),
          mat(corCilio)
        );
        cilio.position.set(
          Math.cos(ang) * raioOlho * 1.15,
          Math.sin(ang) * raioOlho * 1.15,
          raioOlho * 0.32
        );
        cilio.rotation.z = ang - Math.PI / 2;   // aponta para fora do olho
        cilio.rotation.x = -0.3;                // e um tico para a frente
        cilios.add(cilio);
      }
      head.add(cilios);
    }

    // Pequeno e bem em cima do olho. Maior, e afastado para a borda, ele
    // parava de ler como luz e virava uma bolinha grudada — o que só ficou
    // evidente quando o olho ganhou cor.
    const brilho = new THREE.Mesh(new THREE.SphereGeometry(raioOlho * 0.24, 6, 5), mat(0xffffff));
    brilho.position.copy(eye.position).addScaledVector(fora, raioOlho * 0.82);
    brilho.position.x += side * raioOlho * 0.18;
    brilho.position.y += raioOlho * 0.24;
    head.add(brilho);

    // Orelha baixinha e larga, com o rosa por dentro. Era um cone alto e
    // fino que, ao lado do chifre, virava um segundo chifre — três pontas
    // saindo da mesma cabeça. Na ilustração do livro são duas folhinhas
    // arredondadas, e é isso que faz a cabeça ler como bichinho.
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.21, 9), bodyMat);
    ear.position.set(side * 0.185, 0.3, 0.03);
    ear.rotation.z = side * 0.3;
    ear.rotation.x = -0.12;
    ear.userData.side = side;
    ear.castShadow = true;
    head.add(ear);
    ears.push(ear);

    const dentro = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.15, 8), mat(character.muzzle));
    dentro.position.set(0, -0.018, -0.045);
    ear.add(dentro);
  }

  // Chifre (cada personagem tem o seu: mais curto e grosso, mais fino e longo…)
  // `glow` é para quem o chifre é a própria luz do personagem — o Sol e a
  // Lua —, e usa o mesmo truque do rabo de fogo: emissivo na cor do chifre,
  // sem luz de verdade (custaria caro repetir por bicho).
  const horn = new THREE.Mesh(
    new THREE.ConeGeometry(character.horn.radius, character.horn.length, 7),
    character.horn.glow
      ? mat(character.horn.color, { emissive: character.horn.color, emissiveIntensity: 0.8 })
      : mat(character.horn.color)
  );
  horn.position.set(0, 0.52, -0.16);
  horn.rotation.x = -0.35;
  horn.castShadow = true;
  // Marca para Game.applyTrackGlow deixar este emissivo em paz: o chifre
  // brilha sozinho, com a própria cor — não é o brilho-no-escuro da pista
  // (Noite, Espaço…), que reaproveita o mesmo `material.emissive` para
  // acender o bicho inteiro.
  if (character.horn.glow) horn.userData.ownGlow = true;
  head.add(horn);

  // Franja caindo na testa
  const forelock = new THREE.Group();
  forelock.position.set(0, 0.3, -0.14);
  forelock.rotation.x = 0.55;
  const forelockLocks = [];
  for (let i = 0; i < 3; i++) {
    const lock = makeLock(character.hair[i % character.hair.length], {
      // A franja é curta de propósito: comprida, ela desce pela bochecha e
      // tapa o olho — que é justamente o que faz a cara.
      length: 0.3, width: 0.16, segments: 3, flatten: 0.3,
      curva: character.fiery ? 0 : 0.14, fiery: character.fiery,
    });
    lock.position.set((i - 1) * 0.12, 0, 0);
    lock.rotation.z = (i - 1) * 0.2;
    lock.userData.phase = i * 0.7;
    forelock.add(lock);
    forelockLocks.push(lock);
  }
  forelock.userData.locks = forelockLocks;
  head.add(forelock);

  // Crina e rabo
  const mane = makeMane(character.hair, character.fiery);
  torso.add(mane);

  const tail = makeTail(character.hair, character.fiery);
  tail.position.set(0, 1.52, 0.66);
  torso.add(tail);

  // Asinhas
  const wings = parDeAsas(character.wing);
  wings.position.set(0, 1.5, 0.12);
  torso.add(wings);

  // Marca da anca, dos dois lados
  if (character.mark) {
    for (const side of [-1, 1]) {
      const mark = makeMark(character.mark);
      mark.position.set(side * 0.46, 1.03, 0.34);
      mark.rotation.y = side * Math.PI / 2;
      torso.add(mark);
    }
  }

  // Pernas: cada uma num pivô no ombro/quadril para girar bonitinho
  const legs = [];
  const legPositions = [
    [0.26, -0.5], [-0.26, -0.5],   // dianteiras
    [0.26, 0.45], [-0.26, 0.45],   // traseiras
  ];
  // Cada perna tem um joelho: a canela fica num pivô próprio e dobra
  // enquanto a perna volta para a frente, senão o galope parece de pau.
  // O tamanho da perna (`shape.legs`) vai nas peças, não no pivô: escala
  // desigual num pai deixa a canela torta quando ela gira.
  const L = shape.legs;
  for (const [x, z] of legPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.95 - legDrop, z);
    pivot.userData.baseY = 0.95 - legDrop;
    pivot.userData.dianteira = z < 0;

    const coxa = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.44, 7), bodyMat);
    coxa.scale.y = L;
    coxa.position.y = -0.22 * L;
    coxa.castShadow = true;
    pivot.add(coxa);

    const joelho = new THREE.Group();
    joelho.position.y = -0.42 * L;
    pivot.add(joelho);
    pivot.userData.joelho = joelho;
    // O tamanho da perna fica no joelho: os enfeites das patas
    // (accessories.js) se medem por ele para cair em cima do casco.
    joelho.userData.L = L;

    const junta = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), bodyMat);
    junta.scale.y = L;
    joelho.add(junta);

    const canela = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.38, 7), bodyMat);
    canela.scale.y = L;
    canela.position.y = -0.19 * L;
    canela.castShadow = true;
    joelho.add(canela);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 6), hoofMat);
    hoof.scale.y = L;
    hoof.position.y = -0.44 * L;
    hoof.castShadow = true;
    joelho.add(hoof);

    unicorn.add(pivot);
    legs.push(pivot);
  }

  unicorn.userData = { character, torso, head, ears, mane, forelock, tail, wings, legs, horn };
  unicorn.scale.setScalar(character.scale || 1);

  // Corpo de vidro (a Cristal). Só o corpo: crina, rabo, asas e marca ficam
  // opacos, senão o unicórnio inteiro sumia. O `depthWrite` continua ligado
  // de propósito — sem ele daria para ver o avesso das peças por dentro.
  if (character.translucent) {
    const asas = new Set();
    wings.traverse((obj) => asas.add(obj));
    for (const raiz of [torso, head, ears, legs].flat()) {
      raiz.traverse((obj) => {
        if (!obj.isMesh || asas.has(obj)) return;
        obj.material.transparent = true;
        obj.material.opacity = character.translucent;
      });
    }
  }

  return unicorn;
}

// Faz uma mecha ondular. `sweep` é o quanto ela é jogada para trás
// (negativo joga para trás, positivo para a frente).
function animateLock(lock, time, { sweep, wave, sway, speed }) {
  const { joints, phase, fiery, curva = 0 } = lock.userData;
  joints.forEach((joint, i) => {
    const t = (i + 1) / joints.length;
    // A curva é somada, não atribuída: este laço roda a cada quadro e
    // apagaria qualquer dobra deixada na montagem.
    joint.rotation.x = curva + sweep + Math.sin(time * speed - i * 0.8 + phase) * wave * (0.35 + t);
    joint.rotation.z = Math.sin(time * speed * 0.6 + i * 0.5 + phase) * sway * (0.3 + t);

    // Labareda: além de ondular, a chama treme e estica.
    if (fiery) {
      const tremor = 1 + Math.sin(time * 16 + i * 1.7 + phase) * 0.12 * t;
      joint.scale.set(tremor, 1 + Math.sin(time * 11 + i + phase) * 0.14 * t, tremor);
      joint.rotation.x += Math.sin(time * 13 + i * 2.1) * 0.06;
    }
  });
}

// Animação de galope: pernas em diagonal, torso subindo e descendo,
// cabeça balançando, crina e rabo esvoaçando, asas batendo.
// `asasAbertas` deixa as asas sempre abertas, com no ar — é para as
// vitrines (lobby, retratos, /modelos), onde a asa é parte de quem o
// personagem é. Na corrida elas fecham no chão (ver abaixo).
export function animateUnicorn(unicorn, time, speed, grounded, flapBoost = false, { asasAbertas = false } = {}) {
  const { torso, head, ears, mane, forelock, tail, wings, legs } = unicorn.userData;
  const t = time * speed;
  const gallop = Math.sin(t);

  // Diagonais opostas, como num galope de verdade.
  const phases = [0, Math.PI, Math.PI, 0];
  legs.forEach((leg, i) => {
    const { joelho, dianteira } = leg.userData;
    if (grounded) {
      const swing = Math.sin(t + phases[i]);
      // Voltando para a frente (o seno subindo) a perna está no ar: o
      // joelho dobra e o casco sobe. Apoiada no chão, ela fica esticada.
      const volta = Math.max(0, Math.cos(t + phases[i]));
      leg.rotation.x = swing * 0.75;
      joelho.rotation.x = -volta * (dianteira ? 1.25 : 0.85);
      leg.position.y = leg.userData.baseY + Math.max(0, swing) * 0.05;
    } else {
      // No ar: as da frente encolhem como num salto, as de trás esticam.
      const balanco = Math.sin(time * 6 + phases[i]);
      if (dianteira) {
        leg.rotation.x = 0.35 + balanco * 0.12;
        joelho.rotation.x = -1.35 + balanco * 0.15;
      } else {
        leg.rotation.x = -0.6 + balanco * 0.15;
        joelho.rotation.x = -0.25 + balanco * 0.1;
      }
      leg.position.y = leg.userData.baseY;
    }
  });

  // Torso: sobe, desce, inclina e balança de leve.
  const bounce = grounded ? Math.abs(gallop) * 0.16 : 0.12 + Math.sin(time * 4) * 0.05;
  torso.position.y = torso.userData.baseY + bounce;
  torso.rotation.x = grounded ? Math.sin(t * 2 + 0.7) * 0.07 : -0.12;
  torso.rotation.z = Math.sin(t * 0.5) * 0.05;

  // Cabeça: acompanha o galope e olha um pouquinho para os lados.
  head.rotation.x = 0.1 - bounce * 0.9 + Math.sin(t + 0.5) * 0.12;
  head.rotation.y = Math.sin(time * 1.3) * 0.13;
  head.rotation.z = Math.sin(time * 0.9) * 0.05;

  ears.forEach((ear) => {
    ear.rotation.z = ear.userData.side * (0.25 + Math.sin(time * 7 + ear.userData.side) * 0.12);
    // A orelha de enfeite (a de gatinho) no lugar dela mexe junto.
    if (ear.userData.troca) ear.userData.troca.rotation.z = ear.rotation.z;
  });

  // Vento: quanto mais rápido, mais a crina e o rabo voam para trás.
  const wind = THREE.MathUtils.clamp((speed - 1.4) / 2.2, 0, 1);

  for (const lock of mane.userData.locks) {
    animateLock(lock, time, {
      sweep: -0.12 - wind * 0.3,
      wave: 0.09, sway: 0.07, speed: 6,
    });
  }
  for (const lock of tail.userData.locks) {
    animateLock(lock, time, {
      sweep: -0.06 - wind * 0.09,
      wave: 0.05, sway: 0.03, speed: 5,
    });
  }
  for (const lock of forelock.userData.locks) {
    animateLock(lock, time, {
      sweep: 0.1 - wind * 0.35,
      wave: 0.12, sway: 0.1, speed: 7,
    });
  }
  // O rabo sai da garupa **para trás**, e a curva das mechas o traz de volta
  // para baixo: é a vírgula da escultura. Quase na vertical (-0,18, como
  // era) ele lia como uma vareta pendurada.
  tail.rotation.x = -0.72 - wind * 0.3 + Math.sin(t + 1) * 0.1;
  // Cauda de enfeite (fogo, leão, trança…): ela se anima sozinha, por cima
  // do balanço do grupo do rabo (ver vestirEnfeites, em accessories.js).
  tail.userData.animarRabo?.(time, wind);
  head.userData.animarChifre?.(time);
  forelock.rotation.x = 0.55 - wind * 0.45;

  // `flapBoost` é a Pena Mágica: enquanto dura, a asa bate quase o dobro
  // rápido — é o aviso visual de que o próximo pulo vai bem mais alto.
  const flap = (grounded ? 0.22 : 0.6) * (flapBoost ? 1.3 : 1);
  const beat = Math.sin(time * (grounded ? 7 : 11) * (flapBoost ? 1.9 : 1)) * flap;

  // Correndo, a asa fica fechada, deitada ao longo do corpo; ao pular ela
  // abre, e ao pousar fecha de novo. A troca não é de uma vez: `abertura`
  // vai de 0 (fechada) a 1 (aberta) em uns décimos de segundo, contados
  // pelo tempo entre um quadro e outro. Numa chamada avulsa (o retrato)
  // não há quadro anterior, e a asa fica como nasceu: aberta.
  const ud = unicorn.userData;
  const alvo = asasAbertas || !grounded ? 1 : 0;
  const dt = ud.tempoAnterior === undefined ? 0 : THREE.MathUtils.clamp(time - ud.tempoAnterior, 0, 0.1);
  ud.tempoAnterior = time;
  ud.abertura = ud.abertura ?? 1;
  ud.abertura += (alvo - ud.abertura) * Math.min(1, dt * (alvo ? 12 : 6));
  const aberta = ud.abertura;
  // Fechada, ela quase não bate: só um tremidinho, de quem está pronta
  // para abrir.
  const batida = beat * (0.15 + aberta * 0.85);

  wings.children.forEach((wing, i) => {
    const side = i === 0 ? 1 : -1;
    // Aberta: erguida em V e inclinada. Fechada: dobrada **no flanco**,
    // como asa de cavalo alado em pé — o leque fica em pé ao lado do corpo,
    // a borda do ombro em cima, a ponta para trás e as penas caindo para
    // baixo. Antes ela fechava deitada em cima das costas, e de trás (a
    // câmera da corrida) parecia uma capa em cima da garupa.
    //
    // Os ângulos fechados levam o eixo do leque (x da asa) para trás, e o
    // lado de dentro dele (z da asa, de onde as penas saem) para baixo.
    wing.position.x = side * THREE.MathUtils.lerp(ASA_FECHADA.x, 0.28, aberta);
    wing.position.y = THREE.MathUtils.lerp(ASA_FECHADA.y, 0, aberta);
    // Fechada ela nasce no ombro, em cima das patas da frente, e não no
    // meio do corpo (onde fica a raiz da asa aberta).
    wing.position.z = THREE.MathUtils.lerp(ASA_FECHADA.z, 0, aberta);
    wing.rotation.z = side * THREE.MathUtils.lerp(ASA_FECHADA.rz, WING_LIFT, aberta) + batida * side;
    wing.rotation.y = -side * THREE.MathUtils.lerp(ASA_FECHADA.ry, 0.12, aberta);
    // Dobrada ela encolhe um pouco: aberta inteira, passava da garupa.
    wing.scale.setScalar(wing.userData.escala * THREE.MathUtils.lerp(ASA_FECHADA.tamanho, 1, aberta));
    wing.rotation.x = THREE.MathUtils.lerp(ASA_FECHADA.rx, WING_PITCH, aberta) + batida * 0.25;
    // As penas abrem e fecham um pouquinho junto com a batida.
    for (const feather of wing.userData.feathers) {
      // Fechada, o leque recolhe: as penas se juntam numa só direção.
      feather.rotation.z = feather.userData.baseRotation * (0.45 + aberta * 0.55)
        - batida * 0.18 * feather.userData.t
        + Math.sin(time * 6 - feather.userData.t * 2) * 0.04;
    }
    wing.userData.animar?.(time);
  });
}
