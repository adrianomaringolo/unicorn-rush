// Tudo o que o jogo lembra entre uma sessão e outra fica aqui, num único
// registro no localStorage: escolhas, recordes, vitórias e as contagens.
//
// Guardar tudo junto (em vez de uma chave por assunto) facilita crescer o
// save sem espalhar `localStorage.getItem` pelo código.
//
// Mais de uma criança pode dividir o mesmo aparelho, e cada uma tem o seu
// save — ver "Perfis", mais abaixo.

import { CHARACTERS, CHARACTER_LIST } from '../models/characters.js';
// Importado aqui de propósito: a marca dos capítulos precisa ser decidida
// antes de o perfil padrão (logo abaixo) nascer — ver capitulos.js.
import { iniciarCapitulos, capituloAberto, abrirCapituloSeMaior } from './capitulos.js';

iniciarCapitulos();

const LEGACY_KEY = 'unicornrush-save';       // de antes de existirem perfis
const PROFILES_KEY = 'unicornrush-profiles';
const saveKeyFor = (id) => `unicornrush-save:${id}`;

const DEFAULTS = {
  version: 1,
  // `vistaFases`: as fases como trilha (o caminho com o unicórnio) ou grade.
  choices: { character: 'uni', track: 'campo', mode: 'baby', difficulty: 'medio', vistaFases: 'trilha' },
  // `null` = ainda não escolheu. É o que faz a tela de idioma aparecer uma
  // vez só, na primeira abertura (ver Game.showFirstScreen).
  idioma: null,
  // A missão do dia e o baú arco-íris (ver src/game/missao.js): o progresso
  // de hoje, a sequência de dias cumpridos e os baús guardados para abrir.
  missao: null,
  sequencia: { dias: 0, ultimo: null },
  baus: 0,
  // A versão que a pessoa mandou ignorar no convite de atualização. Guardar
  // *qual* (e não só "ignorou") é o que faz o convite voltar quando sair
  // uma versão mais nova ainda.
  updateIgnorada: null,
  muted: false,
  speech: false,         // ler os nomes em voz alta (para quem ainda não lê)
  // A voz escolhida pelo adulto, por idioma: { 'pt-BR': 'Luciana' }. Vazio
  // = a melhor que o aparelho tiver (ver speech.js).
  vozes: {},
  testMode: false,       // modo teste: tudo liberado e nada é guardado
  storySeen: false,      // a história já foi contada uma vez?
  storyEndSeen: false,   // e o fim dela, que só abre depois das 12 fases?
  storyCap1Seen: false,  // e a página que fecha o capítulo 1 (ver capitulos.js)?
  babyLevel: 1,          // sobe a cada vitória no modo Livre e aumenta a meta
  // Progresso das fases, uma entrada por pista: { campo: { unlocked, done } }.
  // Cada pista tem o seu caminho de doze fases, então comprar uma pista nova
  // abre um caminho inteiro.
  levels: {},
  shop: {
    characters: [],      // unicórnios já trocados por chaves mágicas
    tracks: [],          // pistas já trocadas por chaves mágicas
  },
  // O nível de evolução de cada power-up (nunca desce, sem teto) — o jeito
  // de continuar gastando chaves depois de já ter todo mundo (ver
  // Game.showPowerShop e POWER_LEVEL_PERCENT em models/powerups.js).
  powerLevels: { shield: 0, magnet: 0, boost: 0, feather: 0, clone: 0, double: 0, bomb: 0 },
  // Os enfeites (models/accessories.js). `coracoes` é a carteira deles: cada
  // coração pego entra aqui **além** de contar para a próxima chave, e
  // gastar daqui não tira chave nenhuma. `null` = save de antes dos
  // enfeites; ele nasce com todos os corações que a criança já juntou (ver
  // `migrateEnfeites`). `meus` são os comprados (valem para todos os
  // unicórnios) e `vestindo` o que cada um está usando:
  // { uni: { cabeca: 'coroa', rosto: null, pescoco: 'colar' } }.
  enfeites: { coracoes: null, meus: [], vestindo: {} },
  // O álbum (models/stickers.js): quantas vezes cada figurinha foi pega,
  // { 'selva-parrot': 1 }. Quem não está aqui ainda falta.
  figurinhas: {},
  // As páginas de colorir (src/game/pintura.js): a cor de cada área,
  // { 'uni-campo': { areas: 107, cores: { 12: 3 } } }.
  pinturas: {},
  // A pintura por números (src/game/pinturaNumeros.js), no mesmo formato,
  // mas com o índice na paleta do gabarito da página. É outra folha: pintar
  // por números não mexe na pintura livre do mesmo desenho.
  pinturasNumeros: {},
  // O último modo escolhido na grade de pintar: 'livre' ou 'numeros'.
  pinturaModo: 'livre',
  stats: {
    runs: 0,             // corridas começadas
    wins: 0,             // metas do modo Livre completadas
    hearts: 0,           // corações somados em todas as corridas
    items: 0,            // itens (corações + estrelas) coletados
    keys: 0,             // chaves mágicas guardadas (a moeda do jogo)
    heartsToKey: 0,      // corações juntados para a próxima chave (0…49)
    bests: {},           // melhor pontuação por modo
    distances: {},       // maior distância por modo (vira a faixa do recorde)
    plays: {},           // corridas por pista
    chars: {},           // corridas por personagem
    powers: {},          // power-ups pegos, por tipo
  },
};

