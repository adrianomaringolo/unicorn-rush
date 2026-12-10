// Poses paradas do unicórnio, para as figurinhas prateadas (stickers.js).
//
// `posar(unicornio, pose)` deixa o modelo de createUnicorn numa pose e não
// mexe mais: é uma foto, não uma animação. Parte sempre de um quadro de
// `animateUnicorn` (que acerta crina, rabo e asas) e depois dobra pernas,
// cabeça e corpo por cima.
//
// As medidas que importam (ver createUnicorn): a perna nasce num pivô a
// 0,95 do chão, a coxa tem 0,42 até o joelho e a canela com o casco mais
// 0,52. Girar o pivô em +x leva a perna para a **frente** (-z); dobrar o
// joelho em -x leva a canela para trás.
import * as THREE from 'three';
import { animateUnicorn } from './unicorn.js';
import { createAmbience } from './scenery.js';

// Todas as poses, na ordem em que aparecem no código. Cada uma diz como
// o unicórnio fica; `asas` abre as asas (ficam bonitas na foto).
export const POSES = {
  galope: 'Galopando',
  pulo: 'Pulando',
  voo: 'Voando',
  empinada: 'Empinando',
  deitado: 'Deitado na grama',
  sentado: 'Sentado',
  dormindo: 'Dormindo',
  aceno: 'Dando oi',
  reverencia: 'Fazendo reverência',
  coice: 'Dando um coice',
  borboleta: 'Brincando com a borboleta',
  olhando: 'Olhando para trás',
  bola: 'Brincando de bola',
};

// Deixa a perna dobrada por baixo do corpo, como quem deita: a coxa vai
// para a frente e a canela volta, com o casco debaixo da barriga.
function dobrar(perna, coxa, canela) {
  perna.rotation.x = coxa;
  perna.userData.joelho.rotation.x = canela;
}

// Abaixa o corpo inteiro (o torso e os pivôs das pernas) em `quanto`.
function abaixar(u, quanto) {
  const { torso, legs } = u.userData;
  torso.position.y -= quanto;
  for (const perna of legs) perna.position.y -= quanto;
}

// O olho é a esfera em (±0,22; 0,06; -0,2) da cabeça, e o brilho é a
// bolinha logo ao lado: o olho achata num risco e o brilho some.
function fecharOlhos(u) {
  const { head } = u.userData;
  for (const peca of head.children) {
    if (!peca.isMesh || peca.geometry.type !== 'SphereGeometry') continue;
    const p = peca.position;
    if (Math.abs(Math.abs(p.x) - 0.22) > 0.08 || Math.abs(p.z + 0.2) > 0.08 || Math.abs(p.y - 0.06) > 0.08) continue;
    const raio = peca.geometry.parameters.radius;
    if (raio >= 0.05) {
      peca.scale.set(1, 0.18, 1);
      peca.material = peca.material.clone();
      peca.material.color.set(0x45276a);
    } else {
      peca.visible = false;
    }
  }
}

// Três zês roxos, do menor para o maior, subindo em diagonal.
function zzz() {
  const g = new THREE.Group();
  const roxo = new THREE.MeshLambertMaterial({ color: 0x8c5fe6, emissive: 0x2a1850 });
  [0.12, 0.17, 0.23].forEach((t, i) => {
    const z = new THREE.Group();
    const barra = (w, y, giro = 0) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, t * 0.22, t * 0.22), roxo);
      b.position.y = y;
      b.rotation.z = giro;
      z.add(b);
    };
    barra(t, t / 2);
    barra(t, -t / 2);
    barra(t * 1.35, 0, -Math.PI / 4);
    z.position.set(-i * 0.05, i * 0.3, -i * 0.12);
    z.rotation.y = Math.PI / 2;
    g.add(z);
  });
  return g;
}

// As pernas do mesmo lado de uma ponta: 0 e 1 são as da frente, 2 e 3 as
// de trás (ver createUnicorn).
const FRENTE = [0, 1];
const TRAS = [2, 3];

