// Retratos dos personagens para a lista em grade.
//
// Em vez de imagens prontas, os retratos são renderizados uma única vez a
// partir dos próprios modelos 3D: monta cada unicórnio numa cena pequena,
// tira uma "foto" e guarda o PNG em memória. Assim a lista mostra sempre o
// personagem de verdade, com as cores e as asas dele.
import * as THREE from 'three';
import { createUnicorn, animateUnicorn } from './unicorn.js';
import { ENFEITES, vestirEnfeites, montarEnfeiteSozinho } from './accessories.js';
import { modeloDaFigurinha, unicornioDaFigurinha, cenaDaFigurinha, ceuDaPista, FIGURINHAS, FIGURINHA } from './stickers.js';
import { TRACKS } from '../game/tracks.js';
import { createRainbowChest } from './chest.js';
import { createAmbience, animateAmbience } from './scenery.js';
import { lerFotos, guardarFoto } from './fotosGuardadas.js';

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

// Os retratos guardados no aparelho (ver fotosGuardadas.js), lidos antes da
// primeira tela: com eles, a abertura não fotografa os 22 de novo. Cada um
// vem com a assinatura do que vestia; se mudou, getPortraits tira outro.
export async function carregarRetratosGuardados(personagens) {
  const achados = await lerFotos('retrato', personagens.map((p) => p.id));
  for (const [id, { url, extra }] of Object.entries(achados)) {
    if (!cache[id]) cache[id] = { assinatura: extra, url };
  }
  retratos = Object.fromEntries(Object.entries(cache).map(([id, r]) => [id, r.url]));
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
    guardarFoto('retrato', personagem.id, cache[personagem.id].url, cache[personagem.id].assinatura);

    scene.remove(unicornio);
    descartar(unicornio);
  }

  renderer.dispose();
  // Um objeto novo a cada mudança: quem guardou o de antes continua com a
  // foto de antes, e quem pede de novo recebe a nova.
  retratos = Object.fromEntries(Object.entries(cache).map(([id, r]) => [id, r.url]));
  return retratos;
}

// --- Fotos que chegam aos poucos ------------------------------------------
//
// As telas com muitas fotos (os enfeites, o álbum) não podem fotografar
// tudo antes de abrir: são centenas de cenas 3D, e no celular isso segurava
// a tela por segundos. Cada tipo de foto tem uma fila (`filaDeFotos`):
//   - a tela abre com os lugares vazios e pede as fotos (`pedir`), na
//     ordem em que quer; o pedido mais novo passa na frente (no álbum, a
//     seção que acabou de aparecer);
//   - a fila tira algumas por quadro, sem segurar a tela por mais de ~10 ms
//     de cada vez, e avisa a tela a cada uma que fica pronta;
//   - cada foto vira um Blob (`toBlob`) com um endereço curto, em vez de um
//     data: de dezenas de KB dentro do HTML;
//   - e fica guardada no aparelho (ver fotosGuardadas.js).
// `pararFotos()` esvazia todas as filas (a corrida começou: o quadro é dela).
const filas = [];