const clone = (value) => JSON.parse(JSON.stringify(value));

// Junta o que está salvo com os valores padrão, para um save antigo
// continuar funcionando quando aparece um campo novo.
function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return clone(base);
  const out = clone(base);
  for (const [key, value] of Object.entries(saved)) {
    out[key] = value && typeof value === 'object' && !Array.isArray(value)
      ? merge(base[key] ?? {}, value)
      : value;
  }
  return out;
}

// Versões antigas do jogo guardavam uma chave por assunto.
function migrateOldKeys(save) {
  const old = {
    character: localStorage.getItem('unicornrush-character'),
    track: localStorage.getItem('unicornrush-track'),
    mode: localStorage.getItem('unicornrush-mode'),
    muted: localStorage.getItem('unicornrush-muted'),
    bests: localStorage.getItem('unicornrush-bests'),
  };
  if (!Object.values(old).some(Boolean)) return save;

  if (old.character) save.choices.character = old.character;
  if (old.track) save.choices.track = old.track;
  if (old.mode) save.choices.mode = old.mode;
  if (old.muted) save.muted = old.muted === '1';
  if (old.bests) {
    try { save.stats.bests = { ...save.stats.bests, ...JSON.parse(old.bests) }; } catch { /* ignora */ }
  }
  for (const key of ['character', 'track', 'mode', 'muted', 'bests', 'best']) {
    localStorage.removeItem(`unicornrush-${key}`);
  }
  return save;
}

// Antes as fases eram uma sequência só, sem pista: { unlocked, done }. Quem
// já tinha progresso fica com ele no Campo, que é a pista que vem liberada.
function migrateFlatLevels(save) {
  const levels = save.levels || {};
  if (typeof levels.unlocked !== 'number') return save;
  save.levels = { campo: { unlocked: levels.unlocked, done: levels.done || {} } };
  return save;
}

// Quem já jogava antes dos enfeites chega com a carteira de corações cheia
// de tudo o que juntou até hoje: esses corações foram pegos de verdade, e
// começar do zero faria parecer que o jogo esqueceu.
function migrateEnfeites(save) {
  if (typeof save.enfeites.coracoes !== 'number') save.enfeites.coracoes = save.stats.hearts || 0;
  return save;
}

// O Desacelerador deu lugar ao Dobro: quem tinha gasto chaves subindo o nível
// dele chega com esse nível no Dobro, e as contas de quantos já pegou também.
function migrateDobro(save) {
  const niveis = save.powerLevels;
  if (niveis && 'slow' in niveis) {
    niveis.double = Math.max(niveis.double || 0, niveis.slow || 0);
    delete niveis.slow;
  }
  const pegos = save.stats?.powers;
  if (pegos && 'slow' in pegos) {
    pegos.double = (pegos.double || 0) + (pegos.slow || 0);
    delete pegos.slow;
  }
  return save;
}

function readFrom(key) {
  try {
    const save = merge(DEFAULTS, JSON.parse(localStorage.getItem(key)));
    return migrateDobro(migrateEnfeites(migrateFlatLevels(migrateOldKeys(save))));
  } catch {
    return clone(DEFAULTS);   // aba anônima, save corrompido…
  }
}

