// Enfeites: o que a criança põe no unicórnio — laço, coroa, óculos, colar.
//
// Comprados com **corações** (a carteira `save.enfeites.coracoes`), uma vez
// só: o enfeite comprado serve em todos os unicórnios, e cada um lembra o
// que está vestindo (`save.enfeites.vestindo[id]`).
//
// Cada enfeite mora numa **vaga** — cabeça, rosto ou pescoço — e um
// unicórnio usa no máximo um por vaga: a coroa tira a cartola, mas fica
// junto dos óculos e do colar. É a regra que uma criança já conhece de
// vestir boneca, e ela impede que três chapéus briguem no mesmo lugar.
//
// As medidas são as de `createUnicorn` (unicorn.js): os da cabeça entram no
// grupo `head` (então crescem junto na Lulu, que é cabeçuda), os do pescoço
// entram no torso, os da cauda na raiz do rabo (`tail`, que balança junto) e
// os das patas no joelho de cada uma das quatro pernas, logo acima do casco.
//
// A cauda e as patas são o que a câmera da corrida mais vê — ela fica atrás
// do bicho —, então os enfeites delas olham para trás. O lado dos enfeites de lado (laço, cartola) é o esquerdo
// (x negativo), que é o lado que o retrato de perfil mostra.
//
// Cada peça cria os próprios materiais: o brilho das pistas escuras
// (Game.applyTrackGlow) mexe no `emissive` de cada material do unicórnio, e
// um material dividido entre unicórnios acenderia em todos de uma vez.
import * as THREE from 'three';
import { trocarAsas, parDeAsas } from './unicorn.js';
import { materialCamaleao, animarCamaleao } from './camaleao.js';
import { linguaDeFogo, faiscas, chifreDeFogo } from './fogo.js';

const mat = (color, opts = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts });

export const VAGAS = ['cabeca', 'rosto', 'pescoco', 'asas', 'patas', 'cauda', 'chifre'];

// O pescoço de createUnicorn: centro, inclinação e o raio perto da cabeça.
const PESCOCO = { y: 1.46, z: -0.58, inclina: -0.5 };

// Um grupo alinhado ao pescoço: o eixo y dele corre ao longo do pescoço, e
// um anel deitado no plano xz abraça o pescoço sem ficar torto.
function noPescoco() {
  const g = new THREE.Group();
  g.position.set(0, PESCOCO.y, PESCOCO.z);
  g.rotation.x = PESCOCO.inclina;
  g.userData.pescoco = true;
  return g;
}

// A crina cobre a nuca e a parte de cima do pescoço, e um anel redondo
// passava por **baixo** dela: de trás (a câmera da corrida) o colar sumia.
// Aqui o que está em volta do pescoço vira uma elipse que fica onde estava
// na frente e se abre para os lados e para trás, **por cima** da crina.
//
// No grupo do pescoço, +z aponta para a nuca (onde está a crina). Cada
// peça direta se afasta do centro: os anéis (toro) esticam, o resto (as
// pérolas, as folhinhas, as bolinhas) só muda de lugar, sem deformar.
const SOBRE_A_CRINA = { x: 1.3, z: 1.55 };
function abrirSobreACrina(g) {
  const { x, z } = SOBRE_A_CRINA;
  for (const peca of g.children) {
    if (peca.geometry?.type === 'TorusGeometry') {
      // O toro está deitado (girado em x): o y dele é o z do grupo.
      peca.scale.x *= x;
      peca.scale.y *= z;
      const raio = peca.geometry.parameters.radius;
      peca.position.z += raio * (z - 1);
    } else {
      const raio = Math.hypot(peca.position.x, peca.position.z);
      peca.position.x *= x;
      peca.position.z = peca.position.z * z + raio * (z - 1);
    }
  }
}

// A frente do pescoço (onde caem o laço, a medalha e as pontas do
// cachecol), já nas medidas do torso.
const FRENTE_DO_PESCOCO = new THREE.Vector3(0, 1.31, -0.82);

function anel(raio, grossura, cor, y = 0) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(raio, grossura, 7, 22), mat(cor));
  m.rotation.x = Math.PI / 2;
  m.position.y = y;
  return m;
}

// Um laço de duas abas, com o nó no meio e duas pontinhas caindo. Nasce de
// frente para `+z` (as abas abrem em x); quem põe de lado gira o grupo. As
// abas são esferas achatadas e não cones: cone achatado lia como losango,
// e laço é redondinho nas pontas.
function laco(cor, tamanho = 1, { pontas = true } = {}) {
  const g = new THREE.Group();
  const material = mat(cor);
  const escuro = mat(new THREE.Color(cor).multiplyScalar(0.78));
  for (const lado of [-1, 1]) {
    const aba = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), material);
    aba.scale.set(1.35, 1, 0.5);
    aba.position.x = lado * 0.085;
    aba.rotation.z = lado * 0.3;      // as abas abrem um pouco para cima
    g.add(aba);
    if (pontas) {
      const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 6), escuro);
      ponta.scale.z = 0.5;
      ponta.rotation.z = Math.PI + lado * 0.45;   // de ponta para cima: o fim largo cai
      ponta.position.set(lado * 0.035, -0.07, -0.005);
      g.add(ponta);
    }
  }
  const no = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), escuro);
  no.scale.set(0.9, 1, 0.75);
  no.position.z = 0.012;
  g.add(no);
  g.scale.setScalar(tamanho);
  return g;
}

// Florzinha de cinco pétalas, virada para `+z` (quem chama aponta).
function florzinha(cor, miolo = 0xffd166, tamanho = 1) {
  const g = new THREE.Group();
  const petala = mat(cor);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.03 * tamanho, 6, 5), petala);
    p.scale.set(1, 1, 0.45);
    p.position.set(Math.cos(a) * 0.03 * tamanho, Math.sin(a) * 0.03 * tamanho, 0);
    g.add(p);
  }
  const centro = new THREE.Mesh(new THREE.SphereGeometry(0.02 * tamanho, 6, 5), mat(miolo));
  centro.position.z = 0.01;
  g.add(centro);
  return g;
}

// Os dois olhos (createUnicorn põe cada um em (±0,22, 0,06, -0,2)) e a
// direção para fora de cada um, que é para onde a lente olha.
const OLHO = (lado) => new THREE.Vector3(lado * 0.22, 0.06, -0.2);

// Óculos: uma lente na frente de cada olho (os olhos ficam dos lados da
// cabeça, então cada lente olha para o seu lado), a ponte por cima do
// focinho e as hastes indo para trás até a orelha.
function oculos({ lente, aro, formato = 'redondo', opacidade = 1 }) {
  const g = new THREE.Group();
  const materialAro = mat(aro);
  const pontas = [];
  for (const lado of [-1, 1]) {
    const olho = OLHO(lado);
    // A lente olha meio para o lado, meio para a frente: só para o lado
    // (como o olho) ela virava protetor de orelha visto de frente.
    const fora = olho.clone().normalize().add(new THREE.Vector3(0, 0, -0.9)).normalize();
    const centro = olho.clone().add(new THREE.Vector3(lado * 0.035, 0.005, -0.075));

    let vidro;
    if (formato === 'coracao') {
      const s = new THREE.Shape();
      s.moveTo(0, -0.1);
      s.bezierCurveTo(-0.02, -0.06, -0.12, -0.03, -0.11, 0.04);
      s.bezierCurveTo(-0.1, 0.1, -0.03, 0.11, 0, 0.06);
      s.bezierCurveTo(0.03, 0.11, 0.1, 0.1, 0.11, 0.04);
      s.bezierCurveTo(0.12, -0.03, 0.02, -0.06, 0, -0.1);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6,
      });
      geo.translate(0, 0.005, -0.01);
      vidro = new THREE.Mesh(geo, mat(lente));
    } else if (formato === 'estrela') {
      // Estrela gordinha de pontas redondas (o bevel arredonda), com um
      // brilho próprio: é a lente que se vê de longe.
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 ? 0.058 : 0.125;
        i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.02, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2,
      });
      geo.translate(0, 0, -0.01);
      vidro = new THREE.Mesh(geo, mat(lente, { emissive: new THREE.Color(lente).multiplyScalar(0.3) }));
    } else if (formato === 'leitura') {
      // Meia-lua de vovó: retângulo de cantos redondos, mais largo que
      // alto, aro fino de ouro e o vidro quase sem cor.
      const retangulo = (l, a, r) => {
        const s = new THREE.Shape();
        s.moveTo(-l + r, -a);
        s.lineTo(l - r, -a); s.quadraticCurveTo(l, -a, l, -a + r);
        s.lineTo(l, a - r); s.quadraticCurveTo(l, a, l - r, a);
        s.lineTo(-l + r, a); s.quadraticCurveTo(-l, a, -l, a - r);
        s.lineTo(-l, -a + r); s.quadraticCurveTo(-l, -a, -l + r, -a);
        return s;
      };
      const moldura = retangulo(0.11, 0.072, 0.04);
      moldura.holes.push(retangulo(0.094, 0.056, 0.032));
      const geo = new THREE.ExtrudeGeometry(moldura, {
        depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1,
      });
      geo.translate(0, -0.01, -0.007);
      vidro = new THREE.Mesh(geo, materialAro);
      const vidrinho = new THREE.ShapeGeometry(retangulo(0.09, 0.052, 0.03));
      vidrinho.translate(0, -0.01, 0);
      vidro.add(new THREE.Mesh(vidrinho, mat(lente, { transparent: true, opacity: opacidade, side: THREE.DoubleSide })));
    } else {
      const geo = new THREE.CylinderGeometry(0.095, 0.095, 0.022, 14);
      geo.rotateX(Math.PI / 2);    // o disco fica de frente para +z
      vidro = new THREE.Mesh(geo, mat(lente));
      const borda = new THREE.Mesh(new THREE.TorusGeometry(0.097, 0.017, 6, 18), materialAro);
      vidro.add(borda);
    }
    vidro.position.copy(centro);
    vidro.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fora);
    g.add(vidro);

    // Haste: da borda de fora da lente até atrás da orelha.
    const haste = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(lado * 0.3, 0.08, -0.22),
      new THREE.Vector3(lado * 0.31, 0.11, -0.06),
      new THREE.Vector3(lado * 0.26, 0.13, 0.08),
    ]), 6, 0.013, 5);
    g.add(new THREE.Mesh(haste, materialAro));
    pontas.push(new THREE.Vector3(lado * 0.17, 0.09, -0.33));
  }
  // A ponte arqueia por cima do focinho, de uma lente à outra.
  const ponte = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    pontas[0],
    new THREE.Vector3(0, 0.13, -0.36),
    pontas[1],
  ]), 10, 0.016, 5);
  g.add(new THREE.Mesh(ponte, materialAro));
  return g;
}

// Onde fica a lente de cada olho e para onde ela olha: o mesmo cálculo de
// `oculos`, para as peças de um olho só (monóculo, óculos de natação).
function naFrenteDoOlho(lado) {
  const olho = OLHO(lado);
  return {
    centro: olho.clone().add(new THREE.Vector3(lado * 0.035, 0.005, -0.075)),
    fora: olho.clone().normalize().add(new THREE.Vector3(0, 0, -0.9)).normalize(),
  };
}

// Óculos de natação: duas conchas fundas de vidro azul com borda de
// borracha, uma pontezinha e a tira larga que dá a volta pela nuca (o
// crânio é uma esfera de raio 0,33 — ver createUnicorn).
function oculosDeNatacao(borracha, vidro) {
  const g = new THREE.Group();
  const materialBorracha = mat(borracha);
  const pontas = [];
  for (const lado of [-1, 1]) {
    const { centro, fora } = naFrenteDoOlho(lado);
    const concha = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.075, 0.092, 0.06, 16);
    geo.rotateX(Math.PI / 2);
    const lente = new THREE.Mesh(geo, mat(vidro, { emissive: new THREE.Color(vidro).multiplyScalar(0.25), transparent: true, opacity: 0.85 }));
    lente.position.z = 0.015;
    const borda = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.024, 6, 18), materialBorracha);
    const reflexo = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), mat(0xffffff, { emissive: 0x888888 }));
    reflexo.scale.z = 0.4;
    reflexo.position.set(-0.03, 0.03, 0.048);
    concha.add(lente, borda, reflexo);
    concha.position.copy(centro);
    concha.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fora);
    g.add(concha);
    pontas.push(new THREE.Vector3(lado * 0.17, 0.08, -0.33));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    pontas[0], new THREE.Vector3(0, 0.11, -0.37), pontas[1],
  ]), 10, 0.018, 5), materialBorracha));
  // A tira: um arco deitado que sai de trás de uma concha, passa pela nuca
  // e volta pela outra. Achatada em y, para ler como elástico e não cano.
  const inicio = Math.atan2(-0.17, 0.3);
  const tira = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.024, 5, 30, Math.PI - 2 * inicio), materialBorracha);
  tira.rotation.x = Math.PI / 2;
  tira.rotation.z = inicio;
  tira.scale.z = 1.7;     // depois do giro, o z do toro é a altura da tira
  tira.position.y = 0.08;
  g.add(tira);
  return g;
}

// Visor futurista: uma faixa de vidro curva só, de um olho ao outro, com
// os frisos prateados em cima e embaixo e uma luzinha em cada ponta.
// É um pedaço de cilindro aberto em volta da cabeça, esticado para a
// frente (o focinho é comprido) e erguido para passar por cima dele.
function visor(vidro, friso, luz) {
  const g = new THREE.Group();
  g.position.y = 0.09;
  g.scale.z = 1.25;
  const raio = 0.34, abre = 1.2;
  const arco = (r, altura, material) => new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, altura, 24, 1, true, Math.PI - abre, abre * 2), material);
  g.add(arco(raio, 0.12, mat(vidro, {
    emissive: new THREE.Color(vidro).multiplyScalar(0.45), transparent: true, opacity: 0.82, side: THREE.DoubleSide,
  })));
  const prata = mat(friso, { side: THREE.DoubleSide });
  for (const y of [-0.065, 0.065]) {
    const f = arco(raio + 0.008, 0.018, prata);
    f.position.y = y;
    g.add(f);
  }
  // O brilho que corre pelo vidro: uma listrinha clara inclinada.
  const risco = arco(raio + 0.004, 0.022, mat(0xffffff, { emissive: 0xaaaaaa, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
  risco.geometry = new THREE.CylinderGeometry(raio + 0.004, raio + 0.004, 0.022, 8, 1, true, Math.PI - 0.75, 0.35);
  risco.position.y = 0.03;
  g.add(risco);
  for (const lado of [-1, 1]) {
    const a = Math.PI + lado * abre;
    const ponta = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mat(luz, { emissive: new THREE.Color(luz).multiplyScalar(0.7) }));
    ponta.position.set(Math.sin(a) * (raio + 0.01), 0, Math.cos(a) * (raio + 0.01));
    g.add(ponta);
  }
  return g;
}

// Monóculo: uma lente só, no olho esquerdo (o lado do retrato de perfil),
// com aro de ouro grosso e a correntinha caindo até a bochecha.
function monoculo() {
  const g = new THREE.Group();
  const ouro = mat(0xffc53d, { emissive: 0x3a2500 });
  const { centro, fora } = naFrenteDoOlho(-1);
  const lente = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.1, 0.1, 0.012, 18);
  geo.rotateX(Math.PI / 2);
  lente.add(new THREE.Mesh(geo, mat(0xd8f0ff, { transparent: true, opacity: 0.45 })));
  lente.add(new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.02, 8, 22), ouro));
  const reflexo = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 4, 10, 1.2), mat(0xffffff, { emissive: 0x999999 }));
  reflexo.rotation.z = 1.9;
  reflexo.position.z = 0.01;
  lente.add(reflexo);
  lente.position.copy(centro);
  lente.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fora);
  g.add(lente);
  // A correntinha: de baixo do aro, descendo pela bochecha até o queixo.
  const curva = new THREE.CatmullRomCurve3([
    centro.clone().add(new THREE.Vector3(-0.03, -0.095, 0.01)),
    new THREE.Vector3(-0.33, -0.12, -0.2),
    new THREE.Vector3(-0.32, -0.22, -0.06),
    new THREE.Vector3(-0.26, -0.2, 0.08),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 16, 0.009, 5), ouro));
  for (let i = 1; i < 8; i++) {
    const elo = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), ouro);
    elo.position.copy(curva.getPoint(i / 8));
    g.add(elo);
  }
  return g;
}

// Máscara de fantasia: uma peça em cada olho, como as lentes dos óculos,
// mas com o buraco no meio — o olho aparece por dentro — e a ponta de fora
// puxada para cima, de gatinho. A ponte e a fita fazem o resto.
function mascara(cor, enfeite) {
  const g = new THREE.Group();
  const material = mat(cor, { emissive: new THREE.Color(cor).multiplyScalar(0.25) });
  const pontas = [];
  for (const lado of [-1, 1]) {
    const olho = OLHO(lado);
    const fora = olho.clone().normalize().add(new THREE.Vector3(0, 0, -0.9)).normalize();
    const centro = olho.clone().add(new THREE.Vector3(lado * 0.035, 0.005, -0.075));
    const s = new THREE.Shape();
    s.moveTo(-0.12, -0.02);
    s.bezierCurveTo(-0.12, 0.08, -0.02, 0.1, 0.06, 0.08);
    s.lineTo(0.15, 0.13);                       // a ponta de gatinho
    s.bezierCurveTo(0.13, 0.04, 0.13, -0.06, 0.04, -0.09);
    s.bezierCurveTo(-0.04, -0.11, -0.12, -0.09, -0.12, -0.02);
    const buraco = new THREE.Path();
    buraco.absellipse(0.005, 0, 0.065, 0.05, 0, Math.PI * 2, false, 0);
    s.holes.push(buraco);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 8,
    });
    geo.translate(0, 0, -0.01);
    // A ponta de gatinho vai para fora: no lado esquerdo, espelha. E a
    // máscara inteira um tanto maior que a lente, para não ler como óculos.
    geo.scale(lado * 1.2, 1.2, 1);
    const peca = new THREE.Mesh(geo, material);
    peca.position.copy(centro);
    peca.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fora);
    g.add(peca);
    if (lado > 0 && enfeite) {
      const e = estrelaGorda(0.035, enfeite);
      e.position.set(-0.13, 0.11, 0.025);
      e.rotation.z = 0.3;
      peca.add(e);
    }
    // A fita: da ponta de fora até atrás da orelha.
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(lado * 0.3, 0.09, -0.2),
      new THREE.Vector3(lado * 0.31, 0.12, -0.06),
      new THREE.Vector3(lado * 0.26, 0.14, 0.08),
    ]), 6, 0.012, 5), material));
    pontas.push(new THREE.Vector3(lado * 0.16, 0.09, -0.33));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    pontas[0], new THREE.Vector3(0, 0.12, -0.37), pontas[1],
  ]), 10, 0.03, 6), material));
  return g;
}

// Abóbora de gomos: cinco gomos gordinhos em roda, o cabinho verde em cima
// e, com `rosto`, a cara de abóbora acesa (olhos de triângulo e a boca de
// dentinhos) virada para +z.
function abobora(raio, rosto = false) {
  const g = new THREE.Group();
  const laranja = mat(0xff8a1f, { emissive: 0x3a1200 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const gomo = new THREE.Mesh(new THREE.SphereGeometry(raio * 0.62, 10, 8), laranja);
    gomo.scale.set(0.75, 0.9, 0.75);
    gomo.position.set(Math.cos(a) * raio * 0.4, 0, Math.sin(a) * raio * 0.4);
    g.add(gomo);
  }
  const miolo = new THREE.Mesh(new THREE.SphereGeometry(raio * 0.7, 10, 8), laranja);
  miolo.scale.y = 0.85;
  g.add(miolo);
  const cabo = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.1, raio * 0.15, raio * 0.4, 6), mat(0x3f8f3a));
  cabo.position.y = raio * 0.62;
  cabo.rotation.z = 0.3;
  g.add(cabo);
  if (rosto) {
    const aceso = mat(0xffd84a, { emissive: 0xffb000, emissiveIntensity: 0.9 });
    for (const lado of [-1, 1]) {
      const olho = new THREE.Mesh(new THREE.ConeGeometry(raio * 0.17, raio * 0.26, 3), aceso);
      olho.scale.z = 0.4;
      olho.position.set(lado * raio * 0.3, raio * 0.15, raio * 0.86);
      g.add(olho);
    }
    const boca = new THREE.Mesh(new THREE.SphereGeometry(raio * 0.36, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), aceso);
    boca.scale.set(1.1, 0.55, 0.35);
    boca.position.set(0, -raio * 0.12, raio * 0.86);
    g.add(boca);
  }
  return g;
}

// Aranhinha fofa: corpo redondo escuro, cabeça, olhões brancos e quatro
// perninhas de cada lado. De frente para +z, agarrada no que estiver atrás.
function aranhinha(t = 1) {
  const g = new THREE.Group();
  const preto = mat(0x2a2438);
  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), preto);
  corpo.scale.set(1, 1.1, 0.8);
  corpo.position.y = -0.02;
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), preto);
  cabeca.position.set(0, 0.045, 0.01);
  g.add(corpo, cabeca);
  for (const lado of [-1, 1]) {
    const olho = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), mat(0xffffff));
    olho.position.set(lado * 0.014, 0.052, 0.038);
    const pupila = new THREE.Mesh(new THREE.SphereGeometry(0.007, 5, 4), preto);
    pupila.position.set(lado * 0.014, 0.052, 0.05);
    g.add(olho, pupila);
    for (let i = 0; i < 4; i++) {
      const a = (-0.7 + i * 0.5);
      const perna = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(lado * 0.03, a * 0.04, 0),
        new THREE.Vector3(lado * 0.075, a * 0.06 + 0.025, 0.01),
        new THREE.Vector3(lado * 0.1, a * 0.09 - 0.01, -0.02),
      ]), 5, 0.007, 4);
      g.add(new THREE.Mesh(perna, preto));
    }
  }
  g.scale.setScalar(t);
  return g;
}