// `estudio(renderer)` monta o que for reaproveitado entre as fotos (cena,
// luz, câmera); `fotografar(renderer, estudio, id)` desenha uma no
// renderer. `ids()` são todas as que existem (para ler as guardadas).
function filaDeFotos({ tipo, tamanho, ids, estudio = () => ({}), fotografar }) {
  const fotos = {};
  let fila = [];
  let avisar = null;
  let rodando = false;
  let guardadas = null;
  async function lerGuardadas() {
    const achadas = await lerFotos(tipo, ids().filter((id) => !fotos[id]));
    for (const [id, { url }] of Object.entries(achadas)) fotos[id] ??= url;
  }

  async function rodar() {
    rodando = true;
    guardadas ??= lerGuardadas();
    await guardadas;
    fila = fila.filter((id) => {
      if (!fotos[id]) return true;
      avisar?.(id, fotos[id]);
      return false;
    });
    if (!fila.length) { rodando = false; return; }

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(tamanho, tamanho);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const est = estudio(renderer);
    const uma = (id) => {
      try { fotografar(renderer, est, id); } catch (erro) { console.warn('foto', tipo, id, erro); return Promise.resolve(); }
      // O toBlob copia a imagem na hora e codifica fora do quadro.
      return new Promise((pronto) => renderer.domElement.toBlob((blob) => {
        if (blob && !fotos[id]) {
          fotos[id] = URL.createObjectURL(blob);
          guardarFoto(tipo, id, blob);
        }
        if (fotos[id]) avisar?.(id, fotos[id]);
        pronto();
      }, 'image/png'));
    };
    const quadro = () => new Promise((r) => requestAnimationFrame(() => r()));
    while (fila.length) {
      await quadro();
      const inicio = performance.now();
      const pendentes = [];
      do {
        const id = fila.shift();
        if (!fotos[id]) pendentes.push(uma(id));
      } while (fila.length && performance.now() - inicio < 10);
      await Promise.all(pendentes);
    }
    renderer.dispose();
    renderer.forceContextLoss?.();
    rodando = false;
  }

  const api = {
    // A foto que já existe, ou null (ainda vai chegar).
    foto: (id) => fotos[id] || null,
    // Pede as fotos de `lista`, na frente das que já estavam na fila.
    // `avisar(id, url)` é chamado a cada uma que fica pronta (e na hora,
    // para as que já existem). `limpar` joga fora o que a tela de antes
    // tinha pedido.
    pedir(lista, aviso, { limpar = false } = {}) {
      avisar = aviso;
      const novas = [...new Set(lista)].filter((id) => !fotos[id]);
      fila = [...novas, ...(limpar ? [] : fila.filter((id) => !novas.includes(id)))];
      for (const id of lista) if (fotos[id]) aviso(id, fotos[id]);
      if (!rodando && fila.length) rodar();
    },
    parar() { fila = []; avisar = null; },
  };
  filas.push(api);
  return api;
}

export function pararFotos() {
  for (const fila of filas) fila.parar();
}

// A miniatura de cada enfeite, para a grade da loja: a peça sozinha, de
// três quartos, enquadrada pelo tamanho dela.
const fotosDeEnfeite = filaDeFotos({
  tipo: 'enfeite',
  tamanho: 160,
  ids: () => ENFEITES.map((e) => e.id),
  estudio() {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffc3e6, 1.3));
    const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
    scene.add(sol);
    return { scene, sol, camera: new THREE.PerspectiveCamera(30, 1, 0.01, 30) };
  },
  fotografar(renderer, { scene, sol, camera }, id) {
    const enfeite = ENFEITES.find((e) => e.id === id);
    if (!enfeite) return;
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
  },
});
// As miniaturas vêm prontas: arquivos em assets/enfeites/, gravados por
// `npm run gravar-enfeites` com este mesmo estúdio. O celular só baixa e
// mostra — não monta uma cena 3D por enfeite. A fila acima continua aqui só
// de reserva: se um arquivo faltar (enfeite novo sem gravar), a tela pede a
// foto por ela (ver pedirFotosDosEnfeites).
export const miniaturaDeEnfeite = (id) => `./assets/enfeites/${id}.webp`;
export const pedirMiniaturas = (ids, avisar, opcoes) => fotosDeEnfeite.pedir(ids, avisar, opcoes);

