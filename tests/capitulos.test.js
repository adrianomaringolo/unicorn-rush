// Os capítulos (src/game/capitulos.js): o que o grátis esconde e, sobretudo,
// que quem já jogava antes dos capítulos continua com tudo aberto.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { aparelhoNovo, abrirJogo } from './aparelho.js';
import { CHARACTER_LIST, CHARACTERS } from '../src/models/characters.js';
import { TRACK_LIST, TRACKS } from '../src/game/tracks.js';
import { ENFEITES } from '../src/models/accessories.js';
import { DESENHOS } from '../src/game/pintura.js';
import { storyPages, STORY, STORY_CAP1 } from '../src/game/story.js';
import * as cap from '../src/game/capitulos.js';

const CHAVE = 'unicornrush-capitulos';

describe('quem já tem save', () => {
  test('aparelho novo começa no capítulo 1', async () => {
    const mapa = aparelhoNovo();
    await abrirJogo();
    assert.equal(cap.capituloAberto(), 1);
    assert.equal(mapa.get(CHAVE), '1');
  });

  test('save de antes dos perfis abre tudo', async () => {
    const mapa = aparelhoNovo({ 'unicornrush-save': { stats: { keys: 7 } } });
    await abrirJogo();
    assert.equal(cap.capituloAberto(), 2);
    assert.equal(mapa.get(CHAVE), '2');
  });

  test('perfil já criado abre tudo', async () => {
    aparelhoNovo({
      'unicornrush-profiles': { activeId: 'p1', list: [{ id: 'p1', name: 'Ana', avatar: '🦄' }] },
      'unicornrush-save:p1': { stats: { keys: 3 } },
    });
    await abrirJogo();
    assert.equal(cap.capituloAberto(), 2);
  });

  test('a marca já gravada vale: o aparelho novo não vira "antigo" na segunda abertura', async () => {
    aparelhoNovo();
    await abrirJogo();               // primeira abertura: cria perfil, marca 1
    await abrirJogo();               // segunda: já existe perfil, mas a marca manda
    assert.equal(cap.capituloAberto(), 1);
  });

  test('a cópia leva a marca; cópia antiga (sem marca) abre tudo; nunca fecha o que estava aberto', async () => {
    aparelhoNovo();
    const st = await abrirJogo();
    assert.equal(st.exportarCopia('x').capitulos, 1);
    const copia = st.exportarCopia('x');
    delete copia.capitulos;
    st.importarCopia(copia);
    assert.equal(cap.capituloAberto(), 2);
    const doCap1 = { ...st.exportarCopia('x'), capitulos: 1 };
    st.importarCopia(doCap1);
    assert.equal(cap.capituloAberto(), 2);
  });
});

describe('o que o capítulo 1 mostra', () => {
  test('11 pistas e 10 unicórnios, sem o Eco', async () => {
    aparelhoNovo();
    await abrirJogo();
    assert.deepEqual(cap.pistasAbertas(TRACK_LIST).map((p) => p.id), [
      'campo', 'doces', 'vilarejo', 'ceu', 'frutas', 'praia', 'oceano', 'noite', 'geada', 'vulcao', 'parque']);
    const unis = cap.unicorniosAbertos(CHARACTER_LIST).map((c) => c.id);
    assert.equal(unis.length, 10);
    assert.ok(unis.includes('floco') && !unis.includes('coco') && !unis.includes('eco'));
  });

  test('as listas do capítulo 2 só têm ids que existem', () => {
    for (const id of cap.PISTAS_CAP2) assert.ok(TRACKS[id], id);
    for (const id of cap.UNICORNIOS_CAP2) assert.ok(CHARACTERS[id], id);
    assert.equal(cap.PISTAS_CAP2.length + 11, TRACK_LIST.length);
    assert.equal(cap.UNICORNIOS_CAP2.length + 10, CHARACTER_LIST.length);
  });

  test('28 enfeites, quatro por parte do corpo, sem os de época', async () => {
    aparelhoNovo();
    await abrirJogo();
    const ids = new Set(ENFEITES.map((e) => e.id));
    for (const id of cap.ENFEITES_CAP1) assert.ok(ids.has(id), id);
    const abertos = cap.enfeitesAbertos(ENFEITES);
    assert.equal(abertos.length, 28);
    assert.ok(abertos.every((e) => !e.natal && !e.halloween));
    const porVaga = {};
    for (const e of abertos) porVaga[e.vaga] = (porVaga[e.vaga] || 0) + 1;
    assert.deepEqual(Object.values(porVaga), Array(7).fill(4));
  });

  test('só as figurinhas de objetos', async () => {
    aparelhoNovo();
    await abrirJogo();
    assert.equal(cap.soObjetos(), true);
  });

  test('os desenhos: só unicórnios e pistas livres', async () => {
    aparelhoNovo();
    await abrirJogo();
    const abertos = DESENHOS.filter(cap.desenhoDoCapitulo).map((d) => d.id);
    assert.ok(abertos.includes('uni') && abertos.includes('floco-gelo') && abertos.includes('cena-parque'));
    assert.ok(abertos.includes('cena-coletaveis'), 'as cenas sem pista continuam');
    for (const id of ['coco-praia', 'eco-torre', 'cena-espaco', 'cena-selva']) assert.ok(!abertos.includes(id), id);
  });

  test('com o capítulo 2 aberto, tudo volta', async () => {
    aparelhoNovo({ 'unicornrush-save': {} });
    await abrirJogo();
    assert.equal(cap.pistasAbertas(TRACK_LIST).length, TRACK_LIST.length);
    assert.equal(cap.unicorniosAbertos(CHARACTER_LIST).length, CHARACTER_LIST.length);
    assert.equal(cap.enfeitesAbertos(ENFEITES).length, ENFEITES.length);
    assert.equal(cap.soObjetos(), false);
    assert.equal(DESENHOS.filter(cap.desenhoDoCapitulo).length, DESENHOS.length);
  });
});

describe('a página que fecha o capítulo 1', () => {
  test('entra no livro só quando pedida, sem foto, terminando em pergunta', () => {
    assert.equal(storyPages(false, false).length, STORY.length);
    const livro = storyPages(false, true);
    assert.equal(livro.length, STORY.length + 1);
    const ultima = livro[livro.length - 1];
    assert.equal(ultima, STORY_CAP1[0]);
    assert.equal(ultima.image, null);
    assert.match(ultima.text, /\?$/);
    assert.equal(ultima.modelo, 'interrogacao');
    assert.equal(ultima.art, undefined, 'sem desenho: só o modelo 3D');
  });

  test('o fim de verdade vence a página do capítulo 1', () => {
    assert.ok(!storyPages(true, true).includes(STORY_CAP1[0]));
  });
});
