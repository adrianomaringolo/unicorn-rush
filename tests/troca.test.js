// A troca de corações por chaves e baús, na loja.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TROCAS, trocarCoracoes } from '../src/game/troca.js';

const salvo = (coracoes) => ({ enfeites: { coracoes }, stats: { keys: 2 }, baus: 1 });

test('50 corações viram uma chave', () => {
  const save = salvo(120);
  assert.equal(trocarCoracoes(save, 'chave'), true);
  assert.equal(save.enfeites.coracoes, 70);
  assert.equal(save.stats.keys, 3);
  assert.equal(save.baus, 1);
});

test('500 corações viram um baú', () => {
  const save = salvo(500);
  assert.equal(TROCAS.bau.preco, 500);
  assert.equal(trocarCoracoes(save, 'bau'), true);
  assert.equal(save.enfeites.coracoes, 0);
  assert.equal(save.baus, 2);
  assert.equal(save.stats.keys, 2);
});

test('sem corações suficientes, nada muda', () => {
  const save = salvo(49);
  assert.equal(trocarCoracoes(save, 'chave'), false);
  assert.equal(trocarCoracoes(salvo(499), 'bau'), false);
  assert.equal(trocarCoracoes(save, 'inexistente'), false);
  assert.deepEqual(save, salvo(49));
});
