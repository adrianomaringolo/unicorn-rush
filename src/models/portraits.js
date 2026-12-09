// Retratos dos personagens para a lista em grade.
//
// Em vez de imagens prontas, os retratos são renderizados uma única vez a
// partir dos próprios modelos 3D: monta cada unicórnio numa cena pequena,
// tira uma "foto" e guarda o PNG em memória. Assim a lista mostra sempre o
// personagem de verdade, com as cores e as asas dele.
import * as THREE from 'three';
import { createUnicorn, animateUnicorn } from './unicorn.js';
import { ENFEITES, vestirEnfeites, montarEnfeiteSozinho } from './accessories.js';
import { modeloDaFigurinha, unicornioDaFigurinha, cenaDaFigurinha, ceuDaPista } from './stickers.js';
import { TRACKS } from '../game/tracks.js';
import { createRainbowChest } from './chest.js';
import { createAmbience, animateAmbience } from './scenery.js';
import { VERSION } from '../game/version.js';

// Um retrato por unicórnio, com a assinatura do que ele vestia na foto:
// trocou o enfeite, só aquele retrato é tirado de novo.
const cache = {};
let retratos = {};

function descartar(objeto) {
  objeto.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    const material = o.material;
    Array.isArray(material) ? material.forEach((m) => m.dispose()) : material.dispose();
  });
}

// `enfeitesDe(id)` diz o que cada um está vestindo (ver accessories.js):
// o retrato da grade e do lobby mostra o unicórnio enfeitado, que é o
// unicórnio *dela*. Sem a função, sai sem enfeite nenhum.
export function getPortraits(personagens, tamanho = 220, enfeitesDe = null) {
  const assinatura = (id) => JSON.stringify(enfeitesDe?.(id) || {});
  const faltam = personagens.filter((p) => cache[p.id]?.assinatura !== assinatura(p.id));
  if (!faltam.length) return retratos;

  const renderer = new THREE.WebGLRenderer({
    antialias: true, alpha: true, preserveDrawingBuffer: true,
  });
  renderer.setSize(tamanho, tamanho);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc3e6, 1.15));
  const sol = new THREE.DirectionalLight(0xfff3d6, 1.35);
  sol.position.set(4, 6, 6);
  scene.add(sol);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(-6.33, 1.96, 0.2);
  camera.lookAt(0, 1.71, 0.2);

  for (const personagem of faltam) {
    const unicornio = createUnicorn(personagem);
    animateUnicorn(unicornio, 1.35, 2.6, true);   // pose de galope, mais bonita
    vestirEnfeites(unicornio, enfeitesDe?.(personagem.id));
    scene.add(unicornio);

    renderer.render(scene, camera);
    cache[personagem.id] = {
      assinatura: assinatura(personagem.id),
      url: renderer.domElement.toDataURL('image/png'),
    };

    scene.remove(unicornio);
    descartar(unicornio);
  }

  renderer.dispose();
  // Um objeto novo a cada mudança: quem guardou o de antes continua com a
  // foto de antes, e quem pede de novo recebe a nova.
  retratos = Object.fromEntries(Object.entries(cache).map(([id, r]) => [id, r.url]));
  return retratos;
}

// A miniatura de cada enfeite, para a grade da loja: a peça sozinha, de
// três quartos, enquadrada pelo tamanho dela.
//
// São mais de cem, e fotografar todas antes de abrir a tela levava alguns
// segundos no celular. Então:
//   - a tela abre na hora, com os cartões vazios, e as fotos chegam aos
//     poucos, na ordem pedida (a da grade), algumas por quadro, sem
//     segurar a tela por mais de ~10 ms de cada vez;
//   - cada foto vira um Blob (`toBlob`) com um endereço curto, em vez de
//     um data: de 20 KB dentro do HTML;
//   - e fica guardada no Cache Storage do aparelho, no cache da versão do
//     jogo (o mesmo nome do sw.js): na próxima vez a grade abre pronta, e
//     ao subir a versão o service worker apaga as velhas junto com o resto.
//     No computador de quem desenvolve (localhost e rede local) não guarda:
//     lá o enfeite muda sem a versão mudar.
const TAMANHO_MINIATURA = 160;
const miniaturas = {};          // id -> endereço da foto
let filaMiniaturas = [];
let avisarMiniatura = null;
let tirandoMiniaturas = false;
let guardadasLidas = null;

const CACHE_MINIATURAS = `unicornrush-v${VERSION}`;
const guardaMiniaturas = () => typeof caches !== 'undefined'
  && typeof location !== 'undefined'
  && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
