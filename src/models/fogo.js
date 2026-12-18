// Fogo de verdade, para o conjunto de fogo: asas, cauda e chifre.
//
// A peça é a **língua de fogo**: uma tira chata que nasce redonda na raiz,
// engorda, e afina até uma ponta fina — com a cor clara no meio (quase
// branca, amarela) e quente na borda (laranja, vermelho), e o meio também
// esquentando da raiz para a ponta. É isso que faz ler como chama: a borda
// vermelha e o miolo claro, e não uma pena de uma cor só.
//
// E ela **mexe**, mas sem refazer a geometria: a forma (já entortada e com
// a onda congelada num instante) é desenhada uma vez, e o tremular vem do
// giro e da escala da própria peça em volta da raiz — estica, encolhe,
// lambe para um lado e para o outro, cada língua no seu compasso. Antes ela
// redesenhava os vértices a cada quadro e mandava tudo de novo para a placa
// de vídeo: com as ~50 línguas do conjunto, era o que pesava no celular.
//
// Material sem luz (`MeshBasic`): fogo não tem lado escuro, ele brilha.

import * as THREE from 'three';

export const CORES_DO_FOGO = {
  // Da raiz à ponta.
  borda: [0xff8a14, 0xf5501a, 0xe0301a, 0xb3101e],
  centro: [0xfffef5, 0xffe66b, 0xffa21f, 0xff5a14],
};

const _a = new THREE.Color();
const _b = new THREE.Color();
function amostrar(paleta, h, alvo) {
  const x = h * (paleta.length - 1);
  const k = Math.min(paleta.length - 2, Math.floor(x));
  return alvo.copy(paleta[k]).lerp(paleta[k + 1], x - k);
}

