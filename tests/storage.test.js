// O que o jogo guarda no aparelho: perfis, cópia de segurança e o tempo de
// jogo por dia (src/game/storage.js). É o lugar onde um erro silencioso
// machuca mais: perder o progresso de uma criança, ou travar o jogo à toa.
import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { aparelhoNovo, abrirJogo, lido } from './aparelho.js';

const PERFIS = 'unicornrush-profiles';
const saveDe = (id) => `unicornrush-save:${id}`;

describe('perfis', () => {
  test('um aparelho novo ganha um perfil padrão, sem nome', async () => {
    const mapa = aparelhoNovo();
    const st = await abrirJogo();
    const lista = st.listProfiles();
    assert.equal(lista.length, 1);
    assert.equal(lista[0].name, null);
    assert.equal(st.activeProfile().id, lista[0].id);
    assert.ok(lido(mapa, PERFIS), 'o registro de perfis foi gravado');
  });

  test('o progresso de antes dos perfis vira o perfil padrão', async () => {
    const mapa = aparelhoNovo({ 'unicornrush-save': { stats: { keys: 7 } } });
    const st = await abrirJogo();
    assert.equal(st.getSave().stats.keys, 7);
    assert.equal(mapa.has('unicornrush-save'), false, 'a chave antiga sai');
  });

  test('criar, renomear, trocar e apagar', async () => {
    const mapa = aparelhoNovo();
    const st = await abrirJogo();
    const primeiro = st.activeProfile().id;
    const irmao = st.createProfile('Bia', '🦄');
    assert.equal(st.activeProfile().id, irmao, 'o perfil criado fica ativo');
    assert.ok(mapa.has(saveDe(irmao)), 'ele nasce com um save limpo');

    assert.equal(st.updateProfile(irmao, { name: 'Beatriz' }), true);
    assert.equal(st.listProfiles().find((p) => p.id === irmao).name, 'Beatriz');

    assert.equal(st.switchProfile('nao-existe'), false);
    assert.equal(st.switchProfile(primeiro), true);
    assert.equal(st.activeProfile().id, primeiro);

    st.deleteProfile(irmao);
    assert.equal(st.listProfiles().length, 1);
    assert.equal(mapa.has(saveDe(irmao)), false, 'apagar leva o save junto');
  });

  test('cada perfil abre o próprio save', async () => {
    aparelhoNovo();
    let st = await abrirJogo();
    st.update((s) => { s.stats.keys = 3; });
    const irmao = st.createProfile('Bia', '🦄');
    st = await abrirJogo();
    assert.equal(st.activeProfile().id, irmao);
    assert.equal(st.getSave().stats.keys, 0, 'o irmão não herda as chaves');
  });

  test('o modo teste não grava nada', async () => {
    const mapa = aparelhoNovo();
    const st = await abrirJogo();
    const chave = saveDe(st.activeProfile().id);
    st.update((s) => { s.stats.keys = 2; });
    st.setTestMode(true);
    st.update((s) => { s.stats.keys = 999; });
    assert.equal(lido(mapa, chave).stats.keys, 2);
  });
});

describe('cópia de segurança', () => {
  test('a cópia leva todos os perfis e o save de cada um', async () => {
    aparelhoNovo();
    const st = await abrirJogo();
    st.update((s) => { s.stats.keys = 4; });
    const irmao = st.createProfile('Bia', '🦄');
    const copia = st.exportarCopia('1.2.3');
    assert.equal(copia.formato, st.FORMATO_DA_COPIA);
    assert.equal(copia.jogo, '1.2.3');
    assert.equal(copia.perfis.list.length, 2);
    assert.equal(Object.keys(copia.saves).length, 2);
    assert.ok(copia.saves[irmao]);
    assert.equal(st.problemaDaCopia(copia), null);
  });

  test('recusa o que não é cópia do jogo', async () => {
    aparelhoNovo();
    const st = await abrirJogo();
    const boa = st.exportarCopia('x');
    assert.equal(st.problemaDaCopia(null), 'formato');
    assert.equal(st.problemaDaCopia({ formato: 'outro' }), 'formato');
    assert.equal(st.problemaDaCopia({ ...boa, perfis: { list: [] } }), 'perfis');
    assert.equal(st.problemaDaCopia({ ...boa, perfis: { list: [{ id: '../x' }] } }), 'perfis', 'id que vira outra chave');
    const demais = Array.from({ length: st.MAX_PROFILES + 1 }, (_, i) => ({ id: `p${i}` }));
    assert.equal(st.problemaDaCopia({ ...boa, perfis: { list: demais } }), 'perfis');
    assert.equal(st.problemaDaCopia({ ...boa, saves: null }), 'saves');
    assert.equal(st.importarCopia({ formato: 'outro' }), false);
  });

  test('restaurar troca tudo o que estava no aparelho', async () => {
    // A cópia vem de um aparelho...
    aparelhoNovo();
    let st = await abrirJogo();
    const ana = st.activeProfile().id;
    st.updateProfile(ana, { name: 'Ana' });
    st.update((s) => { s.stats.keys = 12; s.testMode = true; });
    const copia = JSON.parse(JSON.stringify(st.exportarCopia('x')));

    // ...e é restaurada em outro, que tinha outro perfil.
    const mapa = aparelhoNovo();
    st = await abrirJogo();
    const daqui = st.activeProfile().id;
    assert.equal(st.importarCopia(copia), true);
    assert.equal(mapa.has(saveDe(daqui)), false, 'o perfil que não está na cópia é apagado');
    assert.equal(lido(mapa, saveDe(ana)).testMode, false, 'o modo teste não viaja na cópia');

    st = await abrirJogo();
    assert.equal(st.activeProfile().name, 'Ana');
    assert.equal(st.getSave().stats.keys, 12);
  });
});