// Fantasminha: cabeça redonda, a saia ondulada embaixo, olhos pretos e
// bochechas cor de rosa. De pé em +y, olhando para +z.
function fantasminha() {
  const g = new THREE.Group();
  const branco = mat(0xffffff, { emissive: 0x6a6a8a, emissiveIntensity: 0.35 });
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), branco);
  const saiaGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.18, 16, 2, true);
  const pos = saiaGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < -0.08) pos.setY(i, pos.getY(i) + Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * 6) * 0.03);
  }
  const saia = new THREE.Mesh(saiaGeo, branco);
  saia.material.side = THREE.DoubleSide;
  saia.position.y = -0.09;
  g.add(cabeca, saia);
  for (const lado of [-1, 1]) {
    const olho = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), mat(0x2a2438));
    olho.scale.set(0.8, 1.2, 0.5);
    olho.position.set(lado * 0.05, 0.02, 0.135);
    const bochecha = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), mat(0xff9cc2));
    bochecha.scale.z = 0.4;
    bochecha.position.set(lado * 0.09, -0.03, 0.12);
    const braco = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), branco);
    braco.scale.set(1.3, 0.6, 0.7);
    braco.position.set(lado * 0.17, -0.06, 0);
    braco.rotation.z = lado * 0.5;
    g.add(olho, bochecha, braco);
  }
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.007, 5, 10), mat(0x2a2438));
  boca.position.set(0, -0.04, 0.145);
  g.add(boca);
  return g;
}

// A cauda pende ao longo de -y no grupo `tail`; +z aponta para trás e um
// pouco para cima, que é para onde a câmera da corrida olha.
const RAIZ_DA_CAUDA = -0.1;

// O casco começa em -0,36 × L no joelho (createUnicorn: casco em -0,44 L,
// 0,16 L de altura). `L` é o tamanho da perna de quem veste.
const acimaDoCasco = (L) => -0.33 * L;

// Estrela de cinco pontas extrudada, de frente para +z.
function estrelaGorda(raio, cor, emissivo = 0x5a4a10) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 ? raio * 0.45 : raio;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: raio * 0.3, bevelEnabled: true, bevelThickness: raio * 0.12, bevelSize: raio * 0.1, bevelSegments: 1,
  });
  geo.translate(0, 0, -raio * 0.15);
  return new THREE.Mesh(geo, mat(cor, { emissive: emissivo }));
}

// Sininho dourado: a boca virada para baixo e a bolinha aparecendo.
function sininho(tamanho = 1) {
  const g = new THREE.Group();
  const ouro = mat(0xffc53d, { emissive: 0x4a3000 });
  const corpo = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0.05), new THREE.Vector2(0.025, 0.048), new THREE.Vector2(0.035, 0.02),
    new THREE.Vector2(0.04, -0.01), new THREE.Vector2(0.052, -0.035), new THREE.Vector2(0.05, -0.04),
  ], 10), ouro);
  corpo.material.side = THREE.DoubleSide;
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), mat(0x8a5a00));
  bola.position.y = -0.038;
  g.add(corpo, bola);
  g.scale.setScalar(tamanho);
  return g;
}

// A orelha de gato da tiara: triângulo pontudo laranja, com a ponta mais
// escura, o rosa por dentro e um tufinho branco. Nasce em pé, na origem,
// com a frente para -z, como a orelha do unicórnio (um cone em pé) — quem
// veste põe no lugar dela e copia o giro.
function orelhaDeGatinho(lado) {
  const g = new THREE.Group();
  // Aberta para fora e um pouco mais afastada do meio: a do unicórnio é
  // inclinada para dentro, e ali o topete da crina tapava o rosa da frente.
  const ajuste = new THREE.Group();
  ajuste.rotation.z = -lado * 0.5;
  ajuste.position.set(lado * 0.05, 0.05, 0);
  g.add(ajuste);
  // Pirâmide de quatro lados achatada: a face da frente fica lisa e
  // inclinada para trás, e o rosa vai deitado em cima dela.
  const ALTURA = 0.36, BASE = 0.17, ACHATA = 0.5;
  // O giro vai na geometria: no objeto, a escala viria antes dele e
  // achataria a pirâmide na diagonal, de quina para a frente.
  const piramide = (r, h) => new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4);
  const fora = new THREE.Mesh(piramide(BASE, ALTURA), mat(0xffb35c));
  fora.scale.z = ACHATA;
  const ponta = new THREE.Mesh(piramide(BASE * 0.36, ALTURA * 0.36), mat(0xc8641e));
  ponta.scale.z = ACHATA * 1.08;
  ponta.position.y = ALTURA * 0.33;
  // A face da frente vai de z = -frente (na base) a 0 (na ponta).
  const frente = BASE * Math.SQRT1_2 * ACHATA;
  const tri = new THREE.Shape();
  tri.moveTo(-BASE * 0.48, -ALTURA * 0.36);
  tri.lineTo(BASE * 0.48, -ALTURA * 0.36);
  tri.lineTo(0, ALTURA * 0.22);
  tri.closePath();
  const dentro = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, {
    depth: 0.006, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.012, bevelSegments: 1,
  }), mat(0xff9cc6));
  dentro.rotation.x = Math.PI + Math.atan2(frente, ALTURA);   // virado para a frente, deitado na face
  dentro.rotation.z = Math.PI;
  const yDentro = -ALTURA * 0.05;
  dentro.position.set(0, yDentro, -frente * (ALTURA / 2 - yDentro) / ALTURA - 0.004);
  const tufo = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 4), mat(0xfffaf3));
  tufo.position.set(lado * 0.035, -ALTURA * 0.3, -frente * 0.85);
  tufo.rotation.set(-0.25, 0, lado * 0.45);
  ajuste.add(fora, ponta, dentro, tufo);
  return g;
}

// --- Chifres ----------------------------------------------------------------
// Os chifres novos **trocam** o do unicórnio: `chifre({ length, radius })`
// monta a peça nas medidas do chifre de quem veste (a Lulu tem chifre
// curtinho, o Brasa comprido), no mesmo eixo dele — um cone em pé, centrado
// na origem —, e vestirEnfeites põe no lugar e esconde o original.

// Um cone com listras em espiral, de `cores` em sequência. A cor é por
// triângulo (geometria não indexada), então a listra sai nítida, sem
// degradê entre uma cor e a outra.
// `topo` maior que zero corta a ponta (vira um tronco de cone: a vela).
function coneEspiral(altura, raio, cores, { voltas = 2.5, lados = 16, emissivo = 0, topo = 0 } = {}) {
  const geo = new THREE.CylinderGeometry(topo, raio, altura, lados, 24).toNonIndexed();
  const pos = geo.attributes.position;
  const cor = new Float32Array(pos.count * 3);
  const tons = cores.map((c) => new THREE.Color(c));
  for (let i = 0; i < pos.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { x += pos.getX(i + k); y += pos.getY(i + k); z += pos.getZ(i + k); }
    const h = (y / 3 + altura / 2) / altura;
    const u = Math.atan2(z, x) / (Math.PI * 2) + h * voltas;
    const tom = tons[((Math.floor(u * tons.length) % tons.length) + tons.length) % tons.length];
    for (let k = 0; k < 3; k++) tom.toArray(cor, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  return new THREE.Mesh(geo, mat(0xffffff, { vertexColors: true, emissive: emissivo }));
}

// Um ponto na superfície do cone: `h` de 0 (base) a 1 (ponta), `a` o ângulo.
const naSuperficie = (altura, raio, h, a) => new THREE.Vector3(
  Math.cos(a) * raio * (1 - h), -altura / 2 + h * altura, Math.sin(a) * raio * (1 - h));

// Coração extrudado, de frente para +z, do tamanho `t` (≈ altura).
function coracaoGordo(t, cor, emissivo = 0x5a1030) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.32, -0.55, -0.12, -0.5, 0.18);
  s.bezierCurveTo(-0.46, 0.42, -0.14, 0.5, 0, 0.28);
  s.bezierCurveTo(0.14, 0.5, 0.46, 0.42, 0.5, 0.18);
  s.bezierCurveTo(0.55, -0.12, 0.15, -0.32, 0, -0.5);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 8,
  });
  geo.translate(0, 0, -0.11);
  geo.scale(t, t, t);
  return new THREE.Mesh(geo, mat(cor, { emissive: emissivo }));
}

// --- Os enfeites ------------------------------------------------------------
//
// `preco` em corações. Uma corrida tranquila no Livre rende uns 40–80, então
// o laço sai na primeira corrida e a coroa pede umas cinco ou seis: logo o
// primeiro, e sempre um próximo para querer.
// --- Sapatos ----------------------------------------------------------------
//
// O casco é um cilindro de raio 0,12 e altura 0,16·L, centrado a -0,44·L do
// joelho (ver createUnicorn): vai de -0,52·L (o chão) a -0,36·L. O sapato
// abraça o casco por fora, com a sola embaixo e o bico para a frente (-z,
// para onde o unicórnio olha).
const CASCO = { raio: 0.12, base: (L) => -0.52 * L, topo: (L) => -0.36 * L };

// O corpo de um sapato: cano (cilindro um pouco mais largo que o casco),
// biqueira (meia esfera na frente) e sola. Devolve o grupo e as medidas
// para quem quiser enfeitar.
function sapato(L, { cor, sola, cano = 1, solaAlta = 0.035, biqueira = cor }) {
  const g = new THREE.Group();
  const base = CASCO.base(L);
  const altura = (CASCO.topo(L) - base) * cano + 0.02;
  const raio = CASCO.raio + 0.022;
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio * 1.04, altura, 10), mat(cor));
  corpo.position.y = base + solaAlta + altura / 2;
  g.add(corpo);
  // A biqueira arredondada, puxada para a frente.
  const bico = new THREE.Mesh(new THREE.SphereGeometry(raio * 0.95, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(biqueira));
  bico.scale.set(1, 0.9, 1.45);
  bico.position.set(0, base + solaAlta, -0.06);
  g.add(bico);
  // A sola, mais comprida que o sapato na frente.
  const solado = new THREE.Mesh(new THREE.CylinderGeometry(raio * 1.08, raio * 1.08, solaAlta, 12), mat(sola));
  solado.scale.z = 1.4;
  solado.position.set(0, base + solaAlta / 2, -0.06);
  g.add(solado);
  return { g, base, altura, raio, solaAlta };
}

// --- Caudas que trocam o rabo inteiro --------------------------------------
//
// O rabo de verdade sai da garupa descendo por -y (o grupo dele é que fica
// inclinado para trás, ver animateUnicorn). As caudas de enfeite seguem a
// mesma direção e trazem `userData.animar(tempo, vento)`, chamado a cada
// quadro.

// A cauda de fogo: uma labareda comprida que desce da garupa e lambe para
// trás. São línguas de fogo (ver fogo.js) em três planos em volta do eixo
// do rabo — de trás, de lado ou de cima ela tem volume de chama, e não de
// folha —, outras três mais curtas entre elas, lambidas pequenas escapando
// pelos lados ao longo dela, a brasa clara na raiz e faíscas saindo.
// Era uma fila de gotas empilhadas, e lia como um colar, não como fogo.
function caudaDeFogo() {
  const g = new THREE.Group();
  const linguas = [];
  // A língua nasce deitada em +x; aqui ela é virada para descer (-y), como
  // o rabo, e girada em volta dele até o plano `angulo`. `abre` inclina a
  // ponta para fora do eixo. Com `angulo` -90° o "para cima" da língua (a
  // `curva` dela) aponta para trás do unicórnio.
  const plano = (angulo, lingua, y = 0, abre = 0) => {
    const eixo = new THREE.Group();
    eixo.rotation.y = angulo;
    const suporte = new THREE.Group();
    suporte.position.y = y;
    suporte.rotation.z = -Math.PI / 2 + abre;
    suporte.add(lingua);
    eixo.add(suporte);
    g.add(eixo);
    linguas.push(lingua);
  };
  const TRAS = -Math.PI / 2;
  // As três grandes: a do meio entorta bem para trás, as outras menos.
  for (let i = 0; i < 3; i++) {
    plano(TRAS + (i - 1) * (Math.PI / 3),
      linguaDeFogo(1.18 - Math.abs(i - 1) * 0.12, 0.24, { curva: i === 1 ? 0.2 : 0.1, onda: 0.1, fase: i * 2.2 }));
  }
  // Três mais curtas entre elas, um pouco abertas.
  for (let i = 0; i < 3; i++) {
    plano(TRAS + Math.PI / 6 + i * (Math.PI / 3) - Math.PI / 3,
      linguaDeFogo(0.78, 0.17, { curva: 0.12, onda: 0.13, fase: i * 1.7 + 4, ritmo: 1.15 }), -0.02, 0.12);
  }
  // As lambidas: pequenas, saindo para os lados ao longo da cauda. Eram
  // oito; duas bastam, agora que cada língua já tem a borda ondulada (ver
  // fogo.js — o conjunto de fogo pesava no celular).
  for (let i = 0; i < 2; i++) {
    plano(i * 2.4 + 0.8, linguaDeFogo(0.42 - i * 0.08, 0.07, { curva: 0.25, onda: 0.18, fase: i * 2.1, ritmo: 1.35 }),
      -0.25 - i * 0.35, 0.6);
  }
  // A raiz: a brasa clara de onde o fogo nasce.
  const raiz = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd25a }));
  raiz.scale.set(1, 0.8, 1);
  raiz.position.y = -0.03;
  raiz.userData.ownGlow = true;
  g.add(raiz);
  // As faíscas: saem da cauda e somem, em ciclo.
  const brasas = faiscas(4, 0.04, (u, f) => {
    f.position.set(
      f.userData.lado * 0.4 + Math.sin(u * 30 + f.userData.ciclo * 20) * 0.06,
      -0.2 - u * 1.2,
      0.12 + u * 0.4,
    );
  });
  g.add(brasas);
  g.userData.animar = (tempo, vento = 0) => {
    for (const l of linguas) l.userData.animar(tempo, vento);
    brasas.userData.animar(tempo);
  };
  return g;
}

// Cauda camaleão: cinco mechas compridas abrindo em leque, que trocam de
// cor devagar — cada mecha um pouco atrás da vizinha, então o leque é sempre
// um pedaço de arco-íris andando (ver camaleao.js).
function caudaCamaleao() {
  const g = new THREE.Group();
  const mechas = [];
  for (let k = 0; k < 5; k++) {
    const lado = (k - 2) / 2;
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lado * 0.03, 0, 0),
      new THREE.Vector3(lado * 0.07, -0.4, 0.05),
      new THREE.Vector3(lado * 0.13, -0.8, 0.18),
      new THREE.Vector3(lado * 0.19, -1.05, 0.4 - Math.abs(lado) * 0.08),
    ]);
    const mecha = new THREE.Group();
    const material = materialCamaleao();
    mecha.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 14, 0.065 - Math.abs(lado) * 0.012, 7), material));
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.06 - Math.abs(lado) * 0.012, 0.2, 7), material);
    const fim = curva.getPoint(1);
    ponta.position.copy(fim).addScaledVector(curva.getTangent(1), 0.08);
    ponta.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangent(1));
    mecha.add(ponta);
    mecha.userData.fase = k * 0.07;
    mecha.userData.k = k;
    g.add(mecha);
    mechas.push(mecha);
  }
  const raiz = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), materialCamaleao());
  raiz.userData.fase = 0.14;
  g.add(raiz);
  const cores = animarCamaleao(g, (o) => o.parent?.userData.fase ?? o.userData.fase ?? 0);
  g.userData.animar = (tempo, vento = 0) => {
    g.rotation.z = Math.sin(tempo * 2.4) * 0.14;
    for (const m of mechas) m.rotation.x = Math.sin(tempo * 3 - m.userData.k * 0.6) * 0.08 - vento * 0.1;
    cores(tempo);
  };
  return g;
}

// Cauda de leão: uma corda fina cor de areia que cai e vira na ponta, com o
// tufo escuro e cheio lá no fim. Balança como chicote, de um lado a outro.
function caudaDeLeao() {
  const g = new THREE.Group();
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.45, 0.04),
    new THREE.Vector3(0, -0.9, 0.16),
    new THREE.Vector3(0, -1.2, 0.4),
  ]);
  const corda = new THREE.Mesh(new THREE.TubeGeometry(curva, 16, 0.05, 7), mat(0xd9a45a));
  g.add(corda);
  const raiz = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0xd9a45a));
  g.add(raiz);
  // O tufo: tufinhos (cones) apontando para fora de um miolo, em volta da
  // ponta — fofo, e não uma bola lisa.
  const tufo = new THREE.Group();
  tufo.position.copy(curva.getPoint(1));
  const escuro = mat(0x6b3a1a);
  const miolo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), escuro);
  tufo.add(miolo);
  const direcoes = [];
  for (let i = 0; i < 14; i++) {
    const y = 1 - (i / 13) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.4;
    direcoes.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  for (const d of direcoes) {
    const fio = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), mat(d.y < 0 ? 0x5a2f14 : 0x7d4520));
    fio.position.copy(d).multiplyScalar(0.12);
    fio.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    tufo.add(fio);
  }
  g.add(tufo);
  g.userData.animar = (tempo, vento = 0) => {
    g.rotation.z = Math.sin(tempo * 3.2) * (0.35 - vento * 0.15);
    tufo.rotation.z = Math.sin(tempo * 3.2 - 1.2) * 0.5;
    tufo.rotation.x = Math.sin(tempo * 2.1) * 0.25;
  };
  return g;
}

// Cauda trançada: três mechas que se cruzam (o desenho de um oito de lado,
// cada uma defasada um terço da volta), afinando até o elástico, de onde sai
// o pincelzinho da ponta. As cores vêm da crina de quem veste.
function caudaTrancada(cores = [0xff8fc6, 0xc39bff, 0x7fd4ff]) {
  const g = new THREE.Group();
  const COMP = 1.05;
  const tres = [0, 1, 2].map((k) => cores[k % cores.length]);
  tres.forEach((cor, k) => {
    const pontos = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const fase = u * Math.PI * 2 * 3.2 + (k * Math.PI * 2) / 3;
      const amplo = 0.075 * (1 - u * 0.45);
      pontos.push(new THREE.Vector3(Math.sin(fase) * amplo, -u * COMP, Math.sin(fase * 2) * amplo * 0.45 + u * u * 0.15));
    }
    const mecha = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), 80, 0.058, 7),
      mat(cor),
    );
    g.add(mecha);
  });
  // O elástico na raiz e outro no fim da trança.
  g.add(anel(0.1, 0.028, 0xffd166, -0.02));
  const fim = new THREE.Vector3(0, -COMP, 0.15);
  const elastico = anel(0.07, 0.026, 0xffd166);
  elastico.position.copy(fim);
  g.add(elastico);
  // O pincel: as três cores abrindo um pouco depois do elástico.
  const pincel = new THREE.Group();
  pincel.position.copy(fim);
  tres.forEach((cor, k) => {
    const a = (k / 3) * Math.PI * 2;
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 6), mat(cor));
    ponta.rotation.set(Math.PI + Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25);
    ponta.position.set(Math.cos(a) * 0.03, -0.15, Math.sin(a) * 0.03);
    pincel.add(ponta);
  });
  g.add(pincel);
  // Um laço no elástico de baixo.
  const lacinho = laco(0xff5d8f, 0.8, { pontas: false });
  lacinho.position.copy(fim).add(new THREE.Vector3(0, 0.02, 0.08));
  lacinho.rotation.x = 0.5;
  g.add(lacinho);
  g.userData.animar = (tempo, vento = 0) => {
    g.rotation.z = Math.sin(tempo * 2.6) * 0.12;
    pincel.rotation.x = Math.sin(tempo * 4) * 0.25 - vento * 0.2;
  };
  return g;
}

// Cauda de raposa: grossa e fofa no meio, laranja, com a ponta branca
// fechando **fina**, em bico. São "bolotas" facetadas, cada vez mais gordas
// até o meio e afinando de novo, um pouco sobrepostas para virar uma
// silhueta só; o bico é um cone branco que sai da última.
function caudaDeRaposa() {
  const g = new THREE.Group();
  const bolotas = [];
  const N = 9;
  const COMP = 1.05;
  // O raio ao longo da cauda: engorda logo, e no fim cai quase a zero.
  const raioEm = (t) => (0.08 + 0.18 * Math.sin(Math.PI * t ** 0.75)) * (1 - 0.8 * t ** 3);
  const ondeEm = (t) => new THREE.Vector3(0, -t * COMP, t * t * 0.3);
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * 0.86;
    const cor = t > 0.68 ? 0xfffaf0 : t > 0.58 ? 0xffd9b0 : 0xff8a3d;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(raioEm(t), 1), mat(cor));
    b.scale.set(1, 1.15, 0.92);
    b.position.copy(ondeEm(t));
    b.userData.t = t;
    g.add(b);
    bolotas.push(b);
  }
  // O bico: do centro da última bolota, na direção em que a cauda segue.
  const tFim = 0.86;
  const direcao = new THREE.Vector3(0, -COMP, 0.6 * tFim).normalize();
  const comprimentoBico = 0.34;
  const bico = new THREE.Mesh(new THREE.ConeGeometry(raioEm(tFim) * 1.15, comprimentoBico, 8), mat(0xfffaf0));
  // O cone nasce com a ponta em +y: é ela que vai na direção da cauda.
  bico.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direcao);
  const baseDoBico = ondeEm(tFim).addScaledVector(direcao, comprimentoBico / 2 - 0.04);
  bico.position.copy(baseDoBico);
  bico.userData.t = 1;
  g.add(bico);
  g.userData.animar = (tempo, vento = 0) => {
    for (const b of bolotas) {
      const t = b.userData.t;
      b.position.x = Math.sin(tempo * 2.4 - t * 2.2) * 0.12 * t;
      b.position.z = t * t * 0.3 + vento * 0.15 * t;
    }
    bico.position.x = Math.sin(tempo * 2.4 - 2.2) * 0.13;
    bico.position.z = baseDoBico.z + vento * 0.15;
  };
  return g;
}

