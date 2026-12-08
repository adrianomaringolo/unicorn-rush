// O conjunto camaleão (chifre, asas e cauda): a cor de cada peça gira devagar
// pelo arco-íris, sem pular — rosa vira laranja, que vira amarelo… Cada peça
// tem uma `fase`, um pouco à frente ou atrás das vizinhas, e é isso que faz a
// cor correr ao longo do chifre, das penas e das mechas em vez de piscar
// tudo junto.
//
// As peças são `ownGlow` (ver Game.applyTrackGlow): o brilho delas é o daqui,
// e a luz das pistas escuras não o apaga.
import * as THREE from 'three';

// Segundos para dar a volta inteira no arco-íris.
const VOLTA = 12;

export const materialCamaleao = () => new THREE.MeshLambertMaterial({ flatShading: true });

export function pintarCamaleao(material, tempo, fase = 0) {
  const matiz = (((tempo / VOLTA + fase) % 1) + 1) % 1;
  material.color.setHSL(matiz, 0.8, 0.66);
  material.emissive.copy(material.color).multiplyScalar(0.22);
}

// Pinta um grupo inteiro: cada malha com a fase que `fase(malha)` der.
// Devolve a função de animar (tempo) → pinta tudo; já pinta uma vez, para a
// miniatura da loja, que não anima, sair colorida.
export function animarCamaleao(grupo, fase = () => 0) {
  const pecas = [];
  grupo.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.ownGlow = true;
    pecas.push([o, fase(o)]);
  });
  const animar = (tempo) => {
    for (const [o, f] of pecas) pintarCamaleao(o.material, tempo, f);
  };
  animar(0);
  return animar;
}