// Uma língua de fogo no plano XY, da raiz (0, 0) até a ponta em +x.
//   comprimento, largura — largura é a meia-largura no ponto mais gordo;
//   curva — quanto a linha do meio entorta para +y (negativo: para -y);
//   onda  — o tamanho da ondulação congelada nela (e de quanto ela lambe);
//   fase  — o compasso dela, para línguas vizinhas não mexerem juntas.
export function linguaDeFogo(comprimento, largura, {
  curva = 0, onda = 0.1, fase = 0, ritmo = 1,
  borda = CORES_DO_FOGO.borda, centro = CORES_DO_FOGO.centro,
} = {}) {
  const N = 9;
  const colunas = N + 1;
  // Três vértices por coluna: borda de cima, meio, borda de baixo.
  const pos = new Float32Array(colunas * 9);
  const cor = new Float32Array(colunas * 9);
  const pb = borda.map((c) => new THREE.Color(c));
  const pc = centro.map((c) => new THREE.Color(c));
  for (let i = 0; i < colunas; i++) {
    const h = i / N;
    amostrar(pb, h, _a);
    amostrar(pc, h, _b);
    cor.set([_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _a.r, _a.g, _a.b], i * 9);
    const x = h * comprimento;
    // Engorda rápido logo depois da raiz e afina devagar até a ponta.
    const meia = largura * Math.sin(Math.min(Math.PI / 2, h * 5 + 0.2)) * (1 - h) ** 1.2;
    // A onda cresce para a ponta: a raiz fica quieta, a ponta entorta.
    const y = comprimento * (curva * h * h + onda * h ** 1.5 * Math.sin(fase - h * 5));
    pos.set([x, y + meia, 0, x, y, 0, x, y - meia, 0], i * 9);
  }
  const indices = [];
  for (let i = 0; i < N; i++) {
    const a = i * 3;
    const b = a + 3;
    indices.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();

  const lingua = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  lingua.userData.ownGlow = true;
  // Quem a pôs no lugar já girou a peça: o tremular soma por cima disso.
  let base = null;
  lingua.userData.animar = (tempo, vento = 0) => {
    if (!base) base = lingua.rotation.z;
    const t = tempo * ritmo;
    lingua.scale.x = 1 + Math.sin(t * 11 + fase) * 0.08 + Math.sin(t * 19 + fase * 1.7) * 0.04 + vento * 0.12;
    lingua.scale.y = 1 + Math.sin(t * 15 + fase) * 0.1;
    lingua.rotation.z = base + Math.sin(t * 9 + fase) * onda * 0.9;
  };
  return lingua;
}

// Faíscas: losanguinhos que saem do fogo, sobem e somem, em ciclo.
// `caminho(u, f)` diz onde a faísca `f` está na fração `u` da vida dela.
export function faiscas(quantas, tamanho, caminho) {
  const g = new THREE.Group();
  const geo = new THREE.OctahedronGeometry(tamanho, 0);
  // Dois materiais para todas (MeshBasic não tem `emissive`, então o brilho
  // das pistas escuras não mexe neles e dividir não acende nada a mais).
  const cores = [new THREE.MeshBasicMaterial({ color: 0xffa23a }), new THREE.MeshBasicMaterial({ color: 0xffe58a })];
  const lista = [];
  for (let i = 0; i < quantas; i++) {
    const f = new THREE.Mesh(geo, cores[i % 2]);
    f.userData = { ownGlow: true, ciclo: i / quantas, lado: ((i * 37) % quantas) / quantas - 0.5 };
    f.frustumCulled = false;
    g.add(f);
    lista.push(f);
  }
  g.userData.animar = (tempo) => {
    for (const f of lista) {
      const u = (tempo * 0.9 + f.userData.ciclo) % 1;
      caminho(u, f);
      f.scale.setScalar(Math.max(0.001, (1 - u) * 1.3));
      f.rotation.set(tempo * 5, tempo * 4, 0);
    }
  };
  g.userData.animar(0);
  return g;
}

// A asa de fogo: um leque de labaredas no lugar das penas, cada uma com uma
// lambida menor escapando pela borda, e faíscas soltando das pontas.
// Monta no `fan` da asa (ver makeWing), no mesmo arranjo do leque de penas —
// as curtas junto ao corpo, as compridas na ponta, varrendo para trás —, e
// devolve as labaredas como "penas", para a asa abrir, fechar e bater igual
// às outras. As pontas entortam para trás, como fogo puxado pelo vento da
// corrida.
export function asaDeFogo(fan) {
  const penas = [];
  const linguas = [];
  const QUANTAS = 5;
  for (let i = 0; i < QUANTAS; i++) {
    const t = i / (QUANTAS - 1);
    const comprimento = 0.66 + t * 0.52;
    const pena = new THREE.Group();
    // A onda congelada recorta a borda em labareda: era o papel da
    // "lambida" que saía de cada pena (e dobrava a conta de línguas).
    const principal = linguaDeFogo(comprimento, 0.25 - t * 0.04, { curva: -0.14, onda: 0.11, fase: i * 1.9 });
    pena.add(principal);
    linguas.push(principal);
    pena.position.set(0.12 + t * 0.44, 0, t * 0.05 + i * 0.012);
    pena.rotation.y = -t * 0.32;
    pena.rotation.z = -(0.15 + t * 0.95);
    pena.userData.t = t;
    pena.userData.baseRotation = pena.rotation.z;
    fan.add(pena);
    penas.push(pena);
  }
  // Labaredas curtas e claras por cima da raiz: o miolo quente da asa.
  for (let i = 0; i < 2; i++) {
    const t = i;
    const curta = linguaDeFogo(0.36 + t * 0.16, 0.11, {
      curva: -0.1, onda: 0.1, fase: i * 3.1 + 0.5, ritmo: 1.2,
      borda: [0xffc23a, 0xff8a1f, 0xff5a14], centro: [0xffffff, 0xfff6c0, 0xffd84a],
    });
    curta.position.set(0.1 + t * 0.22, 0, 0.1);
    curta.rotation.z = -(0.1 + t * 0.35);
    // A curta é a própria "pena": quem a gira é a asa. O tremular dela
    // fica num filho, para não brigar com esse giro.
    const pena = new THREE.Group();
    pena.position.copy(curta.position);
    pena.rotation.z = curta.rotation.z;
    curta.position.set(0, 0, 0);
    curta.rotation.z = 0;
    pena.add(curta);
    pena.userData.t = t * 0.4;
    pena.userData.baseRotation = pena.rotation.z;
    fan.add(pena);
    penas.push(pena);
    linguas.push(curta);
  }
  // As faíscas: saem ao longo da asa, sobem (o z do leque é o alto, com a
  // asa aberta) e ficam para trás (-y).
  const brasas = faiscas(3, 0.035, (u, f) => {
    const ao = 0.35 + (f.userData.lado + 0.5) * 1.0;
    f.position.set(ao + Math.sin(u * 9 + ao * 5) * 0.05, -0.25 - u * 0.55, 0.05 + u * 0.45);
  });
  fan.add(brasas);

  fan.userData.animar = (tempo) => {
    for (const l of linguas) l.userData.animar(tempo);
    brasas.userData.animar(tempo);
  };
  return penas;
}

// O chifre de fogo, do mesmo conjunto: um feixe de línguas em pé, em
// planos cruzados em volta do eixo (como a cauda), a maior no meio e as
// menores abrindo em volta, com a brasa clara na base. Mesmo degradê e o
// mesmo tremular das asas e da cauda.
export function chifreDeFogo(length, radius) {
  const g = new THREE.Group();
  const linguas = [];
  const emPe = (angulo, lingua, abre = 0, y = 0) => {
    const eixo = new THREE.Group();
    eixo.rotation.y = angulo;
    eixo.position.y = y;
    // A língua nasce em +x: gira para subir (+y), tombando `abre` para fora.
    lingua.rotation.z = Math.PI / 2 - abre;
    eixo.add(lingua);
    g.add(eixo);
    linguas.push(lingua);
  };
  const base = -length / 2;
  // As duas grandes, em cruz: de qualquer lado se vê uma de frente.
  emPe(0, linguaDeFogo(length * 1.25, radius * 2.1, { curva: 0.08, onda: 0.08, fase: 0 }), 0, base);
  emPe(Math.PI / 2, linguaDeFogo(length * 1.15, radius * 2, { curva: -0.08, onda: 0.08, fase: 2.3 }), 0, base);
  // Três menores em volta, abertas para fora.
  for (let i = 0; i < 3; i++) {
    emPe((i / 3) * Math.PI * 2 + 0.5, linguaDeFogo(length * 0.62, radius * 1.4, {
      curva: 0.1, onda: 0.12, fase: i * 1.7 + 4, ritmo: 1.2,
      borda: [0xffc23a, 0xff8a1f, 0xff5a14], centro: [0xffffff, 0xfff6c0, 0xffd84a],
    }), 0.35, base);
  }
  const brasa = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd25a }));
  brasa.scale.y = 0.6;
  brasa.position.y = base + radius * 0.3;
  brasa.userData.ownGlow = true;
  g.add(brasa);
  g.userData.animar = (tempo) => {
    for (const l of linguas) l.userData.animar(tempo);
  };
  return g;
}