describe('tempo de jogo por dia', () => {
  // O dia é o do relógio do aparelho: o relógio de mentira deixa virar o dia.
  const DIA = new Date(2026, 11, 10, 15, 0, 0).getTime();
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: DIA }));
  afterEach(() => mock.timers.reset());

  const comLimite = async (minutos) => {
    aparelhoNovo();
    const st = await abrirJogo();
    const id = st.activeProfile().id;
    st.definirLimite(id, minutos);
    return { st, id };
  };

  test('sem limite, o tempo restante é infinito', async () => {
    aparelhoNovo();
    const st = await abrirJogo();
    const id = st.activeProfile().id;
    st.somarTempo(5000);
    const tempo = st.tempoDoPerfil(id);
    assert.equal(tempo.limite, null);
    assert.equal(tempo.restante, Infinity);
  });

  test('o jogado desconta do limite, e não passa de zero', async () => {
    const { st, id } = await comLimite(15);
    st.somarTempo(60);
    assert.equal(st.tempoDoPerfil(id).restante, 14 * 60);
    st.somarTempo(20 * 60);
    assert.equal(st.tempoDoPerfil(id).restante, 0);
  });

  test('o tempo extra vale só hoje e reabre o aviso', async () => {
    const { st, id } = await comLimite(15);
    st.somarTempo(15 * 60);
    st.marcarAvisoDeTempo(id);
    st.darTempoExtra(id, 30);
    let tempo = st.tempoDoPerfil(id);
    assert.equal(tempo.restante, 30 * 60);
    assert.equal(tempo.avisado, false, 'o aviso dos 2 minutos volta a valer');

    mock.timers.tick(24 * 60 * 60 * 1000);   // amanhã
    tempo = st.tempoDoPerfil(id);
    assert.equal(tempo.extra, 0);
    assert.equal(tempo.segundos, 0, 'virou o dia, o uso começa do zero');
    assert.equal(tempo.restante, 15 * 60);
  });

  test('o aviso fica marcado até mudar o limite', async () => {
    const { st, id } = await comLimite(15);
    st.marcarAvisoDeTempo(id);
    assert.equal(st.tempoDoPerfil(id).avisado, true);
    st.definirLimite(id, 30);
    assert.equal(st.tempoDoPerfil(id).avisado, false);
  });

  test('zerar o tempo de hoje', async () => {
    const { st, id } = await comLimite(15);
    st.somarTempo(10 * 60);
    st.darTempoExtra(id, 15);
    st.zerarTempoDeHoje(id);
    const tempo = st.tempoDoPerfil(id);
    assert.equal(tempo.segundos, 0);
    assert.equal(tempo.extra, 0);
  });

  test('o tempo é de cada perfil', async () => {
    const { st, id } = await comLimite(15);
    st.somarTempo(10 * 60);
    const irmao = st.createProfile('Bia', '🦄');
    assert.equal(st.tempoDoPerfil(irmao).segundos, 0);
    assert.equal(st.tempoDoPerfil(irmao).limite, null, 'o limite não passa para o irmão');
    assert.equal(st.tempoDoPerfil(id).segundos, 10 * 60);
  });

  test('o limite sobrevive a "Recomeçar do zero" e a reabrir o jogo', async () => {
    const { st, id } = await comLimite(45);
    st.somarTempo(60);
    st.resetSave();
    const depois = await abrirJogo();
    assert.equal(depois.tempoDoPerfil(id).limite, 45);
    assert.equal(depois.tempoDoPerfil(id).segundos, 60);
  });

  test('a cópia leva o limite junto', async () => {
    const { st, id } = await comLimite(30);
    const copia = JSON.parse(JSON.stringify(st.exportarCopia('x')));
    aparelhoNovo();
    const outro = await abrirJogo();
    outro.importarCopia(copia);
    assert.equal(outro.tempoDoPerfil(id).limite, 30);
  });
});