// Cauda de pavão: um leque de penas compridas abrindo para cima e para trás,
// cada uma com o "olho" na ponta (dourado, verde e azul). O grupo do rabo
// fica inclinado para trás; o leque desfaz a inclinação para abrir em pé.
function caudaDePavao() {
  const g = new THREE.Group();
  const leque = new THREE.Group();
  leque.rotation.x = 0.72 + 0.45;     // desfaz o -0,72 do rabo e deita um pouco para trás
  const penas = [];
  const N = 11;
  for (let i = 0; i < N; i++) {
    const a = -1.25 + (i / (N - 1)) * 2.5;
    const comp = 0.95 + (1 - Math.abs(a) / 1.25) * 0.3;
    const pena = new THREE.Group();
    pena.rotation.z = a;
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, comp, 5), mat(0x2f8f6a));
    haste.position.y = comp / 2;
    pena.add(haste);
    // As barbas: uma folha verde comprida ao longo da haste.
    const barba = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(0x3fbf7f));
    barba.scale.set(0.75, comp * 3.4, 0.12);
    barba.position.y = comp * 0.55;
    pena.add(barba);
    // O olho: três discos, um dentro do outro.
    [[0.15, 0xffd23d], [0.105, 0x2fbf9a], [0.06, 0x2a5fd6]].forEach(([r, cor], k) => {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 14), mat(cor));
      d.rotation.x = Math.PI / 2;
      d.scale.y = 1;
      d.position.set(0, comp + 0.02 - k * 0.012, 0.015 * (k + 1));
      pena.add(d);
    });
    pena.userData.a = a;
    leque.add(pena);
    penas.push(pena);
  }
  // A base do leque: um tufinho azul-petróleo.
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0x1f6f8f));
  base.scale.set(1.2, 0.8, 0.8);
  leque.add(base);
  leque.scale.setScalar(0.78);
  g.add(leque);
  g.userData.animar = (tempo) => {
    const abre = 1 + Math.sin(tempo * 1.6) * 0.06;
    for (const p of penas) p.rotation.z = p.userData.a * abre;
    leque.rotation.y = Math.sin(tempo * 1.1) * 0.08;
  };
  return g;
}

// --- Caudas da leva 9 --------------------------------------------------------
//
// Algumas destas (gatinho, esquilo) sobem em vez de cair: montam num grupo
// `emPe`, que desfaz a inclinação de -0,72 do rabo, e aí y é para cima de
// verdade e +z para trás.
function emPe() {
  const g = new THREE.Group();
  g.rotation.x = 0.72;
  return g;
}

// Uma fila de bolotas facetadas ao longo de `caminho(t)`, com o raio de
// `raioEm(t)` e a cor de `corEm(t)` — o corpo da sereia, do dragão, do
// esquilo. Cada bolota guarda `t` e a posição de descanso, para a animação
// balançar a partir dela.
function bolotasAoLongo(n, caminho, raioEm, corEm, { detalhe = 1, de = 0, ate = 1 } = {}) {
  const lista = [];
  for (let i = 0; i < n; i++) {
    const t = de + (i / (n - 1)) * (ate - de);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(raioEm(t), detalhe), mat(corEm(t, i)));
    b.position.copy(caminho(t));
    b.userData.t = t;
    b.userData.descanso = b.position.clone();
    lista.push(b);
  }
  return lista;
}

// Cauda de sereia: o corpo de escamas verde-água afinando até a barbatana
// grande de duas pontas, lilás, aberta para os lados — de trás, que é de
// onde a corrida olha, ela aparece inteira. Um cinto de pérolas na raiz.
function caudaDeSereia() {
  const g = new THREE.Group();
  const COMP = 0.95;
  const caminho = (t) => new THREE.Vector3(0, -t * COMP, t * t * 0.32);
  const corpo = bolotasAoLongo(11, caminho,
    (t) => 0.13 - t * 0.07,
    (t, i) => (i % 2 ? 0x2fc4b8 : 0x5fe0cf));
  for (const b of corpo) { b.scale.set(1.1, 1.2, 0.95); g.add(b); }
  // O cinto de pérolas.
  const perola = mat(0xfff8ef, { emissive: 0x2a2620 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), perola);
    p.position.set(Math.cos(a) * 0.14, -0.02, Math.sin(a) * 0.13);
    g.add(p);
  }
  // A barbatana: duas pontas redondas e o entalhe no meio, uma placa fina
  // de frente para +z (para trás), com três nervuras mais escuras.
  const s = new THREE.Shape();
  s.moveTo(0, 0.04);
  s.bezierCurveTo(-0.1, -0.04, -0.34, -0.18, -0.34, -0.44);
  s.bezierCurveTo(-0.2, -0.38, -0.07, -0.34, 0, -0.24);
  s.bezierCurveTo(0.07, -0.34, 0.2, -0.38, 0.34, -0.44);
  s.bezierCurveTo(0.34, -0.18, 0.1, -0.04, 0, 0.04);
  const placa = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
  placa.translate(0, 0, -0.0125);
  const barbatana = new THREE.Group();
  barbatana.add(new THREE.Mesh(placa, mat(0xc39bff, { emissive: 0x2a1850 })));
  for (const lado of [-1, 0, 1]) {
    const nervura = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.3, 0.05), mat(0x9a6ff0));
    nervura.position.set(lado * 0.13, -0.17, 0);
    nervura.rotation.z = lado * 0.5;
    barbatana.add(nervura);
  }
  const fim = caminho(1);
  const direcao = caminho(1).sub(caminho(0.9)).normalize();
  const suporte = new THREE.Group();
  suporte.position.copy(fim);
  suporte.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), direcao);
  suporte.add(barbatana);
  g.add(suporte);
  g.userData.animar = (tempo, vento = 0) => {
    // Nada: o corpo ondula de um lado ao outro e a barbatana bate.
    for (const b of corpo) {
      const t = b.userData.t;
      b.position.x = Math.sin(tempo * 3 - t * 2.6) * 0.1 * t;
      b.position.z = b.userData.descanso.z + vento * 0.12 * t;
    }
    suporte.position.x = Math.sin(tempo * 3 - 2.6) * 0.1;
    suporte.position.z = fim.z + vento * 0.12;
    barbatana.rotation.x = Math.sin(tempo * 3 - 3.2) * 0.35;
    barbatana.rotation.z = Math.sin(tempo * 3 - 2.9) * 0.15;
  };
  g.userData.animar(0);
  return g;
}

// Cauda de dragão: verde, gorda na raiz e afinando, com uma fila de espinhos
// amarelos nas costas e a ponta de lança. Balança como chicote.
function caudaDeDragao() {
  const g = new THREE.Group();
  const COMP = 1.05;
  const caminho = (t) => new THREE.Vector3(0, -t * COMP, t * t * 0.38);
  const gomos = [];
  const espinho = mat(0xffd23d, { emissive: 0x3a2c00 });
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const gomo = new THREE.Group();
    gomo.position.copy(caminho(t));
    const r = 0.14 - t * 0.09;
    const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(i % 3 === 2 ? 0x3fae5a : 0x5fca6e));
    bola.scale.set(1, 1.25, 1);
    gomo.add(bola);
    // O espinho nas costas (+z, para trás e para cima).
    if (i < 9) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, r * 1.3, 4), espinho);
      cone.position.z = r * 0.95;
      cone.rotation.x = Math.PI / 2 - 0.5;
      gomo.add(cone);
    }
    gomo.userData.t = t;
    gomo.userData.descanso = gomo.position.clone();
    g.add(gomo);
    gomos.push(gomo);
  }
  // A ponta de lança: um losango gordo, de frente para trás.
  const s = new THREE.Shape();
  s.moveTo(0, 0.02);
  s.quadraticCurveTo(-0.2, -0.02, -0.17, -0.12);
  s.lineTo(0, -0.34);
  s.lineTo(0.17, -0.12);
  s.quadraticCurveTo(0.2, -0.02, 0, 0.02);
  const lanca = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  lanca.translate(0, 0, -0.02);
  const ponta = new THREE.Group();
  ponta.add(new THREE.Mesh(lanca, espinho));
  ponta.scale.setScalar(0.8);
  const fim = caminho(1);
  const direcao = caminho(1).sub(caminho(0.88)).normalize();
  ponta.position.copy(fim);
  ponta.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), direcao);
  g.add(ponta);
  g.userData.animar = (tempo, vento = 0) => {
    for (const gomo of gomos) {
      const t = gomo.userData.t;
      gomo.position.x = Math.sin(tempo * 2.8 - t * 2.4) * 0.16 * t * t;
      gomo.position.z = gomo.userData.descanso.z + vento * 0.15 * t;
    }
    ponta.position.x = Math.sin(tempo * 2.8 - 2.4) * 0.16;
    ponta.position.z = fim.z + vento * 0.15;
    ponta.rotation.z = Math.sin(tempo * 2.8 - 2.8) * 0.3;
  };
  g.userData.animar(0);
  return g;
}

// Cauda de cometa: uma estrela dourada acesa logo abaixo da raiz e o rastro
// de luz saindo dela — três véus compridos (branco, rosa e lilás) um dentro
// do outro, e estrelinhas que correm pelo rastro e somem. Brilha sozinha,
// então as pistas escuras não a apagam.
function caudaDeCometa() {
  const g = new THREE.Group();
  const cabeca = estrelaGorda(0.19, 0xffe066, 0x6a5200);
  cabeca.userData.ownGlow = true;
  cabeca.position.set(0, -0.12, 0.2);
  g.add(cabeca);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 0.3, depthWrite: false }));
  halo.position.copy(cabeca.position);
  halo.userData.ownGlow = true;
  g.add(halo);
  // Os véus: cones abertos na estrela e fechando na ponta, deitados ao
  // longo do rabo (o cone nasce com a ponta em +y; aqui a ponta desce).
  const rastro = new THREE.Group();
  rastro.position.copy(cabeca.position);
  rastro.rotation.x = -0.35;      // a ponta do rastro vai mais para trás
  const veus = [[0.18, 1.15, 0xffe27a, 0.5], [0.13, 1.0, 0xff7fbf, 0.6], [0.08, 0.85, 0xa98bff, 0.8]];
  const mantos = veus.map(([r, comp, cor, opacidade]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, comp, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false, side: THREE.DoubleSide }));
    cone.rotation.x = Math.PI;
    cone.position.y = -comp / 2;
    cone.userData.ownGlow = true;
    rastro.add(cone);
    return cone;
  });
  g.add(rastro);
  // As estrelinhas: correm da estrela até o fim do rastro, encolhendo.
  const pontinhas = faiscas(6, 0.035, (u, f) => {
    const giro = f.userData.ciclo * Math.PI * 2;
    const abre = 0.14 * (1 - u * 0.6);
    f.position.set(Math.cos(giro) * abre, -0.1 - u * 1.05, 0.12 + u * 0.38 + Math.sin(giro) * abre);
  });
  for (const f of pontinhas.children) f.material = new THREE.MeshBasicMaterial({ color: f.userData.ciclo < 0.5 ? 0xffffff : 0xffe066 });
  g.add(pontinhas);
  g.userData.animar = (tempo, vento = 0) => {
    cabeca.rotation.z = tempo * 1.2;
    halo.scale.setScalar(1 + Math.sin(tempo * 5) * 0.12);
    rastro.rotation.z = Math.sin(tempo * 2.2) * 0.12;
    rastro.rotation.x = -0.35 - vento * 0.15;
    mantos.forEach((m, k) => { m.scale.x = m.scale.z = 1 + Math.sin(tempo * 4 + k * 1.3) * 0.1; });
    pontinhas.userData.animar(tempo);
  };
  g.userData.animar(0);
  return g;
}

// Cauda de gatinho: laranja de listras, que sai para trás e **sobe**,
// virando um gancho na ponta (o ponto de interrogação do gato contente). A
// ponta é branca, e tem um laço rosa com sininho perto da raiz.
//
// Era um tubo liso e fino, e lia como rabo de **rato**: o que faz um rabo
// ser de gato é o pelo. Agora é uma fila de bolotas facetadas (o facetado
// dá o pelo, como no esquilo), grossa do começo ao fim e de ponta redonda —
// rabo de rato afina até virar um fio, o de gato não. As listras vêm em
// faixas de duas ou três bolotas, largas o bastante para ler de longe.
function caudaDeGatinho() {
  const g = new THREE.Group();
  const pe = emPe();
  g.add(pe);
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.1, 0.22),
    new THREE.Vector3(0, 0.06, 0.44),
    new THREE.Vector3(0, 0.42, 0.55),
    new THREE.Vector3(0, 0.78, 0.5),
    new THREE.Vector3(0, 0.95, 0.32),
    new THREE.Vector3(0, 0.88, 0.17),
  ]);
  const cauda = new THREE.Group();
  const N = 34;
  const LISTRA = [0xffb35c, 0xffb35c, 0xffb35c, 0xc8641e, 0xc8641e];
  const bolotas = bolotasAoLongo(N, (t) => curva.getPoint(t),
    // Grossa e quase do mesmo raio até o fim; a última bolota arredonda.
    (t) => (0.1 - t * 0.014) * (t > 0.98 ? 0.8 : 1),
    (t, i) => (t > 0.86 ? 0xfffaf0 : LISTRA[(i + 2) % LISTRA.length]));
  bolotas.forEach((b, i) => {
    // Cada bolota girada de um jeito: as facetas não se alinham, e o
    // contorno fica de pelo arrepiado, não de gomos de lagarta.
    b.rotation.set(i * 1.7, i * 2.3, i * 0.9);
    b.scale.set(1.08, 1, 1.02);
    cauda.add(b);
  });
  // O laço com o sininho, por cima do pelo.
  const onde = curva.getPoint(0.14);
  const lacinho = laco(0xff5d8f, 1, { pontas: false });
  lacinho.position.copy(onde).add(new THREE.Vector3(0, 0.06, 0.12));
  lacinho.rotation.x = -0.6;
  cauda.add(lacinho);
  const sino = sininho(1.05);
  sino.position.copy(onde).add(new THREE.Vector3(0, -0.04, 0.16));
  cauda.add(sino);
  pe.add(cauda);
  g.userData.animar = (tempo) => {
    // O gato abana devagar, e a ponta vai atrás com um atraso — a onda
    // corre pela cauda, em vez de ela girar dura como um gancho.
    cauda.rotation.z = Math.sin(tempo * 1.8) * 0.16;
    cauda.rotation.x = Math.sin(tempo * 2.7) * 0.05;
    for (const b of bolotas) {
      const t = b.userData.t;
      b.position.x = b.userData.descanso.x + Math.sin(tempo * 1.8 - t * 2.6) * 0.09 * t * t;
    }
    sino.rotation.z = Math.sin(tempo * 7) * 0.4;
  };
  return g;
}

// Cauda de esquilo: enorme e fofa, castanha, que sobe colada às costas e
// enrola para trás na ponta, mais clara. Bolotas grossas e facetadas — o
// facetado dá o pelo. De vez em quando ela dá a sacudida de esquilo.
function caudaDeEsquilo() {
  const g = new THREE.Group();
  const pe = emPe();
  g.add(pe);
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0.05),
    new THREE.Vector3(0, -0.05, 0.3),
    new THREE.Vector3(0, 0.25, 0.48),
    new THREE.Vector3(0, 0.62, 0.44),
    new THREE.Vector3(0, 0.86, 0.6),
    new THREE.Vector3(0, 0.84, 0.8),
  ]);
  const fofa = new THREE.Group();
  const bolotas = bolotasAoLongo(12, (t) => curva.getPoint(t),
    (t) => 0.1 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08)),
    (t, i) => (t > 0.82 ? 0xf3c58a : i % 2 ? 0xb5652e : 0xc97a3c));
  for (const b of bolotas) { b.scale.set(1.05, 1, 0.9); fofa.add(b); }
  // Menor que um esquilo de verdade em proporção: de trás, que é de onde
  // a corrida olha, ela não pode tapar o unicórnio inteiro.
  fofa.scale.setScalar(0.72);
  pe.add(fofa);
  g.userData.animar = (tempo) => {
    // Uma sacudida rápida a cada dois segundos e meio, e calma no resto.
    const fase = (tempo % 2.5) / 2.5;
    const sacode = fase < 0.25 ? Math.sin(fase * Math.PI * 16) * (0.25 - fase) * 0.9 : 0;
    fofa.rotation.z = Math.sin(tempo * 1.4) * 0.08 + sacode;
    for (const b of bolotas) {
      const t = b.userData.t;
      b.position.x = Math.sin(tempo * 2 - t * 3) * 0.04 * t;
    }
  };
  return g;
}

// Cauda de serpentina: seis fitas de papel de festa, uma de cada cor, presas
// num nó dourado e ondulando ao vento, cada uma torcendo de um jeito. A fita
// é uma tira de verdade (os vértices se movem a cada quadro), e não um tubo.
function caudaDeSerpentina() {
  const g = new THREE.Group();
  const cores = [0xff5d8f, 0xffb347, 0xffe066, 0x5fd38a, 0x5fb8ff, 0xb48cff];
  const SEG = 14;
  const COMP = 1.05;
  const LARG = 0.075;
  const fitas = cores.map((cor, k) => {
    const pos = new Float32Array((SEG + 1) * 2 * 3);
    const indices = [];
    for (let i = 0; i < SEG; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(indices);
    const fita = new THREE.Mesh(geo, mat(cor, { side: THREE.DoubleSide }));
    fita.frustumCulled = false;
    fita.userData = { k, abre: ((k - 2.5) / 2.5) * 0.28, comp: COMP * (0.82 + ((k * 7) % 5) * 0.06) };
    g.add(fita);
    return fita;
  });
  const no = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), mat(0xffc53d, { emissive: 0x4a3000 }));
  g.add(no);
  // Confetes presos no nó.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.01), mat(cores[i]));
    c.position.set(Math.cos(a) * 0.085, -0.02 + Math.sin(a * 2) * 0.03, Math.sin(a) * 0.085);
    c.rotation.set(a, a * 2, 0);
    g.add(c);
  }
  g.userData.animar = (tempo, vento = 0) => {
    for (const fita of fitas) {
      const { k, abre, comp } = fita.userData;
      const p = fita.geometry.attributes.position;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG;
        const onda = Math.sin(tempo * 4.5 - u * 7 + k * 1.1);
        const x = Math.sin(abre) * u * comp + onda * 0.08 * u;
        const y = -u * comp * 0.95;
        const z = u * u * (0.35 + vento * 0.2) + Math.cos(tempo * 3.5 - u * 6 + k) * 0.05 * u;
        // A largura gira em volta do eixo da fita: a torcida.
        const torce = u * 3 + Math.sin(tempo * 2 + k) * 1.2 + k;
        const lx = Math.cos(torce) * LARG / 2;
        const lz = Math.sin(torce) * LARG / 2;
        p.setXYZ(i * 2, x - lx, y, z - lz);
        p.setXYZ(i * 2 + 1, x + lx, y, z + lz);
      }
      p.needsUpdate = true;
      fita.geometry.computeVertexNormals();
    }
  };
  g.userData.animar(0);
  return g;
}

// Cauda de nuvem: uma nuvem fofa e branca escorrendo da garupa em tufos
// cada vez menores, com gotinhas de chuva azuis pingando da ponta e um
// pedacinho de arco-íris saindo de baixo dela.
function caudaDeNuvem() {
  const g = new THREE.Group();
  const branco = mat(0xffffff, { emissive: 0x3a3a48 });
  const tufos = [];
  const caminho = (t) => new THREE.Vector3(0, -t * 0.85, t * t * 0.4);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const tufo = new THREE.Group();
    tufo.position.copy(caminho(t));
    const r = 0.17 - t * 0.07;
    // Cada tufo é um cachinho de três bolas, girado para não repetir.
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + i;
      const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (k ? 0.75 : 1), 1), branco);
      bola.position.set(Math.cos(a) * r * 0.6, k ? r * 0.1 : 0, Math.sin(a) * r * 0.6);
      tufo.add(bola);
    }
    tufo.userData.t = t;
    tufo.userData.descanso = tufo.position.clone();
    g.add(tufo);
    tufos.push(tufo);
  }
  // O arco-íris: três meias-voltas finas saindo debaixo da nuvem, de
  // frente para trás.
  const arco = new THREE.Group();
  [0xff6b8a, 0xffd23d, 0x5fb8ff].forEach((cor, k) => {
    const faixa = new THREE.Mesh(new THREE.TorusGeometry(0.2 - k * 0.04, 0.022, 6, 16, Math.PI),
      mat(cor, { emissive: new THREE.Color(cor).multiplyScalar(0.25) }));
    arco.add(faixa);
  });
  arco.position.copy(caminho(0.55)).add(new THREE.Vector3(0, 0.02, 0.14));
  arco.rotation.set(-0.35, 0, Math.PI);
  g.add(arco);
  // A chuva: gotas que caem da ponta, em ciclo.
  const gotaGeo = new THREE.SphereGeometry(0.03, 6, 5);
  gotaGeo.scale(1, 1.6, 1);
  const azul = new THREE.MeshBasicMaterial({ color: 0x6cc4ff });
  const gotas = [];
  for (let i = 0; i < 5; i++) {
    const gota = new THREE.Mesh(gotaGeo, azul);
    gota.userData = { ciclo: i / 5, x: ((i * 3) % 5 - 2) * 0.05, ownGlow: true };
    gota.frustumCulled = false;
    g.add(gota);
    gotas.push(gota);
  }
  const ponta = caminho(1);
  g.userData.animar = (tempo, vento = 0) => {
    for (const tufo of tufos) {
      const t = tufo.userData.t;
      tufo.position.x = Math.sin(tempo * 1.8 - t * 2) * 0.07 * t;
      tufo.position.z = tufo.userData.descanso.z + vento * 0.1 * t;
      tufo.scale.setScalar(1 + Math.sin(tempo * 2.5 + t * 4) * 0.06);
    }
    arco.rotation.z = Math.PI + Math.sin(tempo * 1.8 - 1) * 0.1;
    for (const gota of gotas) {
      const u = (tempo * 0.8 + gota.userData.ciclo) % 1;
      gota.position.set(ponta.x + gota.userData.x, ponta.y - 0.1 - u * 0.5, ponta.z + u * 0.25);
      gota.scale.setScalar(Math.max(0.001, 1 - u));
    }
  };
  g.userData.animar(0);
  return g;
}

