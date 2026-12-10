// Fotos tiradas dos modelos 3D, guardadas no aparelho.
//
// Os retratos dos unicórnios, as miniaturas das pistas, as fotos do álbum e
// dos enfeites são desenhados dos próprios modelos — e desenhar centenas
// deles custa segundos no celular. Depois de tirada, cada foto vai para o
// Cache Storage, no cache da versão do jogo (o mesmo nome do sw.js): na
// próxima abertura ela é lida de lá, e ao subir a versão o service worker
// apaga as velhas junto com o resto (ver o `activate` do sw.js).
//
// No computador de quem desenvolve (localhost e rede local) nada é guardado:
// lá o modelo muda sem a versão mudar, e a foto velha enganaria.
import { VERSION } from '../game/version.js';

const CACHE = `unicornrush-v${VERSION}`;

export function guardaFotos() {
  return typeof caches !== 'undefined'
    && typeof location !== 'undefined'
    && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
}

// O endereço (de mentira, nunca é buscado na rede) de uma foto no cache.
export const enderecoDaFoto = (tipo, id) => `./__fotos/${tipo}/${encodeURIComponent(id)}.png`;

// Lê várias de uma vez: devolve { id: { url, extra } } só das que existem.
// `extra` é o texto guardado junto (o retrato guarda o que o unicórnio
// estava vestindo).
export async function lerFotos(tipo, ids) {
  const achadas = {};
  if (!guardaFotos()) return achadas;
  try {
    const cache = await caches.open(CACHE);
    await Promise.all(ids.map(async (id) => {
      const resposta = await cache.match(enderecoDaFoto(tipo, id));
      if (!resposta) return;
      achadas[id] = {
        url: URL.createObjectURL(await resposta.blob()),
        extra: decodeURIComponent(resposta.headers.get('X-Extra') || ''),
      };
    }));
  } catch { /* sem cache: as fotos são tiradas de novo */ }
  return achadas;
}

// Guarda uma (o Blob, ou um data: URL, que é convertido). Não espera.
export function guardarFoto(tipo, id, imagem, extra = '') {
  if (!guardaFotos()) return;
  const blob = typeof imagem === 'string' ? fetch(imagem).then((r) => r.blob()) : Promise.resolve(imagem);
  Promise.all([caches.open(CACHE), blob])
    .then(([cache, b]) => cache.put(enderecoDaFoto(tipo, id), new Response(b, {
      headers: { 'Content-Type': 'image/png', 'X-Extra': encodeURIComponent(extra) },
    })))
    .catch(() => {});
}