const enderecoGuardado = (id) => `./__miniaturas/${encodeURIComponent(id)}.png`;

// A foto que já existe, ou null (ainda vai chegar por pedirMiniaturas).
export function miniaturaDeEnfeite(id) {
  return miniaturas[id] || null;
}

// Pede as fotos de `ids`, nesta ordem. `avisar(id, url)` é chamado a cada
// uma que fica pronta; um pedido novo troca a fila e o aviso do anterior
// (a tela que pediu antes já foi embora).
export function pedirMiniaturas(ids, avisar) {
  avisarMiniatura = avisar;
  filaMiniaturas = ids.filter((id) => !miniaturas[id]);
  for (const id of ids) if (miniaturas[id]) avisar(id, miniaturas[id]);
  if (!tirandoMiniaturas && filaMiniaturas.length) tirarMiniaturas();
}

async function lerGuardadas() {
  if (!guardaMiniaturas()) return;
  try {
    const cache = await caches.open(CACHE_MINIATURAS);
    await Promise.all(ENFEITES.map(async ({ id }) => {
      if (miniaturas[id]) return;
      const resposta = await cache.match(enderecoGuardado(id));
      if (resposta) miniaturas[id] = URL.createObjectURL(await resposta.blob());
    }));
  } catch { /* sem cache: fotografa */ }
}

function guardar(id, blob) {
  if (!guardaMiniaturas()) return;
  caches.open(CACHE_MINIATURAS)
    .then((cache) => cache.put(enderecoGuardado(id), new Response(blob, { headers: { 'Content-Type': 'image/png' } })))
    .catch(() => {});
}

async function tirarMiniaturas() {
  tirandoMiniaturas = true;
  guardadasLidas ??= lerGuardadas();
  await guardadasLidas;
  // As que vieram do cache já avisam agora.
  filaMiniaturas = filaMiniaturas.filter((id) => {
    if (!miniaturas[id]) return true;
    avisarMiniatura?.(id, miniaturas[id]);
    return false;
  });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(TAMANHO_MINIATURA, TAMANHO_MINIATURA);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc3e6, 1.3));
  const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
  scene.add(sol);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 30);

  const fotografar = (id) => {
    const enfeite = ENFEITES.find((e) => e.id === id);
    if (!enfeite) return Promise.resolve();
    const peca = montarEnfeiteSozinho(id);
    scene.add(peca);
    const caixa = new THREE.Box3().setFromObject(peca);
    const centro = caixa.getCenter(new THREE.Vector3());
    const raio = caixa.getBoundingSphere(new THREE.Sphere()).radius;
    // De frente e um pouco de cima, puxado para o lado esquerdo — o lado
    // em que o laço e a cartola ficam.
    const dir = new THREE.Vector3(...(enfeite.vista || [-0.55, 0.45, -1])).normalize();
    camera.position.copy(centro).addScaledVector(dir, raio / Math.sin(THREE.MathUtils.degToRad(15)) * 1.05);
    camera.lookAt(centro);
    // A luz vem do lado da câmera: os da cauda são fotografados de trás, e
    // com a luz fixa na frente saíam no escuro.
    sol.position.set(dir.x * 6 - 2, 5, dir.z * 6);
    renderer.render(scene, camera);
    scene.remove(peca);
    descartar(peca);
    // O toBlob copia a imagem na hora e codifica fora do quadro.
    return new Promise((pronto) => renderer.domElement.toBlob((blob) => {
      if (blob && !miniaturas[id]) {
        miniaturas[id] = URL.createObjectURL(blob);
        guardar(id, blob);
      }
      if (miniaturas[id]) avisarMiniatura?.(id, miniaturas[id]);
      pronto();
    }, 'image/png'));
  };

  const quadro = () => new Promise((r) => requestAnimationFrame(() => r()));
  while (filaMiniaturas.length) {
    await quadro();
    const inicio = performance.now();
    const pendentes = [];
    do {
      const id = filaMiniaturas.shift();
      if (!miniaturas[id]) pendentes.push(fotografar(id));
    } while (filaMiniaturas.length && performance.now() - inicio < 10);
    await Promise.all(pendentes);
  }
  renderer.dispose();
  renderer.forceContextLoss?.();
  tirandoMiniaturas = false;
}

