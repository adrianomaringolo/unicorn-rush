// O relógio do tempo de jogo (src/game/tempo.js): conta só com o jogo à
// vista, nunca no modo teste, e um buraco (aparelho dormindo) não vira
// tempo jogado.
import { test, before, beforeEach, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { aparelhoNovo } from './aparelho.js';

// Uma página de mentira: só o que o relógio usa.
const ouvintes = [];
globalThis.document = {
  visibilityState: 'visible',
  addEventListener: (nome, f) => { if (nome === 'visibilitychange') ouvintes.push(f); },
};
const esconder = (escondido) => {
  document.visibilityState = escondido ? 'hidden' : 'visible';
  ouvintes.forEach((f) => f());
};

let st;
let id;
let chamadas = 0;
before(async () => {
  mock.timers.enable({ apis: ['Date', 'setInterval'], now: new Date(2026, 11, 10, 15).getTime() });
  aparelhoNovo();
  // O relógio usa o storage.js normal (sem `?abertura`): é o mesmo módulo aqui.
  st = await import('../src/game/storage.js');
  id = st.activeProfile().id;
  const { iniciarRelogio } = await import('../src/game/tempo.js');
  iniciarRelogio(() => { chamadas++; });
});
after(() => mock.timers.reset());
beforeEach(() => { st.zerarTempoDeHoje(id); st.setTestMode(false); esconder(false); });

// O tempo passando de verdade: um passo do relógio (5 s) de cada vez. Um
// `tick` grande só pularia o relógio direto para o fim, que é justamente
// o "aparelho dormindo" do último teste.
const andar = (ms) => { for (let i = 0; i < ms / 5000; i++) mock.timers.tick(5000); };

const segundos = () => Math.round(st.tempoDoPerfil(id).segundos);

test('conta o tempo com o jogo à vista', () => {
  const antes = chamadas;
  andar(60_000);
  assert.equal(segundos(), 60);
  assert.ok(chamadas > antes, 'e avisa o jogo a cada passo, para ele conferir o limite');
});

test('não conta com o jogo escondido', () => {
  andar(10_000);
  esconder(true);
  andar(5 * 60_000);
  esconder(false);
  andar(10_000);
  assert.equal(segundos(), 20);
});

test('não conta no modo teste', () => {
  st.setTestMode(true);
  andar(60_000);
  assert.equal(segundos(), 0);
});

test('o aparelho dormindo não vira tempo jogado', () => {
  // O intervalo atrasou: o relógio andou 10 minutos entre um passo e outro.
  mock.timers.setTime(Date.now() + 10 * 60_000);
  mock.timers.tick(5_000);
  assert.ok(segundos() <= 15, `somou ${segundos()} s de uma vez`);
});

test('não conta escondido nem quando o navegador esquece de avisar', () => {
  // Alguns navegadores escondem a página sem disparar o visibilitychange:
  // o próprio passo do relógio confere se o jogo está à vista.
  document.visibilityState = 'hidden';
  andar(60_000);
  assert.equal(segundos(), 0);
});