// --- Perfis -------------------------------------------------------------
//
// Cada perfil é só um nome e um avatar (`{ id, name, avatar }`) guardados à
// parte do save de verdade — trocar de perfil não lê nem escreve o save, só
// diz qual dos vários usar. Quem lê o save de fato é `readFrom`, acima, na
// chave `unicornrush-save:<id>`.
//
// Ninguém precisa digitar nada antes de jogar: assim que o jogo abre e não
// existe nenhum perfil ainda, um perfil **padrão** nasce sozinho, logo
// abaixo, adotando o que já estava na chave antiga — progresso de verdade,
// se havia, ou só os padrões, se o jogo era novo. `name: null` marca que
// ele ainda não tem um nome de verdade escolhido; a tela mostra um
// nome-modelo traduzido até alguém editar (ver `Game.showCreateProfile`).
// O avatar padrão é o do personagem que já estava escolhido — para quem já
// jogava, é literalmente "ele mesmo".
//
// Editar nome e avatar, criar mais perfis (irmãos, no mesmo aparelho) e
// trocar entre eles é tudo coisa de depois, pelo trocador no hub — nunca
// obrigatório.
function readProfiles() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PROFILES_KEY));
    if (parsed && Array.isArray(parsed.list)) return parsed;
  } catch { /* nenhum perfil ainda */ }
  return { activeId: null, list: [] };
}

function writeProfiles(data) {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(data)); } catch { /* sem espaço */ }
}

const novoId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Um tablet muda de mão entre irmãos, não entre uma sala de aula inteira —
// seis já cobre famílias grandes sem a grade do trocador virar uma lista
// para rolar.
export const MAX_PROFILES = 6;

let profiles = readProfiles();

if (profiles.list.length === 0) {
  const id = novoId();
  const dados = readFrom(LEGACY_KEY);
  try { localStorage.setItem(saveKeyFor(id), JSON.stringify(dados)); } catch { /* sem espaço */ }
  try { localStorage.removeItem(LEGACY_KEY); } catch { /* nada a apagar */ }
  const avatar = CHARACTERS[dados.choices?.character]?.emoji || CHARACTER_LIST[0].emoji;
  profiles = { activeId: id, list: [{ id, name: null, avatar }] };
  writeProfiles(profiles);
}

export function listProfiles() {
  return profiles.list;
}

export function activeProfile() {
  return profiles.list.find((p) => p.id === profiles.activeId) || null;
}

// O que o cartão de cada perfil mostra no trocador: as fases vencidas e as
// chaves guardadas. Lê o save do perfil sem carregá-lo como o ativo.
export function resumoDoPerfil(id) {
  const s = readFrom(saveKeyFor(id));
  const fases = Object.values(s.levels || {})
    .reduce((total, p) => total + Object.keys(p.done || {}).length, 0);
  return { fases, chaves: s.stats?.keys || 0 };
}

// Cria um perfil novo (um irmão) e já deixa ele ativo, começando de um save
// limpo — é gente diferente. Precisa de `location.reload()` logo depois —
// ver o comentário em `switchProfile`.
export function createProfile(name, avatar) {
  const id = novoId();
  try { localStorage.setItem(saveKeyFor(id), JSON.stringify(clone(DEFAULTS))); } catch { /* sem espaço */ }
  profiles = { activeId: id, list: [...profiles.list, { id, name, avatar }] };
  writeProfiles(profiles);
  return id;
}

// Muda nome e/ou avatar de um perfil que já existe. Não mexe no save dele
// nem precisa de `location.reload()` — nada além do registro de perfis
// muda, e quem chama já pode remontar a tela na hora.
export function updateProfile(id, { name, avatar } = {}) {
  const i = profiles.list.findIndex((p) => p.id === id);
  if (i === -1) return false;
  const lista = [...profiles.list];
  lista[i] = {
    ...lista[i],
    ...(name !== undefined ? { name } : {}),
    ...(avatar !== undefined ? { avatar } : {}),
  };
  profiles = { ...profiles, list: lista };
  writeProfiles(profiles);
  return true;
}

// Só troca qual perfil está ativo — não muda nada no save de ninguém. Quem
// chama isto precisa dar um `location.reload()` em seguida: o `save`
// carregado abaixo é fixado na abertura do jogo, e um perfil novo tem um
// save diferente por completo (progresso, idioma, tudo) — remontar tudo
// em cima do que já estava na tela seria pedir para algo ficar por
// atualizar. Um recarregamento de verdade, e não a cortina de mentira que
// a troca de idioma usa, é o que garante que nada do perfil antigo
// sobra por engano.
export function switchProfile(id) {
  if (!profiles.list.some((p) => p.id === id)) return false;
  profiles = { ...profiles, activeId: id };
  writeProfiles(profiles);
  return true;
}

