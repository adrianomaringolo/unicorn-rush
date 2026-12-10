// Ler os nomes em voz alta, para quem ainda não lê.
//
// Quem fala é a voz do próprio aparelho (`speechSynthesis`): nada sai do
// aparelho, não custa nada e funciona offline. Já houve uma narração gravada
// no ElevenLabs; saiu na v0.56 porque a voz não agradou — está no histórico
// do git, se um dia voltar. Vem desligado: quem liga é o adulto, no
// cantinho dos grandes.
import { idiomaInfo } from './i18n.js';
import { semEmoji } from './falas.js';

let ligado = false;

const suporta = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

// Qual voz usar, entre as que o aparelho tem.
//
// A voz padrão de português costuma ser a pior instalada — foi a queixa que
// deu origem a isto. Nenhum serviço de fora resolveria sem quebrar o que o
// jogo garante (funcionar offline, não mandar nada para lugar nenhum, não
// custar nada), mas quase todo aparelho tem **mais de uma** voz, e escolher
// bem já muda muito.
//
// A lista abaixo é de vozes conhecidamente boas, na ordem. Não é exaustiva
// nem precisa ser: quem não estiver nela ainda concorre, só sem bônus.
const PREFERIDAS = {
  'pt-br': [
    'google português do brasil',   // Chrome: a melhor disponível
    'luciana',                      // iOS/macOS
    'microsoft francisca',
    'microsoft maria',
    'fernanda',
    'joana',                        // pt-PT, mas soa melhor que muita pt-BR
  ],
  'en-us': [
    'google us english',
    'samantha',                     // iOS/macOS
    'microsoft aria',
    'microsoft jenny',
    'microsoft zira',
    'ava',
  ],
};

// As versões de qualidade de uma voz: no iOS/macOS a "Luciana (Premium)" ou
// "(Enhanced)"/"(Aprimorada)" baixada nos ajustes é muito melhor que a
// Luciana compacta que vem instalada; no Edge/Windows as "Natural"/"Neural"
// são as boas. Ganham bônus de qualquer nome, estando ou não na lista acima.
const QUALIDADE = [
  [/premium/, 36],
  [/enhanced|aprimorad|melhorad|natural|neural/, 30],
];

// Vozes de brincadeira e robóticas que o macOS/iOS listam em todo idioma
// (o "Eddy (Portuguese (Brazil))", a "Grandma"…), e o eSpeak do Linux:
// existem, mas ninguém quer como voz do jogo. Ficam no fim da lista — ainda
// dá para escolher no cantinho dos adultos.
const DE_BRINCADEIRA = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|kathy)\b|espeak/;

// O adulto pode escolher no cantinho dele; a escolha manda sobre a nota.
let escolhaManual = {};
let escolhidas = {};

function nota(v, alvo, familia) {
  const nome = (v.name || '').toLowerCase();
  const lang = (v.lang || '').toLowerCase();
  let p = 0;
  // Idioma certo antes de tudo: uma voz inglesa lendo português é pior que
  // qualquer voz portuguesa ruim.
  if (lang.startsWith(alvo)) p += 100;
  else if (lang.startsWith(familia)) p += 50;
  else return -1;

  const posicao = (PREFERIDAS[alvo] || []).findIndex((boa) => nome.includes(boa));
  if (posicao >= 0) p += 40 - posicao * 4;
  const qualidade = QUALIDADE.find(([re]) => re.test(nome));
  if (qualidade) p += qualidade[1];
  if (DE_BRINCADEIRA.test(nome)) p -= 45;

  // Desempate para a voz do próprio aparelho: o jogo é para usar offline, e
  // a voz de servidor emudece sem internet.
  if (v.localService) p += 3;
  return p;
}

// As vozes do idioma de agora, da melhor para a pior.
export function vozesDoIdioma() {
  if (!suporta()) return [];
  const alvo = idiomaInfo().fala.toLowerCase();
  const familia = alvo.split('-')[0];
  return speechSynthesis.getVoices()
    .map((v) => ({ voz: v, p: nota(v, alvo, familia) }))
    .filter((x) => x.p >= 0)
    .sort((a, b) => b.p - a.p)
    .map((x) => x.voz);
}

function voz() {
  const alvo = idiomaInfo().fala.toLowerCase();
  if (escolhidas[alvo] !== undefined) return escolhidas[alvo];

  const lista = vozesDoIdioma();
  // Lista vazia na primeira chamada é normal (o navegador ainda está
  // carregando): aí não guardamos nada e tentamos de novo depois.
  if (!lista.length) return null;

  const pedida = escolhaManual[alvo];
  escolhidas[alvo] = (pedida && lista.find((v) => v.name === pedida)) || lista[0] || null;
  return escolhidas[alvo];
}

// O nome da voz em uso, para mostrar no cantinho dos adultos.
export function nomeDaVoz() {
  return voz()?.name || '';
}

// A escolha do adulto. `null` volta para a melhor da lista.
export function escolherVoz(nome) {
  escolhaManual[idiomaInfo().fala.toLowerCase()] = nome || null;
  escolhidas = {};
  return nomeDaVoz();
}

// Restaura o que estava guardado no save, na abertura.
export function restaurarVozes(guardadas) {
  escolhaManual = { ...(guardadas || {}) };
  escolhidas = {};
}

export function canSpeak() {
  return suporta();
}

// Corta a fala em andamento sem desligar a voz — para fechar uma tela que
// estava sendo narrada (o livro da história) sem esperar a frase acabar.
export function stop() {
  if (suporta()) speechSynthesis.cancel();
}

export function isOn() {
  return ligado && canSpeak();
}

export function setOn(value) {
  ligado = !!value && canSpeak();
  if (!ligado) stop();
  return ligado;
}

// Fala um texto curto (o nome de um unicórnio, de uma pista, de um botão).
// Cada fala nova corta a anterior: a criança toca rápido em vários tiles e
// não dá para acumular uma fila de vozes.
// A última frase e quando ela começou. O botão tocado diz o próprio nome
// (guiarPelaVoz, no Game.js) e muitas vezes a tela que ele abre diz a mesma
// coisa logo em seguida ("Fases", o nome do unicórnio…): a segunda fala
// recomeçaria a primeira e a criança ouviria duas vezes.
let ultima = { texto: '', quando: 0 };
const REPETIDA_MS = 1500;

export function speak(text) {
  if (!isOn() || !text) return;
  const limpo = semEmoji(text);
  if (!limpo) return;
  const agora = performance.now();
  if (limpo === ultima.texto && agora - ultima.quando < REPETIDA_MS) return;
  ultima = { texto: limpo, quando: agora };
  falarComAparelho(limpo);
}

// Fala mesmo com a voz desligada. Só para o que a criança **precisa**
// ouvir e talvez ainda não saiba ler: o aviso de que o tempo do dia está
// acabando e a tela de quando ele acaba (ver telas/tempo.js).
export function falarSempre(text) {
  const limpo = semEmoji(text || '');
  if (limpo) falarComAparelho(limpo);
}

function falarComAparelho(text) {
  if (!suporta()) return;
  try {
    speechSynthesis.cancel();
    const fala = new SpeechSynthesisUtterance(String(text));
    fala.lang = idiomaInfo().fala;
    fala.rate = 0.95;
    fala.pitch = 1.15;
    const v = voz();
    if (v) fala.voice = v;
    speechSynthesis.speak(fala);
  } catch { /* voz é opcional */ }
}

// A lista de vozes chega de forma assíncrona no Chrome.
if (suporta()) speechSynthesis.addEventListener?.('voiceschanged', () => { escolhidas = {}; });
