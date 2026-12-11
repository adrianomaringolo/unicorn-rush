// Os pedacinhos de texto que as telas usam (src/game/texto.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, formatSegundos, nomeDoPerfil } from '../src/game/texto.js';
import { setIdioma } from '../src/game/i18n.js';

test('o nome digitado não vira HTML', () => {
  assert.equal(escapeHtml(`<b onclick="x">Ana & 'Bia'</b>`), '&lt;b onclick=&quot;x&quot;&gt;Ana &amp; &#39;Bia&#39;&lt;/b&gt;');
  assert.equal(nomeDoPerfil({ name: '<i>Lu</i>' }), '&lt;i&gt;Lu&lt;/i&gt;');
});

test('perfil sem nome aparece como Amiguinho, no idioma do jogo', () => {
  setIdioma('pt-BR', { salvar: false });
  assert.equal(nomeDoPerfil({ name: null }), 'Amiguinho');
  assert.equal(nomeDoPerfil(undefined), 'Amiguinho');
  setIdioma('en', { salvar: false });
  assert.equal(nomeDoPerfil({ name: '' }), 'Friend');
  setIdioma('pt-BR', { salvar: false });
});

test('segundos: inteiro quando fecha redondo, vírgula ou ponto conforme o idioma', () => {
  setIdioma('pt-BR', { salvar: false });
  assert.equal(formatSegundos(9), '9');
  assert.equal(formatSegundos(9.04), '9');
  assert.equal(formatSegundos(12.84), '12,8');
  setIdioma('en', { salvar: false });
  assert.equal(formatSegundos(12.84), '12.8');
  setIdioma('pt-BR', { salvar: false });
});
