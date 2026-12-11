// As miniaturas dos enfeites são arquivos prontos (assets/enfeites/), gravados
// por `npm run gravar-enfeites`. Enfeite novo sem miniatura gravada cairia na
// foto tirada no celular — que é justamente o que pesava.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ENFEITES } from '../src/models/accessories.js';
import { FIGURINHAS } from '../src/models/stickers.js';
import { TRACK_LIST } from '../src/game/tracks.js';

test('todo enfeite tem a miniatura gravada e no cache offline', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const semArquivo = ENFEITES.filter((e) => !existsSync(new URL(`../assets/enfeites/${e.id}.webp`, import.meta.url)));
  assert.deepEqual(semArquivo.map((e) => e.id), [], 'rode: npm run gravar-fotos');
  const foraDoSw = ENFEITES.filter((e) => !sw.includes(`'./assets/enfeites/${e.id}.webp'`));
  assert.deepEqual(foraDoSw.map((e) => e.id), [], 'acrescente em SHELL, no sw.js');
});

test('toda pista e toda figurinha tem a foto gravada (as pistas, no cache offline)', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const existe = (pasta, id) => existsSync(new URL(`../assets/${pasta}/${id}.webp`, import.meta.url));
  assert.deepEqual(TRACK_LIST.filter((p) => !existe('pistas', p.id)).map((p) => p.id), [], 'rode: npm run gravar-fotos');
  assert.deepEqual(FIGURINHAS.filter((f) => !existe('figurinhas', f.id)).map((f) => f.id), [], 'rode: npm run gravar-fotos');
  assert.deepEqual(TRACK_LIST.filter((p) => !sw.includes(`'./assets/pistas/${p.id}.webp'`)).map((p) => p.id), [], 'acrescente em SHELL, no sw.js');
});