// Apaga um perfil e o save de verdade dele — coisa do cantinho dos
// adultos, nunca da criança: é a única ação do jogo que perde progresso
// para sempre, sem volta. Apagar o perfil ativo deixa outro (o primeiro
// que sobrar) no lugar, ou nenhum, se era o único — aí o bootstrap do
// próximo carregamento cria um perfil padrão sozinho, do mesmo jeito que
// cria num aparelho novo (ver o topo deste arquivo). Como troca quem está
// ativo, precisa do mesmo `location.reload()` de `switchProfile`.
export function deleteProfile(id) {
  if (!profiles.list.some((p) => p.id === id)) return false;
  const lista = profiles.list.filter((p) => p.id !== id);
  try { localStorage.removeItem(saveKeyFor(id)); } catch { /* nada a apagar */ }
  profiles = { activeId: profiles.activeId === id ? (lista[0]?.id ?? null) : profiles.activeId, list: lista };
  writeProfiles(profiles);
  return true;
}

// A chave de onde este save vem: a do perfil ativo — sempre existe um a
// esta altura, por causa do perfil padrão logo acima.
const KEY = saveKeyFor(profiles.activeId);

const save = readFrom(KEY);

export function getSave() {
  return save;
}

export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch { /* sem espaço ou modo anônimo: o jogo continua, só não lembra */ }
}

// Uso: update((s) => { s.stats.runs += 1; })
// No modo teste o save da sessão continua mudando — chaves entram, fases
// abrem, a corrida funciona igual —, mas nada disso é escrito no aparelho.
// Ao recarregar, tudo volta a ser o que era.
// Só existe em localhost: num aparelho de verdade (o site publicado, o app)
// o modo teste nem aparece, e uma marca antiga que sobrou no save é ignorada.
// Fora do navegador (testes automáticos) não há `location`, e vale.
export function modoTestePermitido() {
  if (typeof location === 'undefined') return true;
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
}

let testMode = modoTestePermitido() && !!save.testMode;

export function isTestMode() {
  return testMode;
}

// A chave do modo teste é a única coisa que ele grava. E ela é escrita
// direto no que está guardado, sem passar pelo `save` da sessão — que no
// modo teste está sujo de propósito e não pode ir para o disco.
export function setTestMode(on) {
  if (!modoTestePermitido()) return false;
  let guardado = {};
  try { guardado = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* save novo */ }
  guardado.testMode = !!on;
  try { localStorage.setItem(KEY, JSON.stringify(guardado)); } catch { /* sem espaço */ }
  testMode = !!on;
  return testMode;
}

export function update(change) {
  change(save);
  if (testMode) return;
  persist();
}

export function resetSave() {
  Object.assign(save, clone(DEFAULTS));
  persist();
}

// --- Cópia de segurança -------------------------------------------------
//
// Tudo o que o jogo lembra mora no localStorage deste navegador: trocar de
// celular ou limpar os dados do site apagava figurinhas, enfeites, chaves e
// fases. A cópia é um arquivo JSON com **todos os perfis** do aparelho (o
// registro e o save de cada um), que o adulto guarda e restaura no cantinho
// dele (ver Game.guardarCopia e Game.restaurarCopia).
//
// Lê do que está gravado, e não do `save` da sessão: no modo teste a sessão
// está suja de propósito (ver `update`).
export const FORMATO_DA_COPIA = 'unicornrush-copia';

export function exportarCopia(versaoDoJogo) {
  const saves = {};
  for (const perfil of profiles.list) {
    try { saves[perfil.id] = JSON.parse(localStorage.getItem(saveKeyFor(perfil.id))); } catch { /* save ilegível */ }
  }
  return {
    formato: FORMATO_DA_COPIA,
    versao: 1,
    jogo: versaoDoJogo,
    feitaEm: new Date().toISOString(),
    perfis: profiles,
    saves,
    capitulos: capituloAberto(),
  };
}

// Confere se um objeto lido de um arquivo é uma cópia que dá para usar.
// Devolve uma mensagem curta do problema, ou null se está tudo certo.
export function problemaDaCopia(dados) {
  if (!dados || dados.formato !== FORMATO_DA_COPIA) return 'formato';
  const lista = dados.perfis?.list;
  if (!Array.isArray(lista) || !lista.length || lista.length > MAX_PROFILES) return 'perfis';
  if (lista.some((p) => typeof p?.id !== 'string' || !/^[\w-]{1,40}$/.test(p.id))) return 'perfis';
  if (!dados.saves || typeof dados.saves !== 'object') return 'saves';
  return null;
}

