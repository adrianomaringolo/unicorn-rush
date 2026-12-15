// Os unicórnios extras (`extra: true`, ver characters.js) e o poder do Elfo.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_LIST, CHARACTERS, CHARACTER_SLOTS, hoverTime, isExtra } from '../src/models/characters.js';
import { TRACKS } from '../src/game/tracks.js';
import { PRATEADAS } from '../src/models/figurinhasNovas.js';
import * as cap from '../src/game/capitulos.js';

describe('extras', () => {
  test('todo extra é do pacote pago, tem preço e não é conquistado', () => {
    const extras = CHARACTER_LIST.filter(isExtra);
    assert.ok(extras.length >= 1);
    for (const c of extras) {
      assert.ok(cap.unicornioDoCap2(c.id), `${c.id} fora do capítulo 2`);
      assert.ok(c.price > 0 && !c.earned, c.id);
    }
  });

  test('o elenco principal continua cabendo nos espaços da grade', () => {
    assert.ok(CHARACTER_LIST.filter((c) => !c.extra).length <= CHARACTER_SLOTS);
  });

  test('todo unicórnio tem figurinha prateada e pistas que existem', () => {
    for (const c of CHARACTER_LIST) {
      assert.ok(PRATEADAS.some(([id]) => id === c.id), `${c.id} sem prateada`);
      for (const pista of c.fast || []) assert.ok(TRACKS[pista], `${c.id}: ${pista}`);
    }
  });
});

describe('Elfo: pairar no segundo pulo', () => {
  test('quanto mais rápido, mais tempo no ar', () => {
    const elfo = CHARACTERS.elfo;
    assert.equal(hoverTime(elfo, 0), elfo.hover.min);
    assert.equal(hoverTime(elfo, 1), elfo.hover.max);
    assert.ok(hoverTime(elfo, 0.5) > hoverTime(elfo, 0.2));
    assert.equal(hoverTime(elfo, 9), elfo.hover.max);     // passou do limite
  });

  test('quem não tem o poder não paira', () => {
    assert.equal(hoverTime(CHARACTERS.uni, 1), 0);
  });
});
