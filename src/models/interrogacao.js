// A interrogação da página que fecha o capítulo 1: um modelo low-poly, de
// poucas faces chapadas, girando devagar sobre o fundo liso do livro. É a
// página inteira — nada de desenho em volta.
//
// O corpo é um tubo de 5 lados em volta de uma curva com poucos trechos (o
// que dá as facetas), e o ponto é um diamante de 8 faces. Monta a própria
// cena e o próprio renderizador, como o viewer3d.js, e devolve
// `{ dom, dispose }`: quem abre é quem fecha (ver Game.fecharViewer).
import * as THREE from 'three';

const ROXO = 0x8f5fe0;
const ROSA = 0xff6fa5;

// O modelo, centrado na origem e com uns 3,6 de altura.
export function createInterrogacao() {
  const grupo = new THREE.Group();
  const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });

  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.95, 0.85, 0),
    new THREE.Vector3(-0.8, 1.4, 0),
    new THREE.Vector3(-0.3, 1.8, 0),
    new THREE.Vector3(0.35, 1.8, 0),
    new THREE.Vector3(0.85, 1.45, 0),
    new THREE.Vector3(0.95, 0.9, 0),
    new THREE.Vector3(0.75, 0.4, 0),
    new THREE.Vector3(0.25, 0.0, 0),
    new THREE.Vector3(0.0, -0.45, 0),
    new THREE.Vector3(0.0, -0.75, 0),
  ]);
  const corpo = new THREE.Mesh(new THREE.TubeGeometry(curva, 18, 0.27, 5, false), mat(ROXO));
  grupo.add(corpo);

  // As pontas do tubo são abertas: uma bolinha facetada tampa cada uma.
  for (const t of [0, 1]) {
    const tampa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), mat(ROXO));
    tampa.position.copy(curva.getPoint(t));
    grupo.add(tampa);
  }

  const ponto = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), mat(ROSA));
  ponto.scale.set(1, 1.1, 1);
  ponto.position.set(0, -1.45, 0);
  grupo.add(ponto);

  // O meio do modelo na origem, para girar sem sair do quadro.
  const centro = new THREE.Box3().setFromObject(grupo).getCenter(new THREE.Vector3());
  grupo.children.forEach((f) => f.position.sub(centro));
  return grupo;
}

// A interrogação num quadro `contenedor` (o espaço da figura do livro).
export function createViewerInterrogacao(onde) {
  const dom = document.createElement('div');
  dom.className = 'viewer-interrogacao';

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  dom.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc3e6, 1.15));
  const sol = new THREE.DirectionalLight(0xfff3d6, 1.35);
  sol.position.set(4, 6, 6);
  scene.add(sol);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0, 9.4);

  const modelo = createInterrogacao();
  scene.add(modelo);

  function medir() {
    const largura = Math.max(120, onde.clientWidth || 320);
    const altura = Math.max(120, onde.clientHeight || 200);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
  }
  medir();
  addEventListener('resize', medir);

  // Quem prefere menos movimento recebe a interrogação parada.
  const parada = matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const relogio = new THREE.Clock();
  let vivo = true;
  function quadro() {
    if (!vivo) return;
    const t = relogio.getElapsedTime();
    if (!parada) {
      // Balança de um lado a outro (não dá a volta inteira: de costas ela
      // viraria um ¿) e flutua um pouquinho.
      modelo.rotation.y = Math.sin(t * 0.9) * 0.75;
      modelo.position.y = Math.sin(t * 1.6) * 0.12;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  function dispose() {
    vivo = false;
    removeEventListener('resize', medir);
    modelo.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss?.();
    dom.remove();
  }

  return { dom, dispose };
}