// As fotos das figurinhas, para o álbum. São tiradas na hora em que a
// página abre (quatro de cada vez, não as 68 de uma vez só) e ficam
// guardadas. A que ainda falta usa a mesma foto, apagada pelo CSS numa
// sombra: a criança vê o contorno do que está procurando.
//
// O modelo não é descartado: os do cenário dividem geometria e material
// entre si (ver createModelo, em scenery.js).
const fotosDeFigurinha = {};
export function getStickerPortraits(figurinhas, tamanho = 200) {
  const faltam = figurinhas.filter((f) => !fotosDeFigurinha[f.id]);
  if (faltam.length) {
    const renderer = new THREE.WebGLRenderer({
      antialias: true, alpha: true, preserveDrawingBuffer: true,
    });
    renderer.setSize(tamanho, tamanho);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b8ff, 1.5));
    const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
    sol.position.set(3, 6, 5);
    scene.add(sol);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 30);
    camera.position.set(1.15, 0.75, 1.85);
    camera.lookAt(0, 0, 0);

    for (const figurinha of faltam) {
      if (figurinha.tipo === 'arcoiris') {
        fotosDeFigurinha[figurinha.id] = fotoDaCena(renderer, figurinha);
        continue;
      }
      if (figurinha.tipo === 'prateada') {
        fotosDeFigurinha[figurinha.id] = fotoPrateada(renderer, figurinha);
        continue;
      }
      const modelo = modeloDaFigurinha(figurinha, 1);
      scene.add(modelo);
      renderer.render(scene, camera);
      fotosDeFigurinha[figurinha.id] = renderer.domElement.toDataURL('image/png');
      scene.remove(modelo);
    }
    renderer.dispose();
  }
  return fotosDeFigurinha;
}

// A prateada: o unicórnio posado, de três-quartos de frente (pelo lado
// esquerdo, como os retratos), enquadrado pela caixa da pose.
function fotoPrateada(renderer, figurinha) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d3e6, 1.3));
  const sol = new THREE.DirectionalLight(0xffffff, 1.35);
  scene.add(sol);
  const u = unicornioDaFigurinha(figurinha);
  scene.add(u);
  const caixa = new THREE.Box3().setFromObject(u);
  const centro = caixa.getCenter(new THREE.Vector3());
  const raio = caixa.getBoundingSphere(new THREE.Sphere()).radius;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const dir = new THREE.Vector3(-0.78, 0.24, -0.68).normalize();
  camera.position.copy(centro).addScaledVector(dir, (raio / Math.sin(THREE.MathUtils.degToRad(15))) * 0.86);
  camera.lookAt(centro);
  sol.position.copy(camera.position).add(new THREE.Vector3(0, 5, 0));
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  descartar(u);
  return url;
}

// A arco-íris: a cena inteira, com o céu, a luz e a névoa da pista.
function fotoDaCena(renderer, figurinha) {
  const pista = TRACKS[figurinha.pista];
  const scene = new THREE.Scene();
  const ceu = new THREE.CanvasTexture(ceuDaPista(pista));
  ceu.colorSpace = THREE.SRGBColorSpace;
  scene.background = ceu;
  scene.fog = new THREE.Fog(pista.fog.color, 9, 22);
  const h = pista.hemisphere;
  scene.add(new THREE.HemisphereLight(h.sky, h.ground, (h.intensity || 1) * 1.2));
  // As pistas de céu escuro (Noite, Caverna, Vulcão, Espaço…) vivem do
  // brilho dos próprios modelos; na foto parada, sem esse movimento, elas
  // sumiam no escuro. Uma luz a mais só nelas.
  const ceuClaro = new THREE.Color(pista.sky[1]).getHSL({}).l;
  if (ceuClaro < 0.45) scene.add(new THREE.AmbientLight(0xd8ccff, 1.1));
  const sol = new THREE.DirectionalLight(pista.sun?.color ?? 0xffffff, pista.sun?.intensity ?? 1.4);
  sol.position.set(3, 7, 6);
  scene.add(sol);
  const cena = cenaDaFigurinha(figurinha);
  scene.add(cena);
  // De cima o bastante para o chão encher a foto: o horizonte fica no
  // terço de cima, e o céu não vira metade da figurinha.
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 2.9, 6.1);
  camera.lookAt(0, 0.45, -0.6);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  ceu.dispose();
  // Só o unicórnio é descartado: os modelos do cenário dividem geometria.
  cena.traverse((o) => { if (o.userData.character) descartar(o); });
  return url;
}