// Uma fita chata de `a` até `b` (nas medidas do torso), de frente para o
// peito: as pontas em V da medalha, a alça da câmera.
function fitaEntre(a, b, largura, cor, grossura = 0.012) {
  const dir = b.clone().sub(a);
  const fita = new THREE.Mesh(new THREE.BoxGeometry(largura, dir.length(), grossura), mat(cor));
  fita.position.copy(a).add(b).multiplyScalar(0.5);
  fita.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return fita;
}

// Onde e como assentam os chapéus da leva 4: do lado esquerdo da cabeça e
// um pouco tombados, com o chifre livre — as mesmas medidas da cartola e do
// chapéu de bruxa.
function chapeuDeLado() {
  const g = new THREE.Group();
  g.position.set(-0.15, 0.34, 0.07);
  g.rotation.set(0.1, 0, 0.5);
  return g;
}

export const ENFEITES = [
  {
    id: 'laco', vaga: 'cabeca', emoji: '🎀', name: 'Laço', preco: 60,
    // Ele olha para o lado: a miniatura o vê de lá, senão sai de perfil.
    vista: [-1, 0.25, -0.15],
    montar() {
      // Do lado esquerdo, atrás da orelha, olhando para fora.
      const g = laco(0xff5fa2, 1.5);
      g.position.set(-0.27, 0.27, 0.1);
      g.rotation.set(0, -Math.PI / 2, -0.35, 'YXZ');
      return { cabeca: g };
    },
  },
  {
    id: 'gravatinha', vaga: 'pescoco', emoji: '🦋', name: 'Gravatinha', preco: 80,
    montar() {
      const pescoco = noPescoco();
      pescoco.add(anel(0.27, 0.024, 0x2b2d6e, -0.02));
      const g = laco(0xe5304a, 1.25, { pontas: false });
      g.position.copy(FRENTE_DO_PESCOCO);
      g.rotation.set(0.35, Math.PI, 0);
      return { torso: [pescoco, g] };
    },
  },
  {
    id: 'coroaDeFlores', vaga: 'cabeca', emoji: '🌸', name: 'Coroa de flores', preco: 100,
    montar() {
      const g = new THREE.Group();
      g.position.set(0, 0.26, -0.03);
      g.rotation.x = -0.35;
      g.add(anel(0.26, 0.035, 0x5fae4a));
      const cores = [0xff8fc6, 0xffffff, 0xffd166, 0xc39bff, 0xff8fc6, 0xffffff, 0xffd166, 0xc39bff];
      cores.forEach((cor, i) => {
        const a = (i / cores.length) * Math.PI * 2 + 0.2;
        const flor = florzinha(cor, i % 2 ? 0xffb347 : 0xffd166, 1.75);
        const onde = new THREE.Vector3(Math.cos(a) * 0.26, 0.035, Math.sin(a) * 0.26);
        flor.position.copy(onde);
        // Cada flor olha para fora e um pouco para cima.
        flor.lookAt(onde.clone().multiplyScalar(2).setY(0.2));
        g.add(flor);
      });
      return { cabeca: g };
    },
  },
  {
    id: 'oculosEscuros', vaga: 'rosto', emoji: '🕶️', name: 'Óculos escuros', preco: 120,
    montar() {
      return { cabeca: oculos({ lente: 0x1d1b2e, aro: 0x111018 }) };
    },
  },
  {
    id: 'colar', vaga: 'pescoco', emoji: '📿', name: 'Colar de pérolas', preco: 150,
    montar() {
      const g = noPescoco();
      const perola = mat(0xfff8ef);
      const n = 18;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), perola);
        // Pendurado: cai um tico mais na frente (z negativo) do que atrás.
        p.position.set(Math.cos(a) * 0.29, -0.04 - Math.max(0, -Math.sin(a)) * 0.07, Math.sin(a) * 0.29);
        g.add(p);
      }
      return { torso: g };
    },
  },
  {
    id: 'cachecol', vaga: 'pescoco', emoji: '🧣', name: 'Cachecol', preco: 150,
    montar() {
      const pescoco = noPescoco();
      const listras = [0xff6b6b, 0xfff3e0];
      // Três rolinhos empilhados, alternando a cor: é o que faz ler como
      // tricô listrado, e não como boia.
      [-0.1, -0.01, 0.08].forEach((y, i) => {
        pescoco.add(anel(0.275 - i * 0.012, 0.055, listras[i % 2], y));
      });
      const pontas = [];
      [[-0.07, 0.95], [-0.19, 1.02]].forEach(([x, fim], i) => {
        const curva = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 0.6, 1.3, -0.84),
          new THREE.Vector3(x, 1.16, -0.9),
          new THREE.Vector3(x * 1.2, fim, -0.86),
        ]);
        const ponta = new THREE.Mesh(new THREE.TubeGeometry(curva, 8, 0.052, 6), mat(listras[i % 2]));
        ponta.scale.x = 1;
        pontas.push(ponta);
        // Franja: três bolinhas no fim da ponta.
        const fimP = curva.getPoint(1);
        for (let k = -1; k <= 1; k++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.022, 5, 4), mat(listras[(i + 1) % 2]));
          f.position.set(fimP.x + k * 0.03, fimP.y - 0.04, fimP.z);
          pontas.push(f);
        }
      });
      return { torso: [pescoco, ...pontas] };
    },
  },
  {
    id: 'oculosCoracao', vaga: 'rosto', emoji: '😍', name: 'Óculos de coração', preco: 180,
    montar() {
      return { cabeca: oculos({ lente: 0xff4f9a, aro: 0xff4f9a, formato: 'coracao' }) };
    },
  },
  {
    id: 'medalha', vaga: 'pescoco', emoji: '🏅', name: 'Medalha', preco: 200, vista: [-0.35, 0.15, -1],
    montar() {
      // Medalha de campeã: a fita larga listrada (azul com o meio branco)
      // dá a volta no pescoço e desce em V até a argolinha; o disco de ouro
      // é grosso, de aro saltado, com o miolo rebaixado e a estrela gorda
      // em relevo — de lado ele ainda se lê como medalha, e não moeda.
      const pescoco = noPescoco();
      for (const [r, larg, cor] of [[0.28, 2.6, 0x2f6fe8], [0.284, 1, 0xffffff]]) {
        const faixa = anel(r, 0.022, cor, -0.04);
        faixa.scale.z = larg;      // o toro deitado: z vira a altura da fita
        pescoco.add(faixa);
      }
      const topo = new THREE.Vector3(0, 1.075 + 0.14, -0.9);
      const pecas = [pescoco];
      for (const lado of [-1, 1]) {
        const de = new THREE.Vector3(lado * 0.13, 1.34, -0.77);
        pecas.push(fitaEntre(de, topo.clone().add(new THREE.Vector3(lado * 0.012, 0, 0)), 0.06, 0x2f6fe8));
        pecas.push(fitaEntre(de.clone().add(new THREE.Vector3(0, 0, -0.004)), topo.clone().add(new THREE.Vector3(lado * 0.012, 0, -0.004)), 0.02, 0xffffff));
      }
      const medalha = new THREE.Group();
      medalha.position.set(0, 1.075, -0.905);
      medalha.rotation.x = 0.12;
      const ouro = mat(0xffc53d, { emissive: 0x4a3000 });
      const disco = new THREE.CylinderGeometry(0.125, 0.125, 0.03, 24);
      disco.rotateX(Math.PI / 2);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 28), ouro);
      const miolo = new THREE.Mesh(disco, mat(0xf2a91c, { emissive: 0x3a2200 }));
      const estrela = estrelaGorda(0.075, 0xfff1a8);
      estrela.position.z = -0.022;
      estrela.rotation.y = Math.PI;
      const argolinha = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 12), ouro);
      argolinha.rotation.y = Math.PI / 2;
      argolinha.position.y = 0.155;
      const brilho = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.007, 4, 12, 1.1), mat(0xffffff, { emissive: 0xaaaaaa }));
      brilho.rotation.z = 1.9;
      brilho.position.z = -0.024;
      medalha.add(aro, miolo, estrela, argolinha, brilho);
      pecas.push(medalha);
      return { torso: pecas };
    },
  },
  {
    id: 'cartola', vaga: 'cabeca', emoji: '🎩', name: 'Cartola', preco: 250,
    montar() {
      const g = new THREE.Group();
      g.position.set(-0.15, 0.33, 0.07);
      g.rotation.set(0.1, 0, 0.5);
      const preto = mat(0x2a2438);
      const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.022, 16), preto);
      const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.22, 14), preto);
      copa.position.y = 0.12;
      const faixa = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.045, 14), mat(0xb455ff));
      faixa.position.y = 0.04;
      const flor = florzinha(0xff8fc6, 0xffd166, 0.9);
      flor.position.set(0, 0.05, 0.115);
      g.add(aba, copa, faixa, flor);
      return { cabeca: g };
    },
  },
  {
    id: 'coroa', vaga: 'cabeca', emoji: '👑', name: 'Coroa', preco: 400,
    montar() {
      // Assentada na base do chifre, com o chifre saindo pelo meio — a
      // inclinação é a dele (createUnicorn: rotation.x = -0.35).
      const g = new THREE.Group();
      g.position.set(0, 0.31, -0.08);
      g.rotation.x = -0.35;
      const ouro = mat(0xffc53d, { emissive: 0x3a2500 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.09, 16, 1, true), ouro);
      base.material.side = THREE.DoubleSide;
      g.add(base);
      const joias = [0xff4f9a, 0x4fc3ff, 0x7ee07a, 0xb455ff, 0xff9f43];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), ouro);
        ponta.position.set(Math.cos(a) * 0.165, 0.1, Math.sin(a) * 0.165);
        g.add(ponta);
        const bola = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), ouro);
        bola.position.set(Math.cos(a) * 0.165, 0.17, Math.sin(a) * 0.165);
        g.add(bola);
        const joia = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 5), mat(joias[i], { emissive: joias[i], emissiveIntensity: 0.25 }));
        const meio = a + Math.PI / 5;
        joia.position.set(Math.cos(meio) * 0.172, 0, Math.sin(meio) * 0.172);
        joia.scale.set(1, 1, 1);
        g.add(joia);
      }
      return { cabeca: g };
    },
  },

  // --- Patas ---------------------------------------------------------------
  // `perna(L)` monta a peça de **uma** perna; vestirEnfeites põe uma em cada.
  {
    id: 'tornozeleira', vaga: 'patas', emoji: '🌼', name: 'Tornozeleira de flores', preco: 90,
    montar: () => ({
      perna(L) {
        const g = new THREE.Group();
        g.position.y = acimaDoCasco(L);
        g.add(anel(0.105, 0.022, 0x5fae4a));
        const cores = [0xffffff, 0xffd166, 0xff8fc6, 0xffffff, 0xc39bff];
        cores.forEach((cor, i) => {
          const a = (i / cores.length) * Math.PI * 2;
          const flor = florzinha(cor, cor === 0xffd166 ? 0xff9f43 : 0xffd166, 1.2);
          const onde = new THREE.Vector3(Math.cos(a) * 0.115, 0, Math.sin(a) * 0.115);
          flor.position.copy(onde);
          flor.lookAt(onde.clone().multiplyScalar(3));
          g.add(flor);
        });
        return g;
      },
    }),
  },
  {
    id: 'polainas', vaga: 'patas', emoji: '🧦', name: 'Polainas', preco: 120,
    montar: () => ({
      perna(L) {
        // Fofas e listradas, do casco até perto do joelho: três rolinhos
        // de cada cor, um pouco mais largos que a canela.
        const g = new THREE.Group();
        const cores = [0xff8fc6, 0xc39bff];
        for (let i = 0; i < 6; i++) {
          const rolo = anel(0.098 + (i === 0 ? 0.01 : 0), 0.04, cores[i % 2], acimaDoCasco(L) + i * 0.052 * L);
          rolo.scale.z = 1;
          g.add(rolo);
        }
        return g;
      },
    }),
  },

  {
    id: 'tenis', vaga: 'patas', emoji: '👟', name: 'Tênis', preco: 160,
    montar: () => ({
      perna(L) {
        // Branco com a biqueira rosa, sola grossa lilás, cadarço cruzado na
        // frente e uma listra de lado.
        const { g, base, solaAlta, raio } = sapato(L, { cor: 0xffffff, sola: 0xb69cff, biqueira: 0xff8fc6, solaAlta: 0.05 });
        for (let i = 0; i < 3; i++) {
          const y = base + solaAlta + 0.035 + i * 0.035 * L;
          for (const lado of [-1, 1]) {
            const cadarco = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.016), mat(0xff5d8f));
            cadarco.position.set(0, y, -raio - 0.004);
            cadarco.rotation.z = lado * 0.5;
            g.add(cadarco);
          }
        }
        for (const lado of [-1, 1]) {
          const listra = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.12), mat(0x7fd4ff));
          listra.position.set(lado * (raio + 0.004), base + solaAlta + 0.05, 0);
          listra.rotation.x = -0.35;
          g.add(listra);
        }
        return g;
      },
    }),
  },
  {
    id: 'botas', vaga: 'patas', emoji: '👢', name: 'Galochas', preco: 140,
    montar: () => ({
      perna(L) {
        // Galochas amarelas de chuva, de cano alto, com a borda virada e uma
        // bolinha de flor na frente.
        const { g, base, altura, raio } = sapato(L, { cor: 0xffd23d, sola: 0xe08a1f, cano: 2.6 });
        const borda = anel(raio + 0.01, 0.024, 0xffe58a, base + altura + 0.03);
        g.add(borda);
        const flor = florzinha(0xffffff, 0xff8fc6, 1.1);
        flor.position.set(0, base + altura * 0.75, -raio - 0.01);
        flor.rotation.y = Math.PI;
        g.add(flor);
        return g;
      },
    }),
  },
  {
    id: 'sapatilhas', vaga: 'patas', emoji: '🩰', name: 'Sapatilhas de balé', preco: 150,
    montar: () => ({
      perna(L) {
        // Cetim rosa-claro, baixinhas, com as fitas cruzando a canela até um
        // lacinho.
        const { g, base, raio } = sapato(L, { cor: 0xffc4dc, sola: 0xf29bbf, cano: 0.8, solaAlta: 0.02 });
        const fita = mat(0xff9fc6);
        for (let i = 0; i < 4; i++) {
          const tira = new THREE.Mesh(new THREE.TorusGeometry(raio - 0.012, 0.012, 5, 18), fita);
          tira.rotation.set(Math.PI / 2 + (i % 2 ? 0.35 : -0.35), 0, 0);
          tira.position.y = base + 0.16 * L + i * 0.05 * L;
          g.add(tira);
        }
        const lacinho = laco(0xff9fc6, 0.55, { pontas: true });
        lacinho.position.set(0, base + 0.36 * L, -raio + 0.01);
        lacinho.rotation.y = Math.PI;
        g.add(lacinho);
        return g;
      },
    }),
  },
  {
    id: 'patins', vaga: 'patas', emoji: '🛼', name: 'Patins', preco: 220,
    montar: () => ({
      perna(L) {
        // Patins de quatro rodinhas: bota lilás, sola, o chassi e as rodas
        // coloridas, com o freio rosa na frente.
        const { g, base, raio } = sapato(L, { cor: 0xc39bff, sola: 0xffffff, cano: 1.6, biqueira: 0xb07cff });
        const roda = (cor) => {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), mat(cor));
          m.rotation.z = Math.PI / 2;
          return m;
        };
        const cores = [0xff5d8f, 0xffd23d, 0x5fd38a, 0x4fb3ff];
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z], i) => {
          const r = roda(cores[i]);
          r.position.set(x * (raio * 0.7), base - 0.03, z * 0.085 - 0.03);
          g.add(r);
        });
        const freio = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 8), mat(0xff5d8f));
        freio.position.set(0, base - 0.01, -raio - 0.06);
        g.add(freio);
        // O patins inteiro sobe um tiquinho: as rodas encostam no chão em
        // vez de afundar nele (o unicórnio não muda de altura).
        g.position.y = 0.06;
        return g;
      },
    }),
  },

  // --- Patas (leva 7) ------------------------------------------------------
  {
    id: 'pantufasDeCoelho', vaga: 'patas', emoji: '🐰', name: 'Pantufas de coelhinho', preco: 150,
    montar: () => ({
      perna(L) {
        // Pantufa branca e fofa: carinha de coelho na biqueira (olhinhos,
        // focinho rosa e as orelhas em pé) e o pompom do rabinho atrás,
        // que é o lado que a câmera da corrida vê.
        const { g, base, solaAlta, raio } = sapato(L, { cor: 0xffffff, sola: 0xffc4dc, cano: 1.1, solaAlta: 0.03 });
        const topo = base + solaAlta;
        g.add(anel(raio + 0.008, 0.028, 0xfff4fa, base + (CASCO.topo(L) - base) * 1.1 + 0.02));
        const branco = mat(0xffffff);
        const rosa = mat(0xffa6c9);
        for (const lado of [-1, 1]) {
          const orelha = new THREE.Group();
          orelha.position.set(lado * 0.045, topo + 0.09, -0.15);
          orelha.rotation.set(0.35, 0, -lado * 0.25);
          const fora = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), branco);
          fora.scale.set(0.8, 2.8, 0.5);
          fora.position.y = 0.09;
          const dentro = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), rosa);
          dentro.scale.set(0.8, 3.1, 0.4);
          dentro.position.set(0, 0.09, -0.014);
          orelha.add(fora, dentro);
          g.add(orelha);
          const olho = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), mat(0x2a2438));
          olho.position.set(lado * 0.04, topo + 0.075, -0.205);
          g.add(olho);
        }
        const focinho = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), rosa);
        focinho.position.set(0, topo + 0.045, -0.245);
        g.add(focinho);
        const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0xfff4fa));
        pompom.position.set(0, base + 0.1, raio + 0.025);
        g.add(pompom);
        return g;
      },
    }),
  },
  {
    id: 'chinelos', vaga: 'patas', emoji: '🩴', name: 'Chinelos', preco: 90,
    montar: () => ({
      perna(L) {
        // Chinelo de praia: a sola azul com a palmilha amarela, a tira rosa
        // abraçando a frente do casco e uma florzinha onde ela se prende.
        const g = new THREE.Group();
        const base = CASCO.base(L);
        const sola = new THREE.Mesh(new THREE.CylinderGeometry(CASCO.raio * 1.25, CASCO.raio * 1.25, 0.03, 14), mat(0x4fb3ff));
        sola.scale.z = 1.45;
        sola.position.set(0, base + 0.01, -0.04);
        const palmilha = new THREE.Mesh(new THREE.CylinderGeometry(CASCO.raio * 1.16, CASCO.raio * 1.16, 0.012, 14), mat(0xffd23d));
        palmilha.scale.z = 1.45;
        palmilha.position.set(0, base + 0.03, -0.04);
        g.add(sola, palmilha);
        const tira = new THREE.Mesh(new THREE.TorusGeometry(CASCO.raio + 0.012, 0.018, 6, 14, Math.PI), mat(0xff5d8f));
        tira.rotation.x = -Math.PI / 2;    // o meio arco fica na frente (-z)
        const prende = new THREE.Group();
        prende.position.y = base + 0.07;
        prende.rotation.x = 0.35;          // a frente desce até a sola
        prende.add(tira);
        g.add(prende);
        const flor = florzinha(0xffffff, 0xffd166, 1.9);
        flor.position.set(0, base + 0.06, -CASCO.raio - 0.035);
        flor.rotation.set(-0.4, Math.PI, 0);
        g.add(flor);
        return g;
      },
    }),
  },
  {
    id: 'botinhasDeNuvem', vaga: 'patas', emoji: '☁️', name: 'Botinhas de nuvem', preco: 170,
    montar: () => ({
      perna(L) {
        // Cada casco pisa numa nuvenzinha: uma roda de bolotas brancas em
        // volta dele e outras menores por cima, com um brilho azulado.
        const g = new THREE.Group();
        const base = CASCO.base(L);
        const nuvem = mat(0xffffff, { emissive: 0x2a3550 });
        const bola = new THREE.SphereGeometry(1, 8, 6);
        const pufe = (r, x, y, z) => {
          const m = new THREE.Mesh(bola, nuvem);
          m.scale.setScalar(r);
          m.position.set(x, y, z);
          g.add(m);
        };
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          pufe(i % 2 ? 0.07 : 0.085, Math.cos(a) * 0.13, base + 0.04, Math.sin(a) * 0.13);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          pufe(0.055, Math.cos(a) * 0.11, base + 0.12, Math.sin(a) * 0.11);
        }
        return g;
      },
    }),
  },
  {
    id: 'asinhasNosPes', vaga: 'patas', emoji: '🪽', name: 'Asinhas nos pés', preco: 210,
    montar: () => ({
      perna(L) {
        // Uma tornozeleira dourada com uma asinha branca de cada lado,
        // três penas abertas em leque para trás e para cima.
        const g = new THREE.Group();
        g.position.y = acimaDoCasco(L) + 0.02;
        g.add(anel(0.11, 0.022, 0xffc83d));
        const pena = new THREE.SphereGeometry(0.04, 8, 6);
        const cores = [0xffffff, 0xf3eeff, 0xe4f3ff];
        for (const lado of [-1, 1]) {
          const asa = new THREE.Group();
          asa.position.set(lado * 0.12, 0, 0.02);
          asa.rotation.y = lado * 0.35;
          cores.forEach((cor, i) => {
            const p = new THREE.Mesh(pena, mat(cor, { emissive: 0x4a4462 }));
            p.scale.set(0.35, 0.65, 2.7 - i * 0.5);
            p.position.set(0, i * 0.03, 0.075 - i * 0.012);
            p.rotation.x = -0.25 - i * 0.35;
            asa.add(p);
          });
          g.add(asa);
        }
        return g;
      },
    }),
  },
  {
    id: 'sapatinhosDeMorango', vaga: 'patas', emoji: '🍓', name: 'Sapatinhos de morango', preco: 160,
    montar: () => ({
      perna(L) {
        // Vermelhos de sementinhas amarelas, com a coroa de folhas verdes
        // caindo da boca do sapato e o cabinho atrás.
        const { g, base, solaAlta, altura, raio } = sapato(L, { cor: 0xff3d5a, sola: 0xc9223f, cano: 1.25 });
        const boca = base + solaAlta + altura;
        const semente = new THREE.SphereGeometry(0.011, 5, 4);
        const amarelo = mat(0xffe066);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.3;
          const m = new THREE.Mesh(semente, amarelo);
          m.scale.y = 1.6;
          m.position.set(Math.cos(a) * (raio + 0.004), base + solaAlta + altura * (i % 2 ? 0.35 : 0.65), Math.sin(a) * (raio + 0.004));
          g.add(m);
        }
        const verde = mat(0x4caf50);
        const folha = new THREE.ConeGeometry(0.035, 0.09, 4);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const f = new THREE.Mesh(folha, verde);
          f.scale.z = 0.35;
          f.position.set(Math.cos(a) * (raio + 0.02), boca - 0.02, Math.sin(a) * (raio + 0.02));
          // ponta para fora e para baixo
          f.rotation.set(0, -a + Math.PI / 2, 0);
          f.rotateX(Math.PI * 0.65);
          g.add(f);
        }
        const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 5), verde);
        cabo.position.set(0, boca + 0.02, raio * 0.5);
        cabo.rotation.x = 0.5;
        g.add(cabo);
        return g;
      },
    }),
  },
  {
    id: 'tornozeleiraDeEstrelas', vaga: 'patas', emoji: '🌟', name: 'Tornozeleira de estrelinhas', preco: 130,
    montar: () => ({
      perna(L) {
        // Corrente dourada fininha com estrelinhas penduradas que brilham.
        const g = new THREE.Group();
        g.position.y = acimaDoCasco(L) + 0.01;
        g.add(anel(0.108, 0.012, 0xffc83d));
        const cores = [0xffd23d, 0xffffff, 0xffd23d, 0xffb3e0, 0xffd23d];
        cores.forEach((cor, i) => {
          // Duas ficam nas diagonais de trás, viradas para a câmera da corrida.
          const a = (i / cores.length) * Math.PI * 2 + Math.PI / 2 - 0.6;
          const estrela = estrelaGorda(0.045, cor, 0x8a6a10);
          const onde = new THREE.Vector3(Math.cos(a) * 0.13, -0.035, Math.sin(a) * 0.13);
          estrela.position.copy(onde);
          estrela.lookAt(onde.clone().setY(onde.y).multiplyScalar(3));
          g.add(estrela);
        });
        return g;
      },
    }),
  },

  // --- Cauda ---------------------------------------------------------------
  {
    id: 'florNaCauda', vaga: 'cauda', emoji: '🌺', name: 'Flor na cauda', preco: 90, vista: [0.35, 0.3, 1],
    montar() {
      const g = new THREE.Group();
      g.add(anel(0.17, 0.03, 0x5fae4a, RAIZ_DA_CAUDA));
      // Um hibisco grande, de frente para trás.
      const flor = new THREE.Group();
      const petala = mat(0xff4f7a);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), petala);
        p.scale.set(0.8, 1.15, 0.35);
        p.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0);
        p.rotation.z = a - Math.PI / 2;
        flor.add(p);
      }
      const miolo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.11, 5), mat(0xffd166));
      miolo.rotation.x = Math.PI / 2 - 0.4;
      miolo.position.set(0, 0.02, 0.05);
      const centro = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), mat(0xb3123f));
      flor.add(miolo, centro);
      flor.position.set(0.05, RAIZ_DA_CAUDA, 0.22);
      flor.rotation.y = 0.25;
      flor.scale.setScalar(1.45);
      g.add(flor);
      return { cauda: g };
    },
  },
  {
    id: 'estrelaNaCauda', vaga: 'cauda', emoji: '⭐', name: 'Estrela na cauda', preco: 110, vista: [0.35, 0.3, 1],
    montar() {
      const g = new THREE.Group();
      g.add(anel(0.17, 0.03, 0xffc53d, RAIZ_DA_CAUDA));
      const estrela = estrelaGorda(0.18, 0xffd23d);
      estrela.position.set(0, RAIZ_DA_CAUDA, 0.22);
      g.add(estrela);
      return { cauda: g };
    },
  },

  // Estas trocam o rabo inteiro (`rabo`), como as asas de enfeite trocam a
  // asa. Ficam no fim da lista de cauda porque são as mais caras.
  {
    id: 'caudaDeRaposa', vaga: 'cauda', emoji: '🦊', name: 'Cauda de raposa', preco: 240, vista: [0.9, 0.2, 0.6],
    montar: () => ({ rabo: caudaDeRaposa() }),
  },
  {
    id: 'caudaDeLeao', vaga: 'cauda', emoji: '🦁', name: 'Cauda de leão', preco: 250, vista: [0.9, 0.2, 0.6],
    montar: () => ({ rabo: caudaDeLeao() }),
  },
  {
    id: 'caudaTrancada', vaga: 'cauda', emoji: '🪢', name: 'Cauda trançada', preco: 260, vista: [0.9, 0.2, 0.6],
    // Trança da cor da crina de quem veste.
    montar: (personagem) => ({ rabo: caudaTrancada(personagem?.hair) }),
  },
  {
    id: 'caudaDePavao', vaga: 'cauda', emoji: '🦚', name: 'Cauda de pavão', preco: 320, vista: [0.35, 0.3, 1],
    montar: () => ({ rabo: caudaDePavao() }),
  },
  {
    id: 'caudaDeFogo', vaga: 'cauda', emoji: '🔥', name: 'Cauda de fogo', preco: 340, vista: [0.9, 0.2, 0.6],
    montar: () => ({ rabo: caudaDeFogo() }),
  },
  {
    id: 'caudaCamaleao', vaga: 'cauda', emoji: '🦎', name: 'Cauda camaleão', preco: 330, vista: [0.9, 0.2, 0.6],
    // Do conjunto camaleão, com o chifre e as asas: vai trocando de cor.
    montar: () => ({ rabo: caudaCamaleao() }),
  },
  // Leva 9: gatinho, serpentina, esquilo, nuvem, dragão, sereia e cometa.
  {
    id: 'caudaDeGatinho', vaga: 'cauda', emoji: '🐱', name: 'Cauda de gatinho', preco: 200, vista: [0.9, 0.3, 0.6],
    montar: () => ({ rabo: caudaDeGatinho() }),
  },
  {
    id: 'caudaDeSerpentina', vaga: 'cauda', emoji: '🎊', name: 'Cauda de serpentina', preco: 220, vista: [0.6, 0.2, 1],
    montar: () => ({ rabo: caudaDeSerpentina() }),
  },
  {
    id: 'caudaDeEsquilo', vaga: 'cauda', emoji: '🐿️', name: 'Cauda de esquilo', preco: 240, vista: [0.9, 0.3, 0.6],
    montar: () => ({ rabo: caudaDeEsquilo() }),
  },
  {
    id: 'caudaDeNuvem', vaga: 'cauda', emoji: '☁️', name: 'Cauda de nuvem', preco: 260, vista: [0.6, 0.2, 1],
    montar: () => ({ rabo: caudaDeNuvem() }),
  },
  {
    id: 'caudaDeDragao', vaga: 'cauda', emoji: '🐉', name: 'Cauda de dragão', preco: 290, vista: [0.9, 0.2, 0.6],
    montar: () => ({ rabo: caudaDeDragao() }),
  },
  {
    id: 'caudaDeSereia', vaga: 'cauda', emoji: '🐠', name: 'Cauda de sereia', preco: 310, vista: [0.6, 0.2, 1],
    montar: () => ({ rabo: caudaDeSereia() }),
  },
  {
    id: 'caudaDeCometa', vaga: 'cauda', emoji: '☄️', name: 'Cauda de cometa', preco: 350, vista: [0.6, 0.2, 1],
    montar: () => ({ rabo: caudaDeCometa() }),
  },

  // --- Chifre --------------------------------------------------------------
  {
    id: 'chifreArcoIris', vaga: 'chifre', emoji: '🌈', name: 'Chifre arco-íris', preco: 220,
    montar: () => ({
      chifre: ({ length, radius }) => coneEspiral(length, radius * 1.15,
        [0xff5d8f, 0xffa64d, 0xffd23d, 0x5fd38a, 0x4fb3ff, 0xa77bff], { voltas: 1.5 }),
    }),
  },
  {
    id: 'chifreDeCristal', vaga: 'chifre', emoji: '💎', name: 'Chifre de cristal', preco: 260,
    montar: () => ({
      chifre({ length, radius }) {
        // Um cristal facetado, meio transparente e acendendo por dentro,
        // com três cristaizinhos nascendo da base.
        const g = new THREE.Group();
        const vidro = () => mat(0x7fd4ff, { emissive: 0x2a8fd0, emissiveIntensity: 0.5, transparent: true, opacity: 0.92 });
        g.add(new THREE.Mesh(new THREE.ConeGeometry(radius * 1.25, length * 1.05, 5), vidro()));
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.4;
          const lasca = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.55, length * 0.38, 5), vidro());
          lasca.position.copy(naSuperficie(length, radius * 1.25, 0.1, a));
          lasca.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
          g.add(lasca);
        }
        return g;
      },
    }),
  },
  {
    id: 'chifreDeOuro', vaga: 'chifre', emoji: '✨', name: 'Chifre de ouro', preco: 300,
    montar: () => ({
      chifre({ length, radius }) {
        // Ouro em dois tons, em espiral, e três faíscas em volta da ponta.
        const g = new THREE.Group();
        g.add(coneEspiral(length, radius * 1.1, [0xffd23d, 0xffa21a], { voltas: 3, emissivo: 0x5a3a00 }));
        const brilho = mat(0xfff6c4, { emissive: 0xffe07a, emissiveIntensity: 0.9 });
        [[0.75, 0.2], [0.5, 2.3], [0.3, 4.3]].forEach(([h, a]) => {
          const f = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.5, 0), brilho);
          f.position.copy(naSuperficie(length, radius * 2.6, h, a));
          f.scale.y = 1.6;
          g.add(f);
        });
        return g;
      },
    }),
  },
  {
    id: 'chifreDeNoite', vaga: 'chifre', emoji: '🌙', name: 'Chifre de noite estrelada', preco: 200,
    montar: () => ({
      chifre({ length, radius }) {
        // Azul de céu de noite, com pontinhos de estrela e uma estrela
        // de verdade na ponta.
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.ConeGeometry(radius * 1.15, length, 9), mat(0x3b2f8a, { emissive: 0x1a1250 })));
        const ponto = mat(0xfff1a8, { emissive: 0xffd166, emissiveIntensity: 0.9 });
        for (let i = 0; i < 9; i++) {
          const p = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.18, 0), ponto);
          p.position.copy(naSuperficie(length, radius * 1.15, 0.08 + (i / 9) * 0.7, i * 2.4));
          g.add(p);
        }
        const estrela = estrelaGorda(radius * 1.3, 0xffd23d);
        estrela.position.y = length / 2 + radius * 0.6;
        estrela.rotation.y = Math.PI;
        g.add(estrela);
        return g;
      },
    }),
  },

  // --- Leva 3 --------------------------------------------------------------
  {
    id: 'chapeuDeFesta', vaga: 'cabeca', emoji: '🎉', name: 'Chapéu de festa', preco: 140,
    montar() {
      // Cone listrado, torto para a direita (o chifre fica livre), com
      // pompom na ponta.
      const g = new THREE.Group();
      g.position.set(0.17, 0.34, 0.06);
      g.rotation.set(0.12, 0, -0.55);
      const cone = coneEspiral(0.36, 0.13, [0x4fb3ff, 0xffd23d, 0xff5d8f], { voltas: 1.5 });
      cone.position.y = 0.18;
      const pompom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), mat(0xffffff));
      pompom.position.y = 0.38;
      const barra = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 6, 16), mat(0xff5d8f));
      barra.rotation.x = Math.PI / 2;
      g.add(cone, pompom, barra);
      return { cabeca: g };
    },
  },
  {
    id: 'pena', vaga: 'cabeca', emoji: '🪶', name: 'Pena no cabelo', preco: 70,
    vista: [1, 0.3, -0.2],
    montar() {
      // Uma pena grande atrás da orelha direita, curvando para trás.
      const g = new THREE.Group();
      g.position.set(0.2, 0.3, 0.12);
      g.rotation.set(0.5, 0, -0.5);
      const corPena = [0x3fc9b0, 0x7a5cff];
      corPena.forEach((cor, i) => {
        const parte = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(cor));
        parte.scale.set(0.95, 1.7 - i * 0.55, 0.28);
        parte.position.y = 0.13 + i * 0.17;
        g.add(parte);
      });
      const olho = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0xffd23d));
      olho.scale.z = 0.4;
      olho.position.set(0, 0.27, 0.03);
      const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.5, 5), mat(0xfff4e0));
      haste.position.y = 0.16;
      g.add(olho, haste);
      return { cabeca: g };
    },
  },
  {
    id: 'fones', vaga: 'cabeca', emoji: '🎧', name: 'Fones de ouvido', preco: 160,
    vista: [-0.6, 0.3, 1],
    montar() {
      // O arco passa atrás das orelhas e as conchas tapam os lados da
      // cabeça.
      const g = new THREE.Group();
      g.position.set(0, 0.03, 0.14);
      const arco = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 6, 22, Math.PI), mat(0x7a5cff));
      g.add(arco);
      for (const lado of [-1, 1]) {
        const concha = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), mat(0xff7fb0));
        concha.rotation.z = Math.PI / 2;
        concha.position.x = lado * 0.34;
        const almofada = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 6, 14), mat(0xffffff));
        almofada.rotation.y = Math.PI / 2;
        almofada.position.x = lado * 0.3;
        const nota = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xffd23d, { emissive: 0x5a4000 }));
        nota.position.x = lado * 0.385;
        g.add(concha, almofada, nota);
      }
      return { cabeca: g };
    },
  },
  {
    id: 'brincosDeCereja', vaga: 'rosto', emoji: '🍒', name: 'Brincos de cereja', preco: 90,
    montar() {
      // Um par de cerejinhas pendurado de cada lado, embaixo da orelha.
      const pecas = [];
      for (const lado of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(lado * 0.3, 0.14, 0.06);
        g.scale.setScalar(1.35);
        const argola = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 5, 10), mat(0xffc53d));
        argola.rotation.y = Math.PI / 2;
        g.add(argola);
        const verde = mat(0x3f9f4a);
        for (const z of [-0.035, 0.035]) {
          const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 4), verde);
          cabo.position.set(0, -0.06, z / 2);
          cabo.rotation.x = z * 6;
          const cereja = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mat(0xe5203a, { emissive: 0x3a0008 }));
          cereja.position.set(0, -0.12, z);
          g.add(cabo, cereja);
        }
        const folha = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), verde);
        folha.scale.set(0.4, 0.6, 1.4);
        folha.position.set(0, -0.025, 0.03);
        g.add(folha);
        pecas.push(g);
      }
      return { cabeca: pecas };
    },
  },
  {
    id: 'colarDeCristal', vaga: 'pescoco', emoji: '🔮', name: 'Colar de cristal', preco: 170,
    montar() {
      const g = noPescoco();
      g.add(anel(0.275, 0.016, 0xffc53d, -0.02));
      const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0),
        mat(0xb07cff, { emissive: 0x6a2fd0, emissiveIntensity: 0.6, transparent: true, opacity: 0.92 }));
      cristal.scale.y = 1.5;
      cristal.position.copy(FRENTE_DO_PESCOCO).add(new THREE.Vector3(0, -0.1, -0.02));
      const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.04, 8), mat(0xffc53d));
      tampa.position.copy(FRENTE_DO_PESCOCO).add(new THREE.Vector3(0, 0.03, 0));
      return { torso: [g, cristal, tampa] };
    },
  },
  {
    id: 'pulseirasDeConcha', vaga: 'patas', emoji: '🐚', name: 'Pulseiras de concha', preco: 100,
    montar: () => ({
      perna(L) {
        const g = new THREE.Group();
        g.position.y = acimaDoCasco(L);
        g.add(anel(0.105, 0.018, 0x4fc3d9));
        const cores = [0xffc9d6, 0xfff1d6, 0xffd8b0, 0xffc9d6];
        cores.forEach((cor, i) => {
          const a = (i / cores.length) * Math.PI * 2 + 0.4;
          const concha = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 7), mat(cor));
          concha.position.set(Math.cos(a) * 0.14, -0.01, Math.sin(a) * 0.14);
          concha.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
          g.add(concha);
        });
        const perola = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xffffff));
        perola.position.set(0, -0.01, 0.13);
        g.add(perola);
        return g;
      },
    }),
  },
  {
    id: 'balao', vaga: 'cauda', emoji: '🎈', name: 'Balão na cauda', preco: 120, vista: [0.6, 0.3, 1],
    montar() {
      // Amarrado na raiz do rabo, flutuando para cima e para trás. O rabo
      // pende ao longo de -y e vai inclinado: no grupo dele, "para cima" no
      // mundo é +y com um tanto de +z.
      const g = new THREE.Group();
      g.add(anel(0.17, 0.025, 0xff5d8f, RAIZ_DA_CAUDA));
      const no = new THREE.Vector3(0.05, RAIZ_DA_CAUDA, 0.18);
      const balao = new THREE.Vector3(0.22, 0.55, 0.75);
      const fio = new THREE.CatmullRomCurve3([no, new THREE.Vector3(0.18, 0.15, 0.5), balao.clone().add(new THREE.Vector3(0, -0.2, 0))]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(fio, 12, 0.008, 4), mat(0xffffff)));
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), mat(0xff3b6a, { emissive: 0x4a0010 }));
      bola.scale.y = 1.2;
      bola.position.copy(balao);
      const bico = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 6), mat(0xd9204f));
      bico.position.copy(balao).add(new THREE.Vector3(0, -0.21, 0));
      bico.rotation.x = Math.PI;
      const reflexo = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }));
      reflexo.scale.set(0.6, 1.2, 0.4);
      reflexo.position.copy(balao).add(new THREE.Vector3(-0.07, 0.08, 0.13));
      g.add(bola, bico, reflexo);
      return { cauda: g };
    },
  },
  {
    id: 'coracaoNaCauda', vaga: 'cauda', emoji: '💖', name: 'Coração na cauda', preco: 100, vista: [0.35, 0.3, 1],
    montar() {
      const g = new THREE.Group();
      g.add(anel(0.17, 0.03, 0xff7fb0, RAIZ_DA_CAUDA));
      const coracao = coracaoGordo(0.32, 0xff5d8f);
      coracao.position.set(0, RAIZ_DA_CAUDA, 0.22);
      g.add(coracao);
      const brilho = mat(0xfff1a8, { emissive: 0xffd166, emissiveIntensity: 0.9 });
      [[-0.2, 0.1], [0.19, -0.08]].forEach(([x, y]) => {
        const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), brilho);
        f.scale.y = 1.6;
        f.position.set(x, RAIZ_DA_CAUDA + y, 0.24);
        g.add(f);
      });
      return { cauda: g };
    },
  },
  {
    id: 'chifreDeGelo', vaga: 'chifre', emoji: '🧊', name: 'Chifre de gelo', preco: 240,
    montar: () => ({
      chifre({ length, radius }) {
        // Gelo azulado meio transparente, com pontas de geada saindo pelos
        // lados e um montinho de neve na base.
        const g = new THREE.Group();
        const gelo = () => mat(0xd6f4ff, { emissive: 0x5fb8e0, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 });
        g.add(new THREE.Mesh(new THREE.ConeGeometry(radius * 1.15, length, 6), gelo()));
        for (let i = 0; i < 5; i++) {
          const h = 0.15 + i * 0.15;
          const a = i * 2.3;
          const ponta = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.35, length * 0.22, 4), gelo());
          ponta.position.copy(naSuperficie(length, radius * 1.15, h, a));
          ponta.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
          g.add(ponta);
        }
        const neve = mat(0xffffff);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.55, 0), neve);
          bola.position.set(Math.cos(a) * radius * 1.05, -length / 2 + radius * 0.2, Math.sin(a) * radius * 1.05);
          g.add(bola);
        }
        return g;
      },
    }),
  },
  {
    id: 'chifreDeFogo', vaga: 'chifre', emoji: '🔥', name: 'Chifre de fogo', preco: 280,
    // Do conjunto de fogo, com as asas e a cauda: as mesmas línguas de
    // fogo (fogo.js), em pé, tremulando.
    montar: () => ({ chifre: ({ length, radius }) => chifreDeFogo(length, radius) }),
  },

  // --- Chifres (leva 8) ----------------------------------------------------
  // O chifre nasce em pé, de -length/2 (na testa) a +length/2 (a ponta).
  {
    id: 'chifreInvisivel', vaga: 'chifre', emoji: '🫥', name: 'Chifre invisível', preco: 350,
    montar: () => ({
      chifre({ length, radius }) {
        // Quase não dá para ver: um vidro clarinho, e só as cintilâncias
        // piscando em volta contam que tem um chifre ali.
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.ConeGeometry(radius * 1.1, length, 12),
          mat(0xffffff, { emissive: 0xbfe6ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.16, depthWrite: false })));
        const brilho = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
        const pontos = [[0.15, 0.4], [0.4, 2.5], [0.62, 4.4], [0.85, 1.4]].map(([h, a], i) => {
          const p = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.28, 0), brilho);
          p.position.copy(naSuperficie(length, radius * 1.25, h, a));
          p.userData.ownGlow = true;
          p.userData.fase = i * 1.7;
          g.add(p);
          return p;
        });
        g.userData.animar = (tempo) => {
          for (const p of pontos) {
            const s = Math.max(0, Math.sin(tempo * 3 + p.userData.fase));
            p.scale.set(s * 0.8, s * 1.6, s * 0.8);
          }
        };
        g.userData.animar(0.5);
        return g;
      },
    }),
  },
  {
    id: 'chifreDeSorvete', vaga: 'chifre', emoji: '🍦', name: 'Chifre de sorvete', preco: 210,
    montar: () => ({
      chifre({ length, radius }) {
        // Sorvete de máquina em espiral, morango com baunilha, saindo de
        // uma borda de casquinha, com granulado e a cereja na ponta.
        const g = new THREE.Group();
        const casquinha = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.5, radius * 1.25, length * 0.12, 10), mat(0xe0a35a));
        casquinha.position.y = -length / 2 + length * 0.06;
        g.add(casquinha);
        const creme = coneEspiral(length * 0.9, radius * 1.45, [0xffb3d1, 0xfff4e6], { voltas: 3.5 });
        creme.position.y = length * 0.05;
        g.add(creme);
        const cores = [0xff5d8f, 0x4fb3ff, 0xffd23d, 0x5fd38a, 0xa77bff];
        const pedaco = new THREE.BoxGeometry(radius * 0.14, radius * 0.4, radius * 0.14);
        for (let i = 0; i < 10; i++) {
          const m = new THREE.Mesh(pedaco, mat(cores[i % cores.length]));
          const onde = naSuperficie(length * 0.9, radius * 1.45, 0.12 + (i / 10) * 0.7, i * 2.2);
          m.position.copy(onde).add(new THREE.Vector3(0, length * 0.05, 0));
          m.rotation.set(i * 0.9, i * 1.3, i * 0.7);
          g.add(m);
        }
        const cereja = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.5, 10, 8), mat(0xe5304a, { emissive: 0x3a0010 }));
        cereja.position.y = length / 2 + radius * 0.3;
        const cabo = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, radius * 0.8, 4), mat(0x5fae4a));
        cabo.position.set(radius * 0.15, length / 2 + radius * 0.95, 0);
        cabo.rotation.z = -0.4;
        g.add(cereja, cabo);
        return g;
      },
    }),
  },
  {
    id: 'chifreDeLapis', vaga: 'chifre', emoji: '✏️', name: 'Chifre de lápis', preco: 160,
    montar: () => ({
      chifre({ length, radius }) {
        // Lápis amarelo de seis faces, de ponta feita: a cinta de metal na
        // testa, a madeira apontada e o grafite.
        const g = new THREE.Group();
        const L = length;
        const r = radius * 1.05;
        const peca = (geo, cor, de, ate) => {
          const m = new THREE.Mesh(geo, mat(cor));
          m.position.y = -L / 2 + ((de + ate) / 2) * L;
          g.add(m);
          return m;
        };
        peca(new THREE.CylinderGeometry(r * 1.06, r * 1.06, L * 0.1, 12), 0xc9ccd6, 0, 0.1);
        peca(new THREE.CylinderGeometry(r * 1.08, r * 1.08, L * 0.025, 12), 0x9aa0b4, 0.03, 0.055);
        peca(new THREE.CylinderGeometry(r, r, L * 0.55, 6), 0xffc83d, 0.1, 0.65);
        peca(new THREE.CylinderGeometry(r * 0.28, r, L * 0.25, 6), 0xf1c58f, 0.65, 0.9);
        peca(new THREE.ConeGeometry(r * 0.28, L * 0.1, 6), 0x3a3550, 0.9, 1);
        return g;
      },
    }),
  },
  {
    id: 'chifreDeCenoura', vaga: 'chifre', emoji: '🥕', name: 'Chifre de cenoura', preco: 140,
    montar: () => ({
      chifre({ length, radius }) {
        // Cenoura laranja com as ranhuras em volta e o tufo de folhas na
        // base, saindo da testa.
        const g = new THREE.Group();
        const R = radius * 1.25;
        g.add(new THREE.Mesh(new THREE.ConeGeometry(R, length, 9), mat(0xff8a1f)));
        const ranhura = mat(0xe0650a);
        for (let i = 0; i < 4; i++) {
          const h = 0.18 + i * 0.17;
          const anelzinho = new THREE.Mesh(new THREE.TorusGeometry(R * (1 - h), radius * 0.07, 4, 14), ranhura);
          anelzinho.rotation.set(Math.PI / 2 + (i % 2 ? 0.12 : -0.12), 0, 0);
          anelzinho.position.y = -length / 2 + h * length;
          g.add(anelzinho);
        }
        const verde = mat(0x4caf50);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const folha = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.3, length * 0.4, 4), verde);
          folha.scale.z = 0.4;
          folha.position.set(Math.cos(a) * R * 0.9, -length / 2 + length * 0.12, Math.sin(a) * R * 0.9);
          folha.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0);
          g.add(folha);
        }
        return g;
      },
    }),
  },
  {
    id: 'chifreDeVela', vaga: 'chifre', emoji: '🕯️', name: 'Chifre de vela de aniversário', preco: 190,
    montar: () => ({
      chifre({ length, radius }) {
        // Vela de bolo listrada em espiral, com o pavio e a chaminha
        // tremendo na ponta. A chama acende sozinha, sem luz da pista.
        const g = new THREE.Group();
        const alta = length * 0.72;
        const vela = coneEspiral(alta, radius * 0.85, [0xfff4f8, 0xff7fb0], { voltas: 3, topo: radius * 0.75 });
        vela.position.y = -length / 2 + alta / 2;
        g.add(vela);
        const topo = -length / 2 + alta;
        const pavio = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, length * 0.06, 4), mat(0x3a3550));
        pavio.position.y = topo + length * 0.03;
        g.add(pavio);
        const chama = new THREE.Group();
        chama.position.y = topo + length * 0.05;
        const fora = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa21a }));
        fora.scale.set(1, 2, 1);
        fora.position.y = radius * 0.85;
        const dentro = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff4b0 }));
        dentro.scale.set(1, 1.8, 1);
        dentro.position.set(0, radius * 0.7, radius * 0.2);
        fora.userData.ownGlow = dentro.userData.ownGlow = true;
        chama.add(fora, dentro);
        g.add(chama);
        g.userData.animar = (tempo) => {
          chama.scale.y = 1 + Math.sin(tempo * 11) * 0.08 + Math.sin(tempo * 17) * 0.05;
          chama.rotation.z = Math.sin(tempo * 7) * 0.12;
        };
        return g;
      },
    }),
  },
  {
    id: 'chifreDeRaio', vaga: 'chifre', emoji: '⚡', name: 'Chifre de raio', preco: 250,
    montar: () => ({
      chifre({ length, radius }) {
        // Um raio amarelo em zigue-zague, aceso, com a ponta para cima.
        const r = radius;
        const s = new THREE.Shape();
        const pts = [[-1.1, -0.5], [1.1, -0.5], [0.55, -0.08], [1.3, -0.08], [-0.15, 0.55], [0.15, 0.08], [-0.65, 0.08]];
        pts.forEach(([x, y], i) => (i ? s.lineTo(x * r, y * length) : s.moveTo(x * r, y * length)));
        const geo = new THREE.ExtrudeGeometry(s, {
          depth: r * 0.7, bevelEnabled: true, bevelThickness: r * 0.15, bevelSize: r * 0.12, bevelSegments: 1,
        });
        geo.translate(0, 0, -r * 0.35);
        const raio = new THREE.Mesh(geo, mat(0xffd23d, { emissive: 0xff9f00, emissiveIntensity: 0.6 }));
        // Meio de lado: assim a câmera de trás e a de lado veem o zigue-zague.
        raio.rotation.y = 0.5;
        return raio;
      },
    }),
  },
  {
    id: 'chifreDeCacto', vaga: 'chifre', emoji: '🌵', name: 'Chifre de cacto', preco: 170,
    montar: () => ({
      chifre({ length, radius }) {
        // Cacto verde de gomos, com dois bracinhos e uma flor rosa no alto.
        const g = new THREE.Group();
        const verde = mat(0x7bd66f);
        const R = radius * 0.85;
        const alto = length * 0.85;
        const tronco = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.1, alto, 8), verde);
        tronco.position.y = -length / 2 + alto / 2;
        const cume = new THREE.Mesh(new THREE.SphereGeometry(R, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), verde);
        cume.position.y = -length / 2 + alto;
        g.add(tronco, cume);
        for (const [lado, h, tam] of [[1, 0.3, 1], [-1, 0.48, 0.8]]) {
          const braco = new THREE.Group();
          braco.position.set(lado * R * 0.9, -length / 2 + h * length, 0);
          const sai = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.45, R * 0.45, R * 0.9, 7), verde);
          sai.rotation.z = Math.PI / 2;
          sai.position.x = lado * R * 0.45;
          const sobe = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.45, R * 0.45, length * 0.2 * tam, 7), verde);
          sobe.position.set(lado * R * 0.9, length * 0.1 * tam, 0);
          const ponta = new THREE.Mesh(new THREE.SphereGeometry(R * 0.45, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), verde);
          ponta.position.set(lado * R * 0.9, length * 0.2 * tam, 0);
          braco.add(sai, sobe, ponta);
          g.add(braco);
        }
        const espinho = mat(0xfff4d6);
        const ponto = new THREE.OctahedronGeometry(radius * 0.08, 0);
        for (let i = 0; i < 12; i++) {
          const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.5;
          const e = new THREE.Mesh(ponto, espinho);
          e.position.set(Math.cos(a) * R * 1.03, -length / 2 + (0.2 + (i % 6) * 0.11) * length, Math.sin(a) * R * 1.03);
          g.add(e);
        }
        const flor = florzinha(0xff6fa6, 0xffd166, radius * 13);
        flor.rotation.x = -Math.PI / 2;
        flor.position.y = -length / 2 + alto + R * 0.9;
        g.add(flor);
        return g;
      },
    }),
  },
  {
    id: 'chifreCamaleao', vaga: 'chifre', emoji: '🦎', name: 'Chifre camaleão', preco: 300,
    montar: () => ({
      chifre({ length, radius }) {
        // Seis gomos empilhados, cada um um pouco atrás do de baixo na roda
        // das cores: o arco-íris sobe devagar pelo chifre (ver camaleao.js).
        const g = new THREE.Group();
        const N = 6;
        const R = radius * 1.12;
        for (let i = 0; i < N; i++) {
          const h0 = i / N, h1 = (i + 1) / N;
          const geo = i === N - 1
            ? new THREE.ConeGeometry(R * (1 - h0), length / N, 12)
            : new THREE.CylinderGeometry(R * (1 - h1), R * (1 - h0), length / N, 12);
          const gomo = new THREE.Mesh(geo, materialCamaleao());
          gomo.position.y = -length / 2 + ((h0 + h1) / 2) * length;
          gomo.userData.fase = -i * 0.05;
          g.add(gomo);
        }
        g.userData.animar = animarCamaleao(g, (o) => o.userData.fase);
        return g;
      },
    }),
  },

  // --- Leva 4: chapéus -----------------------------------------------------
  // Todos assentados de lado, como a cartola (posição e giro de CHAPEU_DE_LADO):
  // o chifre fica livre, e o enfeite da frente do chapéu (flor, estrela,
  // borla) vai em +z, a nuca, que é o lado que a câmera da corrida vê.
  {
    id: 'chapeuDePalha', vaga: 'cabeca', emoji: '👒', name: 'Chapéu de palha', preco: 150,
    montar() {
      const g = chapeuDeLado();
      const palha = mat(0xf2cf7a);
      const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 22), palha);
      const beira = anel(0.265, 0.014, 0xd9a94a);
      const copa = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), palha);
      copa.scale.y = 0.95;
      const fita = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.127, 0.045, 16), mat(0xff8fc6));
      fita.position.y = 0.03;
      const flor = florzinha(0xffffff, 0xffd166, 1.1);
      flor.position.set(0.05, 0.035, 0.125);
      // As duas pontas da fita caindo atrás, por cima da aba.
      for (const lado of [-1, 1]) {
        const ponta = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.13), mat(0xff8fc6));
        ponta.position.set(lado * 0.03, 0.02, 0.19);
        ponta.rotation.set(-0.25, lado * 0.25, 0);
        g.add(ponta);
      }
      g.add(aba, beira, copa, fita, flor);
      return { cabeca: g };
    },
  },
  {
    id: 'bone', vaga: 'cabeca', emoji: '🧢', name: 'Boné', preco: 120,
    montar() {
      // De aba virada para trás, que é o jeito de criança — e a aba fica à
      // vista da câmera da corrida.
      const g = chapeuDeLado();
      const azul = mat(0x4fb3ff);
      const copa = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), azul);
      const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 18, 1, false, -Math.PI / 2, Math.PI), mat(0x2f8fe0));
      aba.position.y = 0.006;
      aba.scale.z = 1.15;
      const botao = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(0xff5d6c));
      botao.position.y = 0.135;
      const estrela = estrelaGorda(0.045, 0xffd166);
      estrela.position.set(0, 0.07, -0.12);
      estrela.rotation.set(-0.5, Math.PI, 0);
      g.add(copa, aba, botao, estrela);
      return { cabeca: g };
    },
  },
  {
    id: 'chapeuDeCauboi', vaga: 'cabeca', emoji: '🤠', name: 'Chapéu de caubói', preco: 200,
    montar() {
      const g = chapeuDeLado();
      const couro = mat(0xb5713a);
      // A aba sobe nos lados: um perfil girado (Lathe) e achatado na frente
      // e atrás, que é o que faz ler "caubói" e não "cartola baixa".
      const perfil = [
        new THREE.Vector2(0.09, 0), new THREE.Vector2(0.17, 0.004), new THREE.Vector2(0.23, 0.025),
        new THREE.Vector2(0.27, 0.07), new THREE.Vector2(0.275, 0.085),
      ];
      const aba = new THREE.Mesh(new THREE.LatheGeometry(perfil, 22), mat(0xb5713a, { side: THREE.DoubleSide }));
      aba.scale.z = 0.78;
      const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.16, 14), couro);
      copa.position.y = 0.08;
      // O vinco no alto da copa.
      const vinco = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.16), mat(0x8f552a));
      vinco.position.y = 0.155;
      const faixa = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.12, 0.035, 14), mat(0x5a3418));
      faixa.position.y = 0.035;
      const estrela = estrelaGorda(0.04, 0xffd166);
      estrela.position.set(0, 0.04, 0.12);
      g.add(aba, copa, vinco, faixa, estrela);
      return { cabeca: g };
    },
  },
  {
    id: 'capelo', vaga: 'cabeca', emoji: '🎓', name: 'Capelo de formatura', preco: 180,
    montar() {
      const g = chapeuDeLado();
      const preto = mat(0x2a2438);
      const touca = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.09, 16), preto);
      touca.position.y = 0.035;
      const placa = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.32), preto);
      placa.position.y = 0.09;
      placa.rotation.y = Math.PI / 4;
      const ouro = mat(0xffc53d, { emissive: 0x3a2500 });
      const botao = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), ouro);
      botao.position.y = 0.105;
      // O cordão vai do botão até a quina de trás e a borla cai dali.
      const cordao = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 5), ouro);
      cordao.position.set(0, 0.105, 0.11);
      cordao.rotation.x = Math.PI / 2;
      const borla = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 8), ouro);
      borla.position.set(0, 0.05, 0.225);
      g.add(touca, placa, botao, cordao, borla);
      return { cabeca: g };
    },
  },
  {
    id: 'gorroDeLa', vaga: 'cabeca', emoji: '🧶', name: 'Gorro de lã', preco: 130,
    montar() {
      const g = chapeuDeLado();
      const copa = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8c5fe6));
      copa.scale.y = 1.2;
      const listra = anel(0.122, 0.018, 0xff8fc6, 0.09);
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.065, 18), mat(0xff8fc6));
      barra.position.y = 0.025;
      // O canelado da barra: uns gomos em volta.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const gomo = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.012), mat(0xe8679f));
        gomo.position.set(Math.sin(a) * 0.152, 0.025, Math.cos(a) * 0.152);
        g.add(gomo);
      }
      const pompom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 1), mat(0xfff0f8));
      pompom.position.y = 0.19;
      g.add(copa, listra, barra, pompom);
      return { cabeca: g };
    },
  },
  {
    id: 'chapeuDeCogumelo', vaga: 'cabeca', emoji: '🍄', name: 'Chapéu de cogumelo', preco: 170,
    montar() {
      const g = chapeuDeLado();
      const raio = 0.2;
      const copa = new THREE.Mesh(new THREE.SphereGeometry(raio, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe5304a));
      copa.scale.y = 0.7;
      copa.position.y = 0.01;
      const lamelas = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.98, 0.1, 0.03, 18), mat(0xfff3d6));
      lamelas.position.y = 0.0;
      g.add(copa, lamelas);
      // As bolinhas brancas, achatadas sobre o chapéu.
      const pintas = [[0, 0.25], [1.1, 0.7], [2.3, 0.55], [3.4, 0.75], [4.4, 0.5], [5.5, 0.7], [0.6, 1.15], [3, 1.2]];
      for (const [giro, alt] of pintas) {
        const normal = new THREE.Vector3(Math.sin(giro) * Math.sin(alt), Math.cos(alt), Math.cos(giro) * Math.sin(alt));
        const pinta = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(0xffffff));
        pinta.scale.set(1, 0.35, 1);
        pinta.position.set(normal.x * raio, normal.y * raio * 0.7 + 0.01, normal.z * raio);
        pinta.lookAt(pinta.position.clone().add(normal));
        pinta.rotateX(Math.PI / 2);
        g.add(pinta);
      }
      return { cabeca: g };
    },
  },

  // --- Leva 4: óculos ------------------------------------------------------
  {
    id: 'oculosDeNatacao', vaga: 'rosto', emoji: '🥽', name: 'Óculos de natação', preco: 130,
    montar: () => ({ cabeca: oculosDeNatacao(0xff5fa2, 0x4fc9ff) }),
  },
  {
    id: 'oculosDeLeitura', vaga: 'rosto', emoji: '👓', name: 'Óculos de leitura', preco: 110,
    montar: () => ({ cabeca: oculos({ lente: 0xdff3ff, aro: 0xd9a020, formato: 'leitura', opacidade: 0.4 }) }),
  },
  {
    id: 'oculosDeEstrela', vaga: 'rosto', emoji: '🤩', name: 'Óculos de estrela', preco: 190,
    montar: () => ({ cabeca: oculos({ lente: 0xffd23d, aro: 0xff5fa2, formato: 'estrela' }) }),
  },
  {
    id: 'visorFuturista', vaga: 'rosto', emoji: '🤖', name: 'Óculos futurista', preco: 260, vista: [-0.5, 0.25, -1],
    montar: () => ({ cabeca: visor(0x3fe0ff, 0xdfe6f5, 0xff5fd2) }),
  },
  {
    id: 'monoculo', vaga: 'rosto', emoji: '🧐', name: 'Monóculo', preco: 150, vista: [-1, 0.2, -0.6],
    montar: () => ({ cabeca: monoculo() }),
  },

  // --- Leva 5: rosto -------------------------------------------------------
  // Os brincos penduram embaixo da orelha (como os de cereja); o bigode, o
  // nariz e o chiclete ficam na ponta do focinho, que é onde createUnicorn
  // põe as narinas: (±0,04, -0,1, -0,482) na cabeça.
  {
    id: 'brincosDeArgola', vaga: 'rosto', emoji: '💍', name: 'Brincos de argola', preco: 100, vista: [-1, 0.25, -0.15],
    montar() {
      const ouro = () => mat(0xffc53d, { emissive: 0x3a2500 });
      const pecas = [];
      for (const lado of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(lado * 0.345, 0.12, 0.06);
        g.rotation.z = lado * 0.12;   // a argola abre um pouco para fora, longe da bochecha
        // A argola grande, de pé e olhando para o lado, com uma bolinha
        // brilhante embaixo para pegar luz.
        const argola = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 24), ouro());
        argola.rotation.y = Math.PI / 2;
        argola.position.y = -0.085;
        const conta = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(0xff5fa2, { emissive: 0x4a0f2a }));
        conta.position.y = -0.17;
        g.add(argola, conta);
        pecas.push(g);
      }
      return { cabeca: pecas };
    },
  },
  {
    id: 'brincosDeCoracao', vaga: 'rosto', emoji: '💕', name: 'Brincos de coração', preco: 120, vista: [-1, 0.25, -0.15],
    montar() {
      const pecas = [];
      for (const lado of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(lado * 0.3, 0.14, 0.06);
        const ouro = mat(0xffc53d, { emissive: 0x3a2500 });
        const gancho = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 5, 10), ouro);
        gancho.rotation.y = Math.PI / 2;
        // A correntinha: três elos até o coração.
        for (let i = 1; i <= 3; i++) {
          const elo = new THREE.Mesh(new THREE.SphereGeometry(0.009, 5, 4), ouro);
          elo.position.y = -0.02 - i * 0.022;
          g.add(elo);
        }
        // O coração de lado, olhando para fora, de ponta para baixo.
        const forma = new THREE.Shape();
        forma.moveTo(0, -0.06);
        forma.bezierCurveTo(-0.015, -0.035, -0.07, -0.015, -0.065, 0.02);
        forma.bezierCurveTo(-0.06, 0.055, -0.015, 0.06, 0, 0.032);
        forma.bezierCurveTo(0.015, 0.06, 0.06, 0.055, 0.065, 0.02);
        forma.bezierCurveTo(0.07, -0.015, 0.015, -0.035, 0, -0.06);
        const geo = new THREE.ExtrudeGeometry(forma, {
          depth: 0.018, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8,
        });
        geo.translate(0, 0, -0.009);
        const coracao = new THREE.Mesh(geo, mat(0xff4f9a, { emissive: 0x4a0f2a }));
        coracao.rotation.y = lado * Math.PI / 2;
        coracao.position.y = -0.14;
        g.add(gancho, coracao);
        pecas.push(g);
      }
      return { cabeca: pecas };
    },
  },
  {
    id: 'bigode', vaga: 'rosto', emoji: '🥸', name: 'Bigode', preco: 110, vista: [-0.4, 0.15, -1],
    montar() {
      // Bigode de cavalheiro: dois rolos que saem do meio, embaixo das
      // narinas, e enrolam para cima nas pontas.
      const g = new THREE.Group();
      g.position.set(0, -0.132, -0.493);
      const pelo = mat(0x5a3418);
      for (const lado of [-1, 1]) {
        const curva = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, -0.01),
          new THREE.Vector3(lado * 0.07, -0.012, 0.0),
          new THREE.Vector3(lado * 0.13, 0.0, 0.035),
          new THREE.Vector3(lado * 0.165, 0.04, 0.06),
          new THREE.Vector3(lado * 0.145, 0.065, 0.065),
        ]);
        const geo = new THREE.TubeGeometry(curva, 20, 0.03, 8);
        // Grosso no meio e fino na ponta: afina cada anel do tubo conforme
        // ele avança pela curva.
        const pos = geo.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          const anel = Math.floor(i / 9) / 20;
          const centro = curva.getPoint(anel);
          v.fromBufferAttribute(pos, i).sub(centro).multiplyScalar(1 - anel * 0.75).add(centro);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        geo.computeVertexNormals();
        g.add(new THREE.Mesh(geo, pelo));
      }
      const meio = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), pelo);
      meio.scale.set(1.3, 0.9, 0.8);
      meio.position.z = -0.01;
      g.add(meio);
      return { cabeca: g };
    },
  },
  {
    id: 'narizDePalhaco', vaga: 'rosto', emoji: '🤡', name: 'Nariz de palhaço', preco: 90, vista: [-0.4, 0.2, -1],
    montar() {
      // A bolinha vermelha brilhante, por cima das narinas.
      const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), mat(0xe5203a, { emissive: 0x3a0008 }));
      nariz.position.set(0, -0.08, -0.52);
      const brilho = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat(0xffffff, { emissive: 0x999999 }));
      brilho.scale.z = 0.4;
      brilho.position.set(-0.025, 0.03, -0.055);
      nariz.add(brilho);
      return { cabeca: nariz };
    },
  },
  {
    id: 'bochechasCoradas', vaga: 'rosto', emoji: '😊', name: 'Bochechas coradas', preco: 80, vista: [-1, 0.2, -0.5],
    montar() {
      // Duas manchas rosadas na bochecha, embaixo de cada olho, com três
      // faísquinhas de purpurina por cima.
      const pecas = [];
      for (const lado of [-1, 1]) {
        const ponto = new THREE.Vector3(lado * 0.25, -0.07, -0.21);
        const fora = ponto.clone().normalize();
        const g = new THREE.Group();
        g.position.copy(fora).multiplyScalar(0.338);
        g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fora);
        const mancha = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18),
          mat(0xff7fb0, { transparent: true, opacity: 0.75, depthWrite: false }));
        mancha.scale.set(1.3, 0.85, 1);
        g.add(mancha);
        [[-0.05, 0.045, 0.022], [0.06, 0.03, 0.016], [0.02, -0.05, 0.013]].forEach(([x, y, r]) => {
          const f = estrelaGorda(r, 0xfff1a8);
          f.position.set(x, y, 0.008);
          g.add(f);
        });
        pecas.push(g);
      }
      return { cabeca: pecas };
    },
  },
  {
    id: 'bolaDeChiclete', vaga: 'rosto', emoji: '🫧', name: 'Bola de chiclete', preco: 150, vista: [-0.6, 0.15, -1],
    montar() {
      // Uma bola de chiclete rosa saindo da boca, embaixo do focinho, com o
      // brilho de bala de goma.
      const g = new THREE.Group();
      g.position.set(0, -0.17, -0.52);
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14),
        mat(0xff8fc6, { emissive: 0x4a1030, transparent: true, opacity: 0.9 }));
      bola.position.z = -0.085;
      const brilho = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(0xffffff, { emissive: 0xaaaaaa }));
      brilho.scale.set(1, 1.4, 0.4);
      brilho.position.set(-0.05, 0.06, -0.1);
      bola.add(brilho);
      // O "bico" que liga a bola à boca.
      const bico = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.05, 10), mat(0xff8fc6));
      bico.rotation.x = Math.PI / 2;
      bico.position.z = 0.0;
      g.add(bola, bico);
      return { cabeca: g };
    },
  },

  // --- Leva 6: pescoço -----------------------------------------------------
  // O que cai no peito fica em volta de FRENTE_DO_PESCOCO e um tico à
  // frente da superfície (o peito está em z ≈ -0,88 entre y 1,05 e 1,25).
  {
    id: 'gravata', vaga: 'pescoco', emoji: '👔', name: 'Gravata', preco: 130, vista: [-0.35, 0.15, -1],
    montar() {
      const pescoco = noPescoco();
      pescoco.add(anel(0.275, 0.022, 0xffffff, -0.05));
      const azul = mat(0x2f6fe8);
      // As pontas do colarinho, abrindo de cada lado do nó.
      const pecas = [pescoco];
      for (const lado of [-1, 1]) {
        const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 3), mat(0xffffff));
        ponta.scale.z = 0.35;
        ponta.position.set(lado * 0.06, 1.285, -0.85);
        ponta.rotation.set(0.25, 0, lado * 2.6);
        pecas.push(ponta);
      }
      const no = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.028, 0.06, 4), azul);
      no.rotation.y = Math.PI / 4;
      no.scale.z = 0.6;
      no.position.set(0, 1.29, -0.865);
      // A lâmina: um losango comprido, largo embaixo, com bolinhas amarelas.
      const forma = new THREE.Shape();
      forma.moveTo(0, 0);
      forma.lineTo(0.035, -0.02);
      forma.lineTo(0.06, -0.21);
      forma.lineTo(0, -0.27);
      forma.lineTo(-0.06, -0.21);
      forma.lineTo(-0.035, -0.02);
      forma.closePath();
      const lamina = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, {
        depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1,
      }), azul);
      lamina.position.set(0, 1.265, -0.89);
      lamina.rotation.set(Math.PI + 0.12, 0, 0);
      lamina.scale.y = -1;
      for (const [x, y] of [[0, -0.07], [-0.025, -0.13], [0.025, -0.13], [0, -0.19], [-0.03, -0.215], [0.03, -0.215]]) {
        const bolinha = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), mat(0xffd23d));
        bolinha.scale.z = 0.4;
        bolinha.position.set(x, y, 0.024);
        lamina.add(bolinha);
      }
      pecas.push(no, lamina);
      return { torso: pecas };
    },
  },
  {
    id: 'camera', vaga: 'pescoco', emoji: '📷', name: 'Câmera fotográfica', preco: 210, vista: [-0.5, 0.2, -1],
    montar() {
      // Unicórnio turista: a câmera pendurada na alça, de lente para a frente.
      const pescoco = noPescoco();
      pescoco.add(anel(0.278, 0.02, 0x8f552a, -0.04));
      const g = new THREE.Group();
      g.position.set(0, 1.08, -0.95);
      g.rotation.x = 0.12;
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.09), mat(0x3d3a52));
      const faixa = new THREE.Mesh(new THREE.BoxGeometry(0.224, 0.05, 0.094), mat(0xff8fc6));
      faixa.position.y = -0.02;
      const topo = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.06), mat(0x3d3a52));
      topo.position.set(-0.03, 0.085, 0);
      const botao = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 8), mat(0xff4f5e));
      botao.position.set(0.07, 0.08, 0);
      const flash = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.022, 0.01), mat(0xffffff, { emissive: 0x777777 }));
      flash.position.set(0.075, 0.04, -0.048);
      const geoLente = new THREE.CylinderGeometry(0.048, 0.055, 0.07, 18);
      geoLente.rotateX(Math.PI / 2);
      const lente = new THREE.Mesh(geoLente, mat(0x2a2438));
      lente.position.z = -0.075;
      const geoVidro = new THREE.CylinderGeometry(0.036, 0.036, 0.01, 18);
      geoVidro.rotateX(Math.PI / 2);
      const vidro = new THREE.Mesh(geoVidro, mat(0x4fb3ff, { emissive: 0x10306a }));
      vidro.position.z = -0.111;
      const reflexo = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), mat(0xffffff, { emissive: 0xaaaaaa }));
      reflexo.position.set(-0.013, 0.013, -0.117);
      g.add(corpo, faixa, topo, botao, flash, lente, vidro, reflexo);
      const pecas = [pescoco, g];
      for (const lado of [-1, 1]) {
        pecas.push(fitaEntre(new THREE.Vector3(lado * 0.17, 1.33, -0.74), new THREE.Vector3(lado * 0.115, 1.13, -0.95), 0.035, 0x8f552a));
      }
      return { torso: pecas };
    },
  },
  {
    id: 'golaDePalhaco', vaga: 'pescoco', emoji: '🎪', name: 'Gola de palhaço', preco: 160, vista: [-0.4, 0.35, -1],
    montar() {
      // O rufo: uma roda de gomos franzidos, alternando branco e rosa, e dois
      // pompons na frente. Combina com o nariz de palhaço.
      const pescoco = noPescoco();
      // Gomos finos e largos, encostados uns nos outros: separados, liam
      // como colar de contas.
      const n = 34;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const gomo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 6), mat(i % 2 ? 0xff8fc6 : 0xffffff));
        gomo.scale.set(0.42, 1.05, 1.6);
        gomo.position.set(Math.sin(a) * 0.335, -0.07, Math.cos(a) * 0.335);
        gomo.rotation.y = a;
        pescoco.add(gomo);
      }
      const pecas = [pescoco];
      [[0x4fb3ff, 1.27], [0xffd23d, 1.17]].forEach(([cor, y]) => {
        const pompom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.04, 1), mat(cor));
        pompom.position.set(0, y, -0.89 - (1.27 - y) * 0.2);
        pecas.push(pompom);
      });
      return { torso: pecas };
    },
  },
  {
    id: 'colarDaChave', vaga: 'pescoco', emoji: '🔑', name: 'Colar da chave mágica', preco: 230, vista: [-0.35, 0.15, -1],
    montar() {
      // A chave mágica das fases, pequenininha, num cordão de ouro — com a
      // pedra rosa que brilha, como a da pista. (O halo da pista, aqui,
      // virava um disco branco cobrindo o peito.)
      const pescoco = noPescoco();
      pescoco.add(anel(0.275, 0.012, 0xffc53d, -0.03));
      const ouro = mat(0xffc53d, { emissive: 0x4a3000 });
      const g = new THREE.Group();
      g.position.set(0, 1.1, -0.91);
      g.rotation.set(0.12, 0, 0.18);
      const argola = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 5, 10), ouro);
      argola.rotation.y = Math.PI / 2;
      argola.position.y = 0.12;
      const cabeca = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 18), ouro);
      cabeca.position.y = 0.065;
      const pedra = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), mat(0xff4f9a, { emissive: 0x6a1040 }));
      pedra.position.y = 0.065;
      const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 6), ouro);
      haste.position.y = -0.05;
      g.add(argola, cabeca, pedra, haste);
      for (const y of [-0.08, -0.115]) {
        const dente = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.016), ouro);
        dente.position.set(0.025, y, 0);
        g.add(dente);
      }
      g.scale.setScalar(1.35);
      return { torso: [pescoco, g] };
    },
  },
  {
    id: 'colarHavaiano', vaga: 'pescoco', emoji: '🌺', name: 'Colar havaiano', preco: 140, vista: [-0.35, 0.4, -1],
    montar() {
      // Uma roda de flores bem cheia, caindo mais na frente que atrás.
      const pescoco = noPescoco();
      const cores = [0xff5fa2, 0xffd23d, 0xffffff, 0xc39bff, 0xff8a5c];
      const n = 18;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const flor = florzinha(cores[i % cores.length], 0xffd166, 1.5);
        flor.position.set(Math.sin(a) * 0.3, -0.06 - Math.max(0, -Math.cos(a)) * 0.07, Math.cos(a) * 0.3);
        flor.rotation.y = a;
        pescoco.add(flor);
        const folha = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), mat(0x3f9f4a));
        folha.scale.set(0.5, 0.35, 1.3);
        const b = a + Math.PI / n;
        folha.position.set(Math.sin(b) * 0.29, -0.075 - Math.max(0, -Math.cos(b)) * 0.07, Math.cos(b) * 0.29);
        folha.rotation.y = b + Math.PI / 2;
        pescoco.add(folha);
      }
      return { torso: pescoco };
    },
  },

  // --- Natal ---------------------------------------------------------------
  // `natal` junta estes numa seção própria na tela dos enfeites.
  // --- Conjunto gatinho ------------------------------------------------------
  // Combina com a cauda de gatinho: o mesmo laranja tigrado, o rosa do laço
  // e o sininho dourado. Cada peça mora numa vaga diferente, então dá para
  // vestir o gatinho inteiro de uma vez.
  {
    id: 'orelhasDeGatinho', vaga: 'cabeca', emoji: '😺', name: 'Orelhas de gatinho', preco: 160,
    vista: [-0.25, 0.2, -1],
    montar() {
      // Tiara de orelhas: o arco rosa passa por cima da cabeça, atrás do
      // chifre, e as orelhas de gato **tomam o lugar** das do unicórnio
      // (`orelha`, ver vestirEnfeites). Por cima das dele seriam quatro
      // orelhas e um chifre — cinco pontas saindo da mesma cabeça.
      const arco = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.026, 6, 24, Math.PI), mat(0xff5d8f));
      arco.position.set(0, 0.02, 0.05);
      arco.rotation.x = -0.12;
      return { cabeca: arco, orelha: orelhaDeGatinho };
    },
  },
  {
    id: 'bigodesDeGatinho', vaga: 'rosto', emoji: '😽', name: 'Bigodes e nariz de gatinho', preco: 110,
    vista: [-0.4, 0.15, -1],
    montar() {
      // O narizinho rosa de triângulo na ponta do focinho, as duas
      // almofadinhas brancas de onde saem os bigodes, e três fios de cada
      // lado abrindo em leque — passam da silhueta da cabeça, então se vê
      // de trás, na corrida.
      const g = new THREE.Group();
      g.position.set(0, -0.06, -0.49);
      const s = new THREE.Shape();
      s.moveTo(0, -0.045);
      s.quadraticCurveTo(-0.012, -0.04, -0.05, 0.012);
      s.quadraticCurveTo(-0.056, 0.03, -0.035, 0.03);
      s.lineTo(0.035, 0.03);
      s.quadraticCurveTo(0.056, 0.03, 0.05, 0.012);
      s.quadraticCurveTo(0.012, -0.04, 0, -0.045);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.03, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6,
      });
      geo.translate(0, 0, -0.03);
      const nariz = new THREE.Mesh(geo, mat(0xff7fb0, { emissive: 0x3a0820 }));
      nariz.rotation.x = -0.45;   // deitado sobre o focinho, olhando para a frente
      const brilho = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), mat(0xffffff, { emissive: 0x999999 }));
      brilho.scale.z = 0.4;
      brilho.position.set(-0.02, 0.014, -0.046);
      nariz.add(brilho);
      g.add(nariz);
      const branco = mat(0xfffaf3);
      const fio = mat(0x45276a);
      for (const lado of [-1, 1]) {
        const almofada = new THREE.Mesh(new THREE.IcosahedronGeometry(0.048, 1), branco);
        almofada.scale.set(1, 0.8, 0.75);
        almofada.position.set(lado * 0.042, -0.07, 0);
        g.add(almofada);
        for (const [sobe, frente] of [[0.05, -0.01], [0, 0], [-0.05, 0.015]]) {
          const curva = new THREE.CatmullRomCurve3([
            new THREE.Vector3(lado * 0.07, -0.065 + sobe * 0.2, 0.01),
            new THREE.Vector3(lado * 0.19, -0.06 + sobe * 0.8, 0.05 + frente),
            new THREE.Vector3(lado * 0.31, -0.07 + sobe * 1.5, 0.1 + frente * 2),
          ]);
          g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 8, 0.009, 5), fio));
        }
      }
      return { cabeca: g };
    },
  },
  {
    id: 'coleiraDeGatinho', vaga: 'pescoco', emoji: '🐈', name: 'Coleira de gatinho', preco: 140,
    vista: [-0.35, 0.2, -1],
    montar() {
      // Coleira de couro rosa, larga, com bolinhas brancas e a fivela
      // dourada do lado; na frente, o sininho grande e uma plaquinha de
      // peixinho — o que faz ler "gato" e não "colar".
      const pescoco = noPescoco();
      const faixa = anel(0.278, 0.03, 0xff5d8f, -0.03);
      faixa.scale.z = 1.7;      // o toro deitado: z vira a altura da faixa
      pescoco.add(faixa);
      const bolinha = mat(0xffffff);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.26;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), bolinha);
        b.scale.set(1, 1, 0.5);
        b.position.set(Math.cos(a) * 0.308, -0.03, Math.sin(a) * 0.308);
        b.lookAt(b.position.clone().multiplyScalar(2).setY(-0.03));
        pescoco.add(b);
      }
      const ouro = mat(0xffc53d, { emissive: 0x4a3000 });
      const fivela = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.075), ouro);
      fivela.position.set(-0.31, -0.03, 0.02);
      pescoco.add(fivela);
      const sino = sininho(2);
      sino.position.set(0, 1.18, -0.9);
      sino.rotation.x = 0.15;
      const argola = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 5, 10), ouro);
      argola.rotation.y = Math.PI / 2;
      argola.position.set(0, 1.29, -0.87);
      // A plaquinha de peixe, ao lado do sino, pendurada na mesma argola.
      const peixe = new THREE.Shape();
      peixe.moveTo(-0.05, 0);
      peixe.quadraticCurveTo(-0.01, 0.04, 0.03, 0);
      peixe.lineTo(0.06, 0.03);
      peixe.lineTo(0.06, -0.03);
      peixe.lineTo(0.03, 0);
      peixe.quadraticCurveTo(-0.01, -0.04, -0.05, 0);
      const geoPeixe = new THREE.ExtrudeGeometry(peixe, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 });
      geoPeixe.translate(0, 0, -0.005);
      const placa = new THREE.Mesh(geoPeixe, mat(0x7fd4ff, { emissive: 0x0a2a3a }));
      placa.position.set(0.085, 1.2, -0.885);
      placa.rotation.set(0.15, 0, -1.2);
      return { torso: [pescoco, sino, argola, placa] };
    },
  },
  {
    id: 'patasDeGatinho', vaga: 'patas', emoji: '🐾', name: 'Patas de gatinho', preco: 150,
    // A foto é de trás: o que diz "gato" são as almofadinhas rosa.
    vista: [0.45, 0.3, 1],
    montar: () => ({
      perna(L) {
        // Luvinha de pata: branca e fofa, com o punho laranja tigrado, os
        // quatro dedinhos redondos na frente e, atrás (o lado que a câmera
        // da corrida vê), as almofadinhas rosa — a almofada grande e quatro
        // feijõezinhos em cima, como a marca de uma pata.
        const { g, base, altura, raio, solaAlta } = sapato(L, { cor: 0xfffaf3, sola: 0xfff0e6, cano: 1, solaAlta: 0.03 });
        const topo = base + solaAlta + altura;
        // O punho fofo, justo no cano (largo demais, virava rosquinha solta).
        const punho = anel(raio - 0.012, 0.03, 0xffb35c, topo - 0.03);
        punho.scale.z = 1.3;
        g.add(punho, anel(raio + 0.004, 0.011, 0xc8641e, topo - 0.03));
        const creme = mat(0xfffaf3);
        for (let i = 0; i < 4; i++) {
          const a = (i - 1.5) * 0.42;
          const dedo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.042, 1), creme);
          dedo.scale.set(1, 0.85, 1.1);
          dedo.position.set(Math.sin(a) * (raio + 0.012), base + solaAlta + 0.032, -Math.cos(a) * (raio + 0.012) - 0.03);
          g.add(dedo);
        }
        const rosa = mat(0xff8fbf, { emissive: 0x2a0818 });
        const atras = raio + 0.012;
        const almofada = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), rosa);
        almofada.scale.set(1.2, 0.85, 0.45);
        almofada.position.set(0, base + solaAlta + 0.058, atras);
        g.add(almofada);
        for (let i = 0; i < 4; i++) {
          const a = (i - 1.5) * 0.5;
          const feijao = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), rosa);
          feijao.scale.set(0.9, 1.1, 0.5);
          feijao.position.set(Math.sin(a) * 0.075, base + solaAlta + 0.125 + Math.cos(a) * 0.022, atras - 0.006);
          g.add(feijao);
        }
        return g;
      },
    }),
  },
  {
    id: 'gorroDeNatal', vaga: 'cabeca', emoji: '🎅', name: 'Gorro de Papai Noel', preco: 200, natal: true,
    montar() {
      // Inclinado para o lado, como a cartola: o chifre fica livre.
      const g = new THREE.Group();
      g.position.set(-0.15, 0.34, 0.06);
      g.rotation.set(0.15, 0, 0.55);
      const vermelho = mat(0xe5304a);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.16, 0.2, 12), vermelho);
      base.position.y = 0.1;
      // A ponta cai para o lado, mole, como gorro de verdade.
      const dobra = new THREE.Group();
      dobra.position.y = 0.2;
      dobra.rotation.z = 1.0;
      const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 10), vermelho);
      ponta.position.y = 0.09;
      dobra.add(ponta);
      const pompom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), mat(0xffffff));
      pompom.position.y = 0.19;
      dobra.add(pompom);
      const barra = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.045, 7, 18), mat(0xffffff));
      barra.rotation.x = Math.PI / 2;
      g.add(base, dobra, barra);
      return { cabeca: g };
    },
  },
  {
    id: 'chifresDeRena', vaga: 'cabeca', emoji: '🦌', name: 'Chifres de rena', preco: 250, natal: true, vista: [0, 0.15, -1],
    montar() {
      // Atrás das orelhas, abrindo para os lados — e o nariz vermelho na
      // ponta do focinho, que é o que faz ler "rena" e não "galho".
      const g = new THREE.Group();
      const marrom = mat(0x8f552a);
      for (const lado of [-1, 1]) {
        const tronco = new THREE.CatmullRomCurve3([
          new THREE.Vector3(lado * 0.1, 0.26, 0.1),
          new THREE.Vector3(lado * 0.16, 0.42, 0.14),
          new THREE.Vector3(lado * 0.28, 0.56, 0.18),
          new THREE.Vector3(lado * 0.36, 0.66, 0.14),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(tronco, 10, 0.045, 6), marrom));
        for (const [t, dx, dy] of [[0.4, -0.02, 0.13], [0.7, 0.08, 0.1]]) {
          const de = tronco.getPoint(t);
          const galho = new THREE.CatmullRomCurve3([
            de, de.clone().add(new THREE.Vector3(lado * dx * 0.5, dy * 0.6, -0.02)),
            de.clone().add(new THREE.Vector3(lado * dx, dy, -0.04)),
          ]);
          g.add(new THREE.Mesh(new THREE.TubeGeometry(galho, 5, 0.034, 5), marrom));
        }
      }
      const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0xff2a3a, { emissive: 0xaa0010, emissiveIntensity: 0.8 }));
      nariz.position.set(0, -0.07, -0.49);
      g.add(nariz);
      return { cabeca: g };
    },
  },
  {
    id: 'guirlanda', vaga: 'pescoco', emoji: '🎄', name: 'Guirlanda', preco: 180, natal: true, vista: [-0.3, 1, -0.7],
    montar() {
      const g = noPescoco();
      g.add(anel(0.28, 0.06, 0x2f8f4a, -0.03));
      // Folhinhas de pinheiro em volta e as bolinhas coloridas.
      const verde = mat(0x3fae5a);
      const cores = [0xff3b4f, 0xffd166, 0x4fc3ff, 0xff3b4f, 0xffd166, 0xb455ff];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 4), verde);
        f.position.set(Math.cos(a) * 0.31, -0.03, Math.sin(a) * 0.31);
        f.rotation.set(Math.PI / 2, 0, -a + (i % 2 ? 0.5 : -0.5));
        g.add(f);
      }
      cores.forEach((cor, i) => {
        const a = (i / cores.length) * Math.PI * 2 + 0.3;
        const bola = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(cor, { emissive: cor, emissiveIntensity: 0.25 }));
        bola.position.set(Math.cos(a) * 0.33, -0.06, Math.sin(a) * 0.33);
        g.add(bola);
      });
      const fita = laco(0xe5304a, 1.1, { pontas: true });
      fita.position.copy(FRENTE_DO_PESCOCO);
      fita.rotation.set(0.35, Math.PI, 0);
      return { torso: [g, fita] };
    },
  },
  {
    id: 'sininhos', vaga: 'patas', emoji: '🔔', name: 'Sininhos', preco: 150, natal: true,
    montar: () => ({
      perna(L) {
        const g = new THREE.Group();
        g.position.y = acimaDoCasco(L) + 0.02;
        g.add(anel(0.105, 0.024, 0xe5304a));
        // Dois sininhos, um de cada lado, e um atrás (que a câmera vê).
        [[1, 0], [-1, 0], [0, 1]].forEach(([x, z]) => {
          const s = sininho(1.15);
          s.position.set(x * 0.12, -0.045, z * 0.12);
          g.add(s);
        });
        return g;
      },
    }),
  },
  {
    id: 'chifreDeDoce', vaga: 'chifre', emoji: '🍭', name: 'Chifre de bengala doce', preco: 180, natal: true,
    montar: () => ({
      chifre: ({ length, radius }) => coneEspiral(length, radius * 1.15, [0xffffff, 0xe5304a], { voltas: 3 }),
    }),
  },
  {
    id: 'lacoDePresente', vaga: 'cauda', emoji: '🎁', name: 'Laço de presente', preco: 130, natal: true, vista: [0.35, 0.3, 1],
    montar() {
      const g = new THREE.Group();
      // A fita verde enrolada na raiz e o laço vermelho virado para trás.
      g.add(anel(0.17, 0.035, 0x2f9f4a, RAIZ_DA_CAUDA));
      g.add(anel(0.17, 0.035, 0x2f9f4a, RAIZ_DA_CAUDA - 0.09));
      const l = laco(0xe5304a, 1.5);
      l.position.set(0, RAIZ_DA_CAUDA - 0.04, 0.2);
      g.add(l);
      return { cauda: g };
    },
  },

  // --- Asas ---------------------------------------------------------------
  // Não vão por cima: trocam as asas do unicórnio (ver trocarAsas, em
  // unicorn.js). `asa` é no mesmo formato da asa de um personagem
  // (`{ style, colors, scale }`), mais `material` e `brilho` quando precisa.
  // A miniatura olha de trás e de cima, que é como a asa se vê na corrida.
  {
    id: 'asasDeMorcego', vaga: 'asas', emoji: '🦇', name: 'Asas de morcego', preco: 180, halloween: true, vista: [0, 0.8, 1],
    montar: () => ({ asa: { style: 'bat', colors: [0x4a3f66, 0x5c4f7d, 0x3a3150] } }),
  },
  {
    id: 'asasDeBorboleta', vaga: 'asas', emoji: '🦋', name: 'Asas de borboleta', preco: 220, vista: [0, 0.8, 1],
    montar: () => ({ asa: { style: 'butterfly', colors: [0x8f6bff, 0x4cc9f0, 0xff8fd8], scale: 1.25 } }),
  },
  {
    // Nuvem fofinha: o véu branco, maior que a asa de sempre.
    id: 'asasDeNuvem', vaga: 'asas', emoji: '☁️', name: 'Asas de nuvem', preco: 240, vista: [0, 0.8, 1],
    montar: () => ({ asa: { style: 'veil', colors: [0xffffff, 0xf2f6ff, 0xe6eeff], scale: 1.25 } }),
  },
  {
    id: 'asasDeGelo', vaga: 'asas', emoji: '🧊', name: 'Asas de gelo', preco: 260, vista: [0, 0.8, 1],
    montar: () => ({
      asa: {
        style: 'ray', colors: [0xeaf9ff, 0xbfe9ff, 0x9ed8f5, 0xd9f4ff],
        material: { transparent: true, opacity: 0.8 }, brilho: 0.15,
      },
    }),
  },
  {
    id: 'asasDeArcoIris', vaga: 'asas', emoji: '🌈', name: 'Asas de arco-íris', preco: 280, vista: [0, 0.8, 1],
    montar: () => ({
      asa: { style: 'feather', colors: [0xff5d5d, 0xffa94d, 0xffe066, 0x8ce99a, 0x74c0fc, 0xb197fc] },
    }),
  },
  {
    // Lâminas de metal em vez de penas: o raio pontudo, em cinzas.
    id: 'asasDeFerro', vaga: 'asas', emoji: '🛡️', name: 'Asas de ferro', preco: 300, vista: [0, 0.8, 1],
    montar: () => ({
      asa: { style: 'ray', colors: [0xb4bac6, 0x8f95a1, 0xa3a9b5, 0x7d8390, 0x6a707c], scale: 1.05 },
    }),
  },
  {
    // Bala de goma: o véu redondo em listras de doce, uma cor por pena.
    id: 'asasDeDoce', vaga: 'asas', emoji: '🍭', name: 'Asas de doce', preco: 230, vista: [0, 0.8, 1],
    montar: () => ({
      asa: { style: 'veil', colors: [0xff7bac, 0xfff1f6, 0x9ce0ff, 0xfff1f6, 0xffd166], scale: 1.1 },
    }),
  },
  {
    // Penas douradas com uma estrelinha acesa na ponta de cada uma.
    id: 'asasDeEstrela', vaga: 'asas', emoji: '⭐', name: 'Asas de estrela', preco: 290, vista: [0, 0.8, 1],
    montar: () => ({
      asa: { style: 'ray', colors: [0xfff3c4, 0xffe38a, 0xffd84d, 0xfff8dd], brilho: 0.2, ponta: 'estrela' },
    }),
  },
  {
    // Membrana verde de quatro dedos, com uma garrinha em cada ponta.
    id: 'asasDeDragao', vaga: 'asas', emoji: '🐉', name: 'Asas de dragão', preco: 340, vista: [0, 0.8, 1],
    montar: () => ({
      asa: { style: 'dragon', colors: [0x3f9a52, 0x2f7a3a, 0x5cb06a, 0x4f9e5c], ponta: 'garra', scale: 1.1 },
    }),
  },
  {
    // Labaredas no lugar das penas, tremulando, com faíscas (ver fogo.js).
    // As cores aqui só pintam a almofadinha do ombro, em brasa.
    id: 'asasDeFogo', vaga: 'asas', emoji: '🔥', name: 'Asas de fogo', preco: 320, vista: [0, 0.8, 1],
    montar: () => ({
      asa: { style: 'fogo', colors: [0xff7a1f, 0xff9a1f, 0xffb02e], brilho: 0.7, scale: 1.1 },
    }),
  },
  {
    // Quase não se vê: um vidrinho com um brilho de leve, só o contorno.
    id: 'asasInvisiveis', vaga: 'asas', emoji: '🫧', name: 'Asas invisíveis', preco: 350, vista: [0, 0.8, 1],
    montar: () => ({
      asa: {
        style: 'feather', colors: [0xffffff, 0xeaf6ff, 0xf5ecff],
        material: { transparent: true, opacity: 0.22, depthWrite: false }, brilho: 0.4,
      },
    }),
  },
  {
    // Do conjunto camaleão: as penas vão trocando de cor (ver camaleao.js).
    id: 'asasCamaleao', vaga: 'asas', emoji: '🦎', name: 'Asas camaleão', preco: 340, vista: [0, 0.8, 1],
    montar: () => ({ asa: { style: 'feather', colors: [0xffffff], camaleao: true, scale: 1.1 } }),
  },
  // --- Halloween ----------------------------------------------------------
  // `halloween` junta estes numa seção própria na tela dos enfeites (as
  // asas de morcego, lá em cima, também são da turma).
  {
    id: 'chapeuDeBruxa', vaga: 'cabeca', emoji: '🧙', name: 'Chapéu de bruxa', preco: 220, halloween: true,
    montar() {
      // Inclinado para o lado, como a cartola: o chifre fica livre. A ponta
      // comprida dobra no meio e cai para trás, mole.
      const g = new THREE.Group();
      g.position.set(-0.15, 0.34, 0.07);
      g.rotation.set(0.1, 0, 0.5);
      const roxo = mat(0x3d2a66);
      const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.022, 18), roxo);
      const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.135, 0.2, 14), roxo);
      copa.position.y = 0.11;
      const dobra = new THREE.Group();
      dobra.position.y = 0.205;
      dobra.rotation.set(0.75, 0, 0.2);
      const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 12), roxo);
      ponta.position.y = 0.11;
      dobra.add(ponta);
      const faixa = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.134, 0.045, 14), mat(0xff8a1f));
      faixa.position.y = 0.04;
      const fivela = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 4, 4), mat(0xffd166, { emissive: 0x3a2500 }));
      fivela.rotation.z = Math.PI / 4;
      fivela.position.set(0, 0.04, 0.135);
      const estrela = estrelaGorda(0.04, 0xffd166);
      estrela.position.set(0.02, 0.13, 0.09);
      estrela.rotation.x = -0.3;
      g.add(aba, copa, dobra, faixa, fivela, estrela);
      return { cabeca: g };
    },
  },
  {
    id: 'mascaraDeFantasia', vaga: 'rosto', emoji: '🎭', name: 'Máscara de fantasia', preco: 160, halloween: true, vista: [0, 0.15, -1],
    montar: () => ({ cabeca: mascara(0x7b3fd1, 0xffb02e) }),
  },
  {
    id: 'colarDeAboboras', vaga: 'pescoco', emoji: '🎃', name: 'Colar de abóboras', preco: 190, halloween: true, vista: [-0.3, 0.6, -1],
    montar() {
      // Um cipó verde em volta do pescoço com abóboras pequenas penduradas,
      // e a grande na frente, de cara acesa.
      const g = noPescoco();
      g.add(anel(0.28, 0.024, 0x2f7a3a, -0.03));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        const ab = abobora(0.075);
        ab.position.set(Math.cos(a) * 0.32, -0.08, Math.sin(a) * 0.32);
        g.add(ab);
      }
      const grande = abobora(0.15, true);
      grande.position.copy(FRENTE_DO_PESCOCO);
      grande.rotation.set(0.35, Math.PI, 0);
      return { torso: [g, grande] };
    },
  },
  {
    id: 'aranhinhas', vaga: 'patas', emoji: '🕷️', name: 'Aranhinhas', preco: 140, halloween: true,
    montar: () => ({
      perna(L) {
        // Uma pulseira roxa com uma aranhinha agarrada atrás (que é o lado
        // que a câmera da corrida vê).
        const g = new THREE.Group();
        g.position.y = acimaDoCasco(L) + 0.02;
        g.add(anel(0.105, 0.022, 0x8c5fe6));
        const a = aranhinha(1.35);
        a.position.set(0, 0.01, 0.16);
        g.add(a);
        return g;
      },
    }),
  },
  {
    id: 'fantasminha', vaga: 'cauda', emoji: '👻', name: 'Fantasminha na cauda', preco: 170, halloween: true, vista: [0.6, 0.3, 1],
    montar() {
      // Amarrado na raiz do rabo como o balão, flutuando para cima e para
      // trás — de pé no mundo (o grupo do rabo vai inclinado em -0,72) e
      // olhando para trás, para a câmera da corrida.
      const g = new THREE.Group();
      g.add(anel(0.17, 0.025, 0x8c5fe6, RAIZ_DA_CAUDA));
      const no = new THREE.Vector3(0.05, RAIZ_DA_CAUDA, 0.18);
      const onde = new THREE.Vector3(0.2, 0.5, 0.72);
      const fio = new THREE.CatmullRomCurve3([no, new THREE.Vector3(0.16, 0.14, 0.48), onde.clone().add(new THREE.Vector3(0, -0.2, 0))]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(fio, 12, 0.008, 4), mat(0xffb02e)));
      const f = fantasminha();
      f.position.copy(onde);
      f.rotation.x = 0.72;
      g.add(f);
      return { cauda: g };
    },
  },
  {
    // Bala de milho: base amarela, meio laranja e a ponta branca.
    id: 'chifreDeBala', vaga: 'chifre', emoji: '🍬', name: 'Chifre de bala de milho', preco: 200, halloween: true,
    montar: () => ({
      chifre: ({ length, radius }) => {
        const g = new THREE.Group();
        const raio = radius * 1.15;
        const faixas = [[0, 0.42, 0xffc93a], [0.42, 0.76, 0xff7a1a], [0.76, 1, 0xfffaf0]];
        for (const [de, ate, cor] of faixas) {
          const faixa = new THREE.Mesh(
            new THREE.CylinderGeometry(raio * (1 - ate), raio * (1 - de), (ate - de) * length, 16),
            mat(cor, { emissive: new THREE.Color(cor).multiplyScalar(0.15) }),
          );
          faixa.position.y = -length / 2 + ((de + ate) / 2) * length;
          g.add(faixa);
        }
        return g;
      },
    }),
  },
];

