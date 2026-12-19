// A nova chance: 300 corações compram a volta à corrida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHANCE, podeComprarChance, comprarChance } from '../src/game/chance.js';

const salvo = (coracoes) => ({ enfeites: { coracoes } });

test('300 corações pagam a chance, e sobra o resto', () => {
  const save = salvo(350);
  assert.equal(CHANCE.preco, 300);
  assert.equal(comprarChance(save), true);
  assert.equal(save.enfeites.coracoes, 50);
});

test('com 299 corações, nada muda', () => {
  const save = salvo(299);
  assert.equal(podeComprarChance(save), false);
  assert.equal(comprarChance(save), false);
  assert.deepEqual(save, salvo(299));
});

test('é uma chance só por corrida', () => {
  const save = salvo(1000);
  assert.equal(comprarChance(save, 1), false);
  assert.equal(save.enfeites.coracoes, 1000);
});

test('save sem carteira não quebra', () => {
  assert.equal(podeComprarChance({}), false);
});

test('a vida extra não é prêmio de baú: ela não tem nível para subir', async () => {
  const { readFileSync } = await import('node:fs');
  const bau = readFileSync(new URL('../src/game/telas/bau.js', import.meta.url), 'utf8');
  assert.match(bau, /POWERUP_LIST\.filter\(\(power\) => power\.id !== 'life'\)/);
});