// Troca tudo o que está no aparelho pelo que veio na cópia. Os perfis que
// existiam aqui e não estão na cópia são apagados — a cópia é o retrato do
// aparelho inteiro, não um a mais. Precisa de `location.reload()` depois,
// como `switchProfile`.
export function importarCopia(dados) {
  if (problemaDaCopia(dados)) return false;
  const novos = dados.perfis.list.map((p) => ({ ...p }));
  for (const antigo of profiles.list) {
    if (!novos.some((p) => p.id === antigo.id)) {
      try { localStorage.removeItem(saveKeyFor(antigo.id)); } catch { /* nada a apagar */ }
    }
  }
  for (const perfil of novos) {
    const dadosDoSave = dados.saves[perfil.id];
    // O modo teste não viaja na cópia: restaurar num aparelho e ele já
    // abrir "sem guardar nada" seria uma armadilha.
    const limpo = dadosDoSave && typeof dadosDoSave === 'object' ? { ...dadosDoSave, testMode: false } : clone(DEFAULTS);
    try { localStorage.setItem(saveKeyFor(perfil.id), JSON.stringify(limpo)); } catch { /* sem espaço */ }
  }
  // Cópia de antes dos capítulos (sem a marca) vem de quem já jogava: abre tudo.
  abrirCapituloSeMaior(dados.capitulos ?? 2);
  const ativo = novos.some((p) => p.id === dados.perfis.activeId) ? dados.perfis.activeId : novos[0].id;
  profiles = { activeId: ativo, list: novos };
  writeProfiles(profiles);
  return true;
}

// --- Tempo de jogo por dia ---------------------------------------------
//
// Cada perfil pode ter um limite de minutos por dia, escolhido pelo adulto
// (ver Game.showLimitesDeTempo). Ele mora no **registro de perfis**, e não
// no save: "Recomeçar do zero" apaga o progresso da criança, não a regra
// dos pais — e a cópia de segurança leva os dois juntos.
//
//   limite: minutos por dia, ou null (sem limite)
//   uso:    { dia: 'AAAA-MM-DD', segundos, extra, avisado }
//           o que foi jogado hoje; `extra` são minutos a mais dados hoje
//           pelo adulto; `avisado`, se o aviso dos 2 minutos já saiu.
// O dia é o do relógio do aparelho; virou o dia, o uso começa do zero.
export const LIMITES_DE_TEMPO = [null, 15, 30, 45, 60, 90, 120];

function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function usoDeHoje(perfil) {
  return perfil?.uso?.dia === hoje() ? perfil.uso : { dia: hoje(), segundos: 0, extra: 0, avisado: false };
}

function mudarPerfil(id, mudar) {
  const i = profiles.list.findIndex((p) => p.id === id);
  if (i === -1) return false;
  const lista = [...profiles.list];
  lista[i] = mudar({ ...lista[i] });
  profiles = { ...profiles, list: lista };
  writeProfiles(profiles);
  return true;
}

// Como está o tempo de um perfil hoje. `restante` em segundos (Infinity
// sem limite).
export function tempoDoPerfil(id) {
  const perfil = profiles.list.find((p) => p.id === id);
  const uso = usoDeHoje(perfil);
  const limite = perfil?.limite ?? null;
  const restante = limite === null ? Infinity : Math.max(0, (limite + (uso.extra || 0)) * 60 - uso.segundos);
  return { limite, segundos: uso.segundos, extra: uso.extra || 0, avisado: !!uso.avisado, restante };
}

export function definirLimite(id, minutos) {
  return mudarPerfil(id, (p) => ({ ...p, limite: minutos ?? null, uso: { ...usoDeHoje(p), avisado: false } }));
}

// Soma tempo jogado ao perfil ativo.
export function somarTempo(segundos) {
  return mudarPerfil(profiles.activeId, (p) => {
    const uso = usoDeHoje(p);
    return { ...p, uso: { ...uso, segundos: uso.segundos + segundos } };
  });
}

export function marcarAvisoDeTempo(id) {
  return mudarPerfil(id, (p) => ({ ...p, uso: { ...usoDeHoje(p), avisado: true } }));
}

// Minutos a mais só hoje (o adulto deixou terminar a fase). O aviso dos 2
// minutos volta a valer para o tempo novo.
export function darTempoExtra(id, minutos) {
  return mudarPerfil(id, (p) => {
    const uso = usoDeHoje(p);
    return { ...p, uso: { ...uso, extra: (uso.extra || 0) + minutos, avisado: false } };
  });
}

export function zerarTempoDeHoje(id) {
  return mudarPerfil(id, (p) => ({ ...p, uso: { dia: hoje(), segundos: 0, extra: 0, avisado: false } }));
}