// A foto do baú arco-íris, para a fileira dos 7 dias da missão. Tirada uma
// vez só, de frente e um pouco de cima, para o arco-íris da frente aparecer.
let fotoDoBau = null;
export function getChestPortrait(tamanho = 160) {
  if (fotoDoBau) return fotoDoBau;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(tamanho, tamanho);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b8ff, 1.5));
  const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
  sol.position.set(2, 6, 6);
  scene.add(sol);
  const bau = createRainbowChest();
  bau.rotation.y = -0.3;
  scene.add(bau);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 30);
  camera.position.set(0.9, 2.2, 4.2);
  camera.lookAt(0, 0.62, 0);
  renderer.render(scene, camera);
  fotoDoBau = renderer.domElement.toDataURL('image/png');
  bau.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  renderer.dispose();
  return fotoDoBau;
}

// --- A trilha das fases: o cenário da pista em fotos -----------------------
//
// A trilha (Game.trilhaDasFases) é enfeitada com os modelos da própria
// pista: os enfeites da beira, os obstáculos e os bichinhos. Cada um é
// fotografado uma vez, como as figurinhas, e fica guardado pelo nome.

function estudio(tamanho) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(tamanho, tamanho);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b8ff, 1.5));
  const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
  sol.position.set(3, 6, 5);
  scene.add(sol);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 30);
  camera.position.set(1.15, 0.75, 1.85);
  camera.lookAt(0, 0, 0);
  return { renderer, scene, camera };
}

// Enfeites e obstáculos: uma foto parada de cada. O modelo não é
// descartado (os do cenário dividem geometria e material, ver createModelo).
const fotosDeModelo = {};
export function getModelPhotos(nomes, tamanho = 160) {
  const faltam = [...new Set(nomes)].filter((n) => !fotosDeModelo[n]);
  if (!faltam.length) return fotosDeModelo;
  const { renderer, scene, camera } = estudio(tamanho);
  for (const nome of faltam) {
    const modelo = modeloDaFigurinha({ modelo: nome }, 1);
    scene.add(modelo);
    renderer.render(scene, camera);
    fotosDeModelo[nome] = renderer.domElement.toDataURL('image/png');
    scene.remove(modelo);
  }
  renderer.dispose();
  return fotosDeModelo;
}

// Os bichinhos que batem asa (ou rabo, ou perna) viram uma tira de quadros:
// o mesmo `animateAmbience` da corrida, fotografado em QUADROS momentos de
// uma batida inteira — e o CSS passa a tira, em loop. O período é o da
// batida de cada um em animateAmbience (2π / a frequência de lá). Os que não
// estão aqui (neve, bolha, faísca…) são uma foto só, e quem os mexe é o CSS.
const BATIDA = {
  butterfly: 9, bee: 26, fly: 32, bird: 5, parrot: 7, seagull: 2.4, fish: 7, ant: 12, firefly: 3.5,
};
const QUADROS = 6;
const fotosDeBicho = {};
export function getAmbiencePhotos(tipos, tamanho = 112) {
  const faltam = [...new Set(tipos)].filter((k) => !fotosDeBicho[k]);
  if (!faltam.length) return fotosDeBicho;
  const { renderer, scene, camera } = estudio(tamanho);
  const lado = renderer.domElement.width;
  for (const tipo of faltam) {
    const bicho = createAmbience(tipo);
    bicho.userData.phase = 0;
    bicho.userData.speed = 1;
    animateAmbience(bicho, 0);
    // Enquadrado como as figurinhas: o maior lado vira 1, no meio.
    const caixa = new THREE.Box3().setFromObject(bicho);
    const medidas = caixa.getSize(new THREE.Vector3());
    const centro = caixa.getCenter(new THREE.Vector3());
    const g = new THREE.Group();
    bicho.position.sub(centro);
    g.add(bicho);
    g.scale.setScalar(1 / (Math.max(medidas.x, medidas.y, medidas.z) || 1));
    scene.add(g);

    const periodo = BATIDA[tipo] ? (Math.PI * 2) / BATIDA[tipo] : 0;
    const quadros = periodo ? QUADROS : 1;
    const tira = document.createElement('canvas');
    tira.width = lado * quadros;
    tira.height = lado;
    const pincel = tira.getContext('2d');
    for (let q = 0; q < quadros; q++) {
      animateAmbience(bicho, (q / quadros) * periodo);
      renderer.render(scene, camera);
      pincel.drawImage(renderer.domElement, q * lado, 0);
    }
    fotosDeBicho[tipo] = { url: tira.toDataURL('image/png'), quadros, periodo };
    scene.remove(g);
  }
  renderer.dispose();
  return fotosDeBicho;
}