export const ENFEITE = Object.fromEntries(ENFEITES.map((e) => [e.id, e]));

function descartar(objeto) {
  objeto.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    o.material.dispose();
  });
}

// Veste o unicórnio (de createUnicorn) com o que ele está usando:
// `vestindo` é `{ cabeca: 'coroa', rosto: null, pescoco: 'colar' }`. Tira
// antes o que ele vestia, então serve tanto para montar quanto para trocar.
export function vestirEnfeites(unicornio, vestindo = {}) {
  const { head, torso, tail, legs, horn, ears, character } = unicornio.userData;
  // O chifre de verdade volta a aparecer; quem trocar de chifre esconde
  // de novo logo abaixo. O mesmo com as mechas do rabo e as orelhas.
  if (horn) horn.visible = true;
  for (const orelha of ears || []) {
    orelha.visible = true;
    orelha.userData.troca = null;
  }
  if (head) head.userData.animarChifre = null;
  if (tail) {
    for (const mecha of tail.userData.locks || []) mecha.visible = true;
    tail.userData.animarRabo = null;
  }
  for (const peca of unicornio.userData.enfeites || []) {
    peca.parent?.remove(peca);
    descartar(peca);
  }
  const pecas = [];
  let asa = null;
  for (const vaga of VAGAS) {
    const enfeite = ENFEITE[vestindo?.[vaga]];
    if (!enfeite || enfeite.vaga !== vaga) continue;
    // As caudas trançadas usam as cores da crina de quem veste.
    const montado = enfeite.montar(character);
    const colocar = (peca, alvo) => {
      peca.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      alvo.add(peca);
      pecas.push(peca);
    };
    for (const [onde, alvo] of [['cabeca', head], ['torso', torso], ['cauda', tail]]) {
      for (const peca of [montado[onde] || []].flat()) {
        if (peca.userData.pescoco) abrirSobreACrina(peca);
        colocar(peca, alvo);
      }
    }
    // Chifre: no lugar do de verdade, nas medidas dele, e o de verdade some.
    if (montado.chifre && horn) {
      const lugar = new THREE.Group();
      lugar.position.copy(horn.position);
      lugar.rotation.copy(horn.rotation);
      const { height: length, radius } = horn.geometry.parameters;
      const chifre = montado.chifre({ length, radius });
      lugar.add(chifre);
      colocar(lugar, head);
      // O chifre de fogo tremula (ver animate, em unicorn.js).
      head.userData.animarChifre = chifre.userData.animar || null;
      horn.visible = false;
    }
    // Orelhas: as do enfeite no lugar de cada uma das dele, que somem. A
    // nova fica em `troca`, para mexer junto (ver animateUnicorn).
    if (montado.orelha && ears) {
      for (const orelha of ears) {
        const nova = montado.orelha(orelha.userData.side);
        nova.position.copy(orelha.position);
        nova.rotation.copy(orelha.rotation);
        colocar(nova, head);
        orelha.userData.troca = nova;
        orelha.visible = false;
      }
    }
    // Rabo: a cauda inteira trocada — as mechas de verdade somem e a nova
    // entra no mesmo grupo, herdando o balanço dele.
    if (montado.rabo && tail) {
      for (const mecha of tail.userData.locks || []) mecha.visible = false;
      colocar(montado.rabo, tail);
      tail.userData.animarRabo = montado.rabo.userData.animar || null;
    }
    // Asas: não é peça por cima, é a asa inteira trocada (ver trocarAsas).
    if (montado.asa) asa = montado.asa;
    // Patas: uma peça em cada perna, medida pelo tamanho dela.
    if (montado.perna) {
      for (const perna of legs || []) {
        const joelho = perna.userData.joelho;
        colocar(montado.perna(joelho.userData.L ?? 1), joelho);
      }
    }
  }
  // Troca as asas quando há uma de enfeite — e desfaz quando ela sai.
  if (asa || unicornio.userData.asasTrocadas) {
    trocarAsas(unicornio, asa);
    unicornio.userData.asasTrocadas = !!asa;
  }
  unicornio.userData.enfeites = pecas;
  return pecas;
}

