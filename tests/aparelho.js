// Um aparelho de mentira para os testes: o `localStorage` que o navegador
// daria, guardado num Map que o teste pode olhar por dentro.
//
// O storage.js lê o que está gravado **ao ser carregado** (como o jogo ao
// abrir), então cada teste que quer um aparelho limpo prepara o
// localStorage e carrega uma cópia nova do módulo com `abrirJogo()`.

export function aparelhoNovo(gravado = {}) {
  const mapa = new Map(Object.entries(gravado).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  globalThis.localStorage = {
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => { mapa.set(k, String(v)); },
    removeItem: (k) => { mapa.delete(k); },
    clear: () => mapa.clear(),
    key: (i) => [...mapa.keys()][i] ?? null,
    get length() { return mapa.size; },
  };
  return mapa;
}

// Lê uma chave do aparelho já convertida de JSON.
export const lido = (mapa, chave) => JSON.parse(mapa.get(chave) ?? 'null');

let aberturas = 0;
// Carrega o storage.js de novo, como se o jogo abrisse agora.
export const abrirJogo = () => import(`../src/game/storage.js?abertura=${++aberturas}`);
