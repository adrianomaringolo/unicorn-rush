// Os capítulos do jogo: o que está aberto neste aparelho.
//
// O jogo se divide em dois (ver docs/monetizacao.md):
//
//   Capítulo 1 (grátis): Campo → Parque, Uni → Floco.
//   Capítulo 2: o resto do mapa — mais pistas, mais amigos presos, o Eco e os
//               unicórnios extras (que a história não pede).
//
// Quem não tem o capítulo 2 simplesmente **não vê** o que é dele: sem
// cadeado, sem preço, sem "em breve". O capítulo 1 termina numa página do
// livro que deixa a pergunta no ar (ver STORY_CAP1 em story.js).
//
// (o `iniciarCapitulos` roda no começo do storage.js.)
//
// A marca é do **aparelho**, não do perfil, e vive numa chave própria do
// localStorage (`unicornrush-capitulos`) — escrita antes de qualquer save
// ser lido:
//
//   - aparelho que já tinha jogado (existe perfil ou save de antes): nasce
//     com tudo aberto (2), para ninguém perder o que já tinha;
//   - aparelho novo: começa no capítulo 1;
//   - a cópia de segurança leva a marca junto (ver storage.js).
//
// Nenhuma versão do jogo vende o capítulo 2 ainda; quando vender, é só
// chamar `abrirCapitulo(2)`.

// O que pertence ao capítulo 2.
export const PISTAS_CAP2 = ['espaco', 'tempestade', 'bruma', 'caverna', 'outono', 'selva', 'polo'];
export const UNICORNIOS_CAP2 = [
  'coco', 'cometa', 'cereja', 'limao', 'violeta', 'cristal',
  'vovo', 'sombra', 'relampago', 'pipoca', 'perola', 'eco',
  // Os extras (`extra: true`) também são do pacote pago.
  'elfo',
];

const CHAVE = 'unicornrush-capitulos';

// O que existe no aparelho de um jogo anterior a esta marca.
function aparelhoJaJogou() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      if (localStorage.key(i)?.startsWith('unicornrush-')) return true;
    }
  } catch { /* aba anônima */ }
  return false;
}

let abertos = 1;

// Decide o capítulo do aparelho. É o storage.js quem chama, uma vez, logo ao
// carregar — antes de ler perfis e saves: é isso que garante que "já tinha
// jogado" olha o que havia de **antes** desta abertura.
export function iniciarCapitulos() {
  abertos = 1;
  try {
    const guardado = Number(localStorage.getItem(CHAVE));
    if (guardado === 1 || guardado === 2) {
      abertos = guardado;
    } else {
      abertos = aparelhoJaJogou() ? 2 : 1;
      localStorage.setItem(CHAVE, String(abertos));
    }
  } catch { /* sem localStorage: fica no capítulo 1 */ }
  return abertos;
}

// Qual capítulo está aberto: 1 ou 2. No modo teste, tudo (o Game cuida).
export const capituloAberto = () => abertos;

export function abrirCapitulo(n) {
  abertos = n >= 2 ? 2 : 1;
  try { localStorage.setItem(CHAVE, String(abertos)); } catch { /* sem espaço */ }
  return abertos;
}

// Só sobe: restaurar uma cópia nunca fecha o que já estava aberto.
export const abrirCapituloSeMaior = (n) => (n > abertos ? abrirCapitulo(n) : abertos);

export const pistaDoCap2 = (id) => PISTAS_CAP2.includes(id);
export const unicornioDoCap2 = (id) => UNICORNIOS_CAP2.includes(id);

// Filtra uma lista de pistas ou de unicórnios (objetos com `id`) pelo que
// está aberto.
export const pistasAbertas = (lista) => (abertos >= 2 ? lista : lista.filter((p) => !pistaDoCap2(p.id)));
export const unicorniosAbertos = (lista) => (abertos >= 2 ? lista : lista.filter((c) => !unicornioDoCap2(c.id)));

// Sem o capítulo 2 o álbum é só de objetos: as figurinhas douradas. Somem as
// prateadas (unicórnios) e as histórias arco-íris.
export const soObjetos = () => abertos < 2;

// Um desenho de pintar está aberto neste capítulo? Os dos unicórnios do
// capítulo 2 e as cenas das pistas do capítulo 2 não existem no 1.
export function desenhoDoCapitulo(d) {
  if (abertos >= 2) return true;
  if (d.personagem) return !unicornioDoCap2(d.personagem);
  const pista = /^cena-(.+)$/.exec(d.id)?.[1];
  return !(pista && pistaDoCap2(pista));
}

// Os enfeites do capítulo 1: quatro por parte do corpo (de 105 para 28), sem
// as coleções de Halloween e Natal. Quem tem o capítulo 2 vê todos.
export const ENFEITES_CAP1 = [
  'laco', 'coroaDeFlores', 'chapeuDeFesta', 'coroa',
  'oculosEscuros', 'oculosCoracao', 'brincosDeCereja', 'bochechasCoradas',
  'gravatinha', 'colar', 'cachecol', 'medalha',
  'tornozeleira', 'tenis', 'botas', 'sapatilhas',
  'florNaCauda', 'estrelaNaCauda', 'coracaoNaCauda', 'caudaDeRaposa',
  'chifreArcoIris', 'chifreDeCristal', 'chifreDeOuro', 'chifreDeSorvete',
  'asasDeBorboleta', 'asasDeNuvem', 'asasDeArcoIris', 'asasDeEstrela',
];
export const enfeitesAbertos = (lista) => (abertos >= 2 ? lista : lista.filter((e) => ENFEITES_CAP1.includes(e.id)));