// O enfeite sozinho, para a miniatura da loja: as peças juntas num grupo,
// nas mesmas medidas de quando está no unicórnio (quem desenha centraliza).
export function montarEnfeiteSozinho(id) {
  const g = new THREE.Group();
  const montado = ENFEITE[id].montar();
  for (const peca of [montado.cabeca || [], montado.torso || [], montado.cauda || []].flat()) g.add(peca);
  // As asas, o par aberto.
  if (montado.asa) g.add(parDeAsas(montado.asa));
  // A cauda nova, inclinada como fica no unicórnio (o grupo do rabo vive
  // em -0,72 rad), e já animada num instante qualquer, para a foto não sair
  // com tudo em posição de repouso.
  if (montado.rabo) {
    const rabo = new THREE.Group();
    rabo.rotation.x = -0.72;
    rabo.add(montado.rabo);
    montado.rabo.userData.animar?.(0.6, 0.3);
    g.add(rabo);
  }
  // As orelhas no lugar das da Uni (createUnicorn).
  if (montado.orelha) {
    for (const lado of [-1, 1]) {
      const orelha = montado.orelha(lado);
      orelha.position.set(lado * 0.185, 0.3, 0.03);
      orelha.rotation.set(-0.12, 0, lado * 0.3);
      g.add(orelha);
    }
  }
  // O chifre nas medidas do chifre da Uni.
  if (montado.chifre) g.add(montado.chifre({ length: 0.62, radius: 0.09 }));
  // Das patas, duas pernas lado a lado: uma só ficava parecendo um anel
  // solto, sem dizer onde vai.
  if (montado.perna) {
    for (const x of [-0.16, 0.16]) {
      const peca = montado.perna(1);
      peca.position.x += x;
      g.add(peca);
    }
  }
  return g;
}

export const precoDoEnfeite = (enfeite) => enfeite?.preco || 0;