// As fotos das figurinhas, para o álbum: a dourada é o modelo sozinho; a
// prateada, o unicórnio posado; a arco-íris, a cena da pista. A que ainda
// falta usa a mesma foto, apagada pelo CSS numa sombra: a criança vê o
// contorno do que está procurando.
//
// O modelo da dourada não é descartado: os do cenário dividem geometria e
// material entre si (ver createModelo, em scenery.js).
const fotosDeFigurinha = filaDeFotos({
  tipo: 'figurinha',
  tamanho: 200,
  ids: () => FIGURINHAS.map((f) => f.id),
  estudio() {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b8ff, 1.5));
    const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
    sol.position.set(3, 6, 5);
    scene.add(sol);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 30);
    camera.position.set(1.15, 0.75, 1.85);
    camera.lookAt(0, 0, 0);
    return { scene, camera };
  },
  fotografar(renderer, { scene, camera }, id) {
    const figurinha = FIGURINHA[id];
    if (!figurinha) return;
    if (figurinha.tipo === 'arcoiris') return fotoDaCena(renderer, figurinha);
    if (figurinha.tipo === 'prateada') return fotoPrateada(renderer, figurinha);
    const modelo = modeloDaFigurinha(figurinha, 1);
    scene.add(modelo);
    renderer.render(scene, camera);
    scene.remove(modelo);
  },
});
// Como as dos enfeites, as fotos vêm prontas (assets/figurinhas/, gravadas
// por `npm run gravar-fotos`); a fila acima é só a reserva de um arquivo
// que faltar. Não vão no pré-cache do sw.js: o service worker guarda cada
// uma na primeira vez que o álbum a mostra.
export const fotoDeFigurinha = (id) => `./assets/figurinhas/${id}.webp`;
export const pedirFotosDeFigurinhas = (ids, avisar, opcoes) => fotosDeFigurinha.pedir(ids, avisar, opcoes);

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
  descartar(u);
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
  ceu.dispose();
  // Só o unicórnio é descartado: os modelos do cenário dividem geometria.
  cena.traverse((o) => { if (o.userData.character) descartar(o); });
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

// A tela de "hora de brincar sem o celular" (o tempo do dia acabou, ver
// telas/tempo.js): a Uni olhando para cima, de três-quartos, e uma bola de
// praia — em duas fotos, para a bola pular por cima dela no CSS.
let fotosDaBrincadeira = null;
export function getFotosDaBrincadeira(tamanho = 300) {
  if (fotosDaBrincadeira) return fotosDaBrincadeira;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(tamanho, tamanho);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc3e6, 1.25));
  const sol = new THREE.DirectionalLight(0xfff3d6, 1.4);
  scene.add(sol);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const foto = (objeto, dir, folga) => {
    scene.add(objeto);
    objeto.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(objeto);
    const centro = caixa.getCenter(new THREE.Vector3());
    const raio = caixa.getBoundingSphere(new THREE.Sphere()).radius;
    camera.position.copy(centro).addScaledVector(dir.normalize(), (raio / Math.sin(THREE.MathUtils.degToRad(15))) * folga);
    camera.lookAt(centro);
    sol.position.copy(camera.position).add(new THREE.Vector3(2, 6, 0));
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    scene.remove(objeto);
    return url;
  };
  const uni = unicornioDaFigurinha({ unicornio: 'uni', pose: 'bola' });
  const urlUni = foto(uni, new THREE.Vector3(-0.85, 0.2, -0.55), 0.82);
  descartar(uni);
  const bola = bolaDePraia();
  bola.rotation.set(0.5, 0.6, 0.2);
  const urlBola = foto(bola, new THREE.Vector3(0, 0.3, 1), 0.78);
  descartar(bola);
  renderer.dispose();
  fotosDaBrincadeira = { uni: urlUni, bola: urlBola };
  return fotosDaBrincadeira;
}

// A bola de praia: seis gomos coloridos e as tampinhas brancas.
function bolaDePraia() {
  const g = new THREE.Group();
  const cores = [0xff5f7e, 0xffd24a, 0x4fb3ff, 0x5fd38a, 0xff9a3c, 0xb48cff];
  cores.forEach((cor, i) => {
    const gomo = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 16, (i / cores.length) * Math.PI * 2, (Math.PI * 2) / cores.length),
      new THREE.MeshLambertMaterial({ color: cor, flatShading: true }),
    );
    g.add(gomo);
  });
  for (const lado of [1, -1]) {
    const tampa = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    tampa.position.y = lado * 0.92;
    tampa.scale.y = 0.5;
    g.add(tampa);
  }
  return g;
}