export function posar(u, pose) {
  const { torso, head, legs, tail } = u.userData;
  const parado = () => animateUnicorn(u, 0.4, 0.6, true, false, { asasAbertas: true });
  u.rotation.set(0, 0, 0);
  u.position.set(0, 0, 0);

  switch (pose) {
    case 'galope':
      animateUnicorn(u, 1.35, 2.6, true, false, { asasAbertas: true });
      break;

    case 'pulo':
      animateUnicorn(u, 0.3, 2.6, false, false, { asasAbertas: true });
      u.position.y = 0.5;
      u.rotation.x = 0.18;
      break;

    case 'voo':
      animateUnicorn(u, 0.9, 2.6, false, false, { asasAbertas: true });
      u.position.y = 0.8;
      u.rotation.x = 0.28;
      for (const i of FRENTE) dobrar(legs[i], 0.9, -1.9);
      for (const i of TRAS) dobrar(legs[i], -0.9, -0.2);
      head.rotation.x = -0.2;
      break;

    case 'empinada': {
      parado();
      // O corpo gira em volta das patas de trás: sobe a frente.
      u.rotation.x = 0.62;
      u.position.y = 0.38;
      for (const i of FRENTE) dobrar(legs[i], 1.3, -1.9);
      for (const i of TRAS) dobrar(legs[i], -0.62, 0);
      head.rotation.x = -0.25;
      break;
    }

    case 'deitado':
    case 'dormindo': {
      parado();
      abaixar(u, 0.62);
      for (const i of FRENTE) dobrar(legs[i], 1.45, -2.7);
      for (const i of TRAS) dobrar(legs[i], 1.5, -2.9);
      torso.rotation.set(0, 0, 0);
      if (pose === 'dormindo') {
        // A cabeça baixa, quase encostando nas patas, os olhos fechados
        // (o olho vira um risquinho) e os zzz subindo.
        head.rotation.set(-0.7, 0.3, 0.25);
        fecharOlhos(u);
        const z = zzz();
        z.position.set(0, 1.55, -1.1);
        u.add(z);
      } else {
        head.rotation.set(0, -0.45, 0.08);
      }
      break;
    }

    case 'sentado': {
      parado();
      // A frente fica no alto e a garupa no chão, e as patas de trás
      // esticadas para a frente, como bicho de pelúcia sentado. Dobradas por
      // baixo (como cachorrinho) elas sumiam dentro da garupa e o unicórnio
      // parecia não ter pata de trás; por isso também saem um pouco para os
      // lados, por fora da barriga.
      u.rotation.x = 0.5;
      u.position.y = -0.2;
      u.position.z = 0.25;
      for (const i of TRAS) {
        const lado = Math.sign(legs[i].position.x);
        legs[i].position.x = lado * 0.4;
        legs[i].rotation.z = lado * 0.3;
        dobrar(legs[i], 1.05, -0.2);
      }
      for (const i of FRENTE) dobrar(legs[i], -0.5, 0);
      head.rotation.x = -0.35;
      head.rotation.y = -0.3;
      break;
    }

    case 'aceno': {
      parado();
      for (const perna of legs) dobrar(perna, 0, 0);
      // A pata da frente do lado da câmera levantada, dando tchau.
      dobrar(legs[1], 1.9, -1.2);
      head.rotation.set(0, -0.5, 0.18);
      torso.rotation.set(0, 0, -0.04);
      break;
    }

    case 'reverencia': {
      parado();
      // A frente abaixa e as patas da frente esticam para a frente.
      u.rotation.x = -0.32;
      u.position.y = -0.1;
      for (const i of FRENTE) dobrar(legs[i], 1.25, 0.2);
      for (const i of TRAS) dobrar(legs[i], 0.32, 0);
      head.rotation.x = -0.5;
      break;
    }

    case 'coice': {
      parado();
      u.rotation.x = -0.35;
      u.position.y = 0.1;
      for (const i of FRENTE) dobrar(legs[i], 0.35, 0);
      for (const i of TRAS) dobrar(legs[i], -1.55, -0.3);
      head.rotation.x = 0.2;
      tail.rotation.x = -1.4;
      break;
    }

    case 'borboleta': {
      parado();
      for (const perna of legs) dobrar(perna, 0, 0);
      // Uma borboleta pousada na ponta do chifre, e o unicórnio vesgo de
      // tanto olhar para ela, com uma pata de trás pronta para pular.
      head.rotation.set(0.5, 0.15, -0.12);
      dobrar(legs[3], 0.2, -0.6);
      const { horn } = u.userData;
      const borboleta = new THREE.Group();
      const bicho = createAmbience('butterfly');
      const medida = new THREE.Box3().setFromObject(bicho).getSize(new THREE.Vector3());
      bicho.position.set(0, 0, 0);
      borboleta.add(bicho);
      borboleta.scale.setScalar(0.42 / (Math.max(medida.x, medida.y, medida.z) || 1));
      u.updateMatrixWorld(true);
      const ponta = new THREE.Box3().setFromObject(horn);
      borboleta.position.set((ponta.min.x + ponta.max.x) / 2, ponta.max.y + 0.1, (ponta.min.z + ponta.max.z) / 2);
      borboleta.rotation.set(-0.35, 1.1, 0);
      u.add(borboleta);
      break;
    }

    case 'olhando': {
      parado();
      for (const perna of legs) dobrar(perna, 0, 0);
      dobrar(legs[2], 0.15, -0.5);
      head.rotation.set(-0.1, -1.05, 0.25);
      break;
    }

    case 'bola': {
      parado();
      for (const perna of legs) dobrar(perna, 0, 0);
      // Olhando para cima, para a bola que vem caindo, com uma pata da
      // frente levantada para cabecear junto (a tela do tempo esgotado).
      u.rotation.x = 0.12;
      head.rotation.set(0.6, 0, 0);
      dobrar(legs[1], 1.0, -1.3);
      dobrar(legs[3], 0.25, -0.5);
      break;
    }

    default:
      parado();
  }
  u.updateMatrixWorld(true);
  return u;
}

// A caixa do unicórnio posado, para enquadrar a foto e o cartão.
export function caixaDaPose(u) {
  return new THREE.Box3().setFromObject(u);
}
