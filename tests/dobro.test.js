// O Dobro (power-up) no lugar do Desacelerador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POWERUPS } from '../src/models/powerups.js';
import { LESSONS } from '../src/game/tutorial.js';
import { ICON_FILES } from '../src/game/icons.js';

test('o Dobro existe, vale o dobro e dura como os outros', () => {
  assert.equal(POWERUPS.double.multiplier, 2);
  assert.equal(POWERUPS.double.duration, 8);
  assert.equal(POWERUPS.slow, undefined);
});

test('o Aprender ensina o Dobro e não fala mais do Desacelerador', () => {
  const objetos = LESSONS.flatMap((l) => (l.itens || []).map((i) => i.o));
  assert.ok(objetos.includes('double'));
  assert.ok(!objetos.includes('slow'));
});

test('o ícone do Dobro está na lista do cache offline', () => {
  assert.ok(ICON_FILES.some((f) => f.endsWith('multiply.svg')));
});

test('quem subiu o nível do Desacelerador chega com ele no Dobro', async () => {
  const { aparelhoNovo, abrirJogo } = await import('./aparelho.js');
  aparelhoNovo({ 'unicornrush-save': { powerLevels: { slow: 4 }, stats: { powers: { slow: 9 } } } });
  const st = await abrirJogo();
  const save = st.getSave();
  assert.equal(save.powerLevels.double, 4);
  assert.equal(save.powerLevels.slow, undefined);
  assert.equal(save.stats.powers.double, 9);
});
