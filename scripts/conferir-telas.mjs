// Abre cada tela do jogo num Chrome sem janela e falha se alguma der erro.
//
// O `npm run check` roda sem navegador e não chega às telas (elas precisam
// de WebGL, do DOM e da página montada). Este roteiro passa por todas elas
// — lobby, trilha, história, perfis, cantinho dos adultos, escolhas,
// álbum, enfeites, missão, loja, pintar, tempo esgotado, corrida — nos dois
// idiomas, e conta qualquer erro de JavaScript ou `console.error`.
//
// Uso: npm run check:telas     (precisa do Google Chrome)
//
// Sobe um servidor só para ele numa porta própria e usa um perfil de
// Chrome temporário: não mexe no jogo de ninguém.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const RAIZ = join(import.meta.dirname, '..');
const PORTA = 5198;
const DEPURAR = 9400 + Math.floor(Math.random() * 400);
const PAUSA = 700;   // ms entre uma tela e outra (animações, fotos na fila)

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find(existsSync);
if (!CHROME) {
  console.error('❌ Chrome não encontrado (ou aponte com CHROME=/caminho/do/chrome).');
  process.exit(1);
}

// As telas, na ordem. Cada passo roda dentro da página, com `game` e `st`
// (o storage.js) à mão. Os que dependem do anterior (virar a página do
// livro, vestir um enfeite) vêm logo depois dele.
const PASSOS = [
  ['lobby', 'game.showHome()'],
  ['trilha das fases', 'game.showLevels()'],
  ['livro da história', 'game.showStory(0)'],
  ['virar a página', 'game.turnPage(1)'],
  ['fechar o livro', 'game.closeStory()'],
  ['escolher idioma', 'game.showLanguagePicker()'],
  ['convite da voz', 'game.showVoiceInvite()'],
  ['convite do Aprender', 'game.inviteTutorial()'],
  ['primeira tela', 'game.showFirstScreen()'],
  ['criar perfil', 'game.showCreateProfile()'],
  ['trocar de perfil', 'game.showProfileSwitcher()'],
  ['apagar perfil', 'game.showDeleteProfile()'],
  ['cantinho dos adultos', 'game.showGrownUps()'],
  ['escolher a voz', 'game.showVoicePicker()'],
  ['sobre', 'game.showAbout()'],
  ['estatísticas', 'game.showStats()'],
  ['tempo por dia', 'game.showLimitesDeTempo()'],
  ['limite de um perfil', 'game.showLimiteDoPerfil(st.activeProfile().id)'],
  ['confirmar cópia', "game.showConfirmarCopia(st.exportarCopia('teste'))"],
  ['modo e dificuldade', 'game.showModePicker()'],
  ['grade de unicórnios', 'game.showCharacterPicker()'],
  ['ficha de unicórnio', "game.showItemSheet('character', 'lua')"],
  ['grade de pistas', 'game.showTrackPicker()'],
  ['ficha de pista', "game.showItemSheet('track', 'ceu')"],
  ['revelar um novo', "game.revealUnlock('character', game.shopOf('character').obter('lua'), () => {})"],
  ['álbum', 'game.showAlbum()'],
  ['figurinha aberta', "game.showFigurinha('campo-flower', 0)"],
  ['loja: enfeites', 'game.showEnfeites()'],
  ['provar um enfeite', "game.tocarEnfeite(document.querySelector('[data-pick]').dataset.pick, document.querySelector('[data-pick]'))"],
  ['missão do dia', 'game.showMissao()'],
  ['lobby com baús', "st.update((s) => { s.baus = 2; }); game.save = st.getSave(); game.showHome(); if (!document.querySelector('.bolha.baus .bolha-selo')?.textContent.includes('2')) throw new Error('sem a bolha dos baús')"],
  ['abrir o baú', "st.update((s) => { s.baus = 1; }); game.save = st.getSave(); game.abrirBau()"],
  ['loja: poderes', 'game.showPowerShop()'],
  ['loja: trocar', "game.showLoja({ aba: 'trocar' })"],
  ['subir um poder', "game.levelUpPower('shield', document.body)"],
  ['pintar: modos', 'game.showPinturaModos()'],
  ['pintar: desenhos', 'game.showPinturas()'],
  ['modo Aprender', 'game.startTutorial()'],
  ['corrida', 'game.showHome(); game.start()'],
  ['tempo esgotado', 'st.definirLimite(st.activeProfile().id, 15); st.somarTempo(15 * 60); game.conferirTempo()'],
  ['portão dos adultos', 'game.portaoDoTempo()'],
  ['tempo extra', 'game.showTempoExtra()'],
  ['liberar', 'st.definirLimite(st.activeProfile().id, null); game.desbloquearTempo()'],
  // Por último (deixa tudo libertado no save): a página que fecha o capítulo 1.
  ['fim do capítulo 1', "st.update((s) => { s.shop.characters = game.shopOf('character').lista.map((c) => c.id); }); game.save = st.getSave(); game.showStory(99)"],
];

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const servidor = spawn(process.execPath, [join(RAIZ, 'server.js')], {
  env: { ...process.env, PORT: String(PORTA) },
  stdio: 'ignore',
});
const perfil = mkdtempSync(join(tmpdir(), 'unicornrush-telas-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${DEPURAR}`, `--user-data-dir=${perfil}`,
  '--window-size=390,844', '--enable-unsafe-swiftshader', 'about:blank',
], { stdio: 'ignore' });
const encerrar = () => {
  chrome.kill();
  servidor.kill();
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* o Chrome ainda segurando */ }
};
process.on('exit', encerrar);

// --- Conversa com o Chrome (protocolo de depuração) ---------------------
let alvo;
for (let i = 0; i < 60 && !alvo; i++) {
  await espera(250);
  try {
    alvo = (await (await fetch(`http://127.0.0.1:${DEPURAR}/json`)).json()).find((t) => t.type === 'page');
  } catch { /* ainda abrindo */ }
}
if (!alvo) {
  console.error('❌ o Chrome não abriu.');
  process.exit(1);
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let ultimoId = 0;
const pendentes = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  pendentes.get(d.id)?.(d);
  pendentes.delete(d.id);
};
const enviar = (method, params = {}) => new Promise((r) => {
  pendentes.set(++ultimoId, r);
  ws.send(JSON.stringify({ id: ultimoId, method, params }));
});
const rodar = async (codigo) => {
  const r = await enviar('Runtime.evaluate', { expression: codigo, awaitPromise: true, returnByValue: true });
  const erro = r.result?.exceptionDetails;
  if (erro) throw new Error(erro.exception?.description?.split('\n')[0] || erro.text);
  return r.result?.result?.value;
};

await enviar('Page.enable');
await enviar('Runtime.enable');

// Cada idioma numa abertura limpa do jogo: o perfil temporário começa
// vazio, e o idioma fica escolhido antes de abrir (senão a primeira tela
// seria a de escolher o idioma).
let falhas = 0;
for (const idioma of ['pt-BR', 'en']) {
  await enviar('Page.navigate', { url: `http://localhost:${PORTA}/` });
  await espera(5000);
  await rodar(`(async () => {
    localStorage.clear();
    const st = await import('/src/game/storage.js');
    st.update((s) => { s.idioma = '${idioma}'; s.storySeen = true; s.stats.keys = 50; });
  })()`);
  await enviar('Page.reload');
  await espera(5000);
  await rodar(`(async () => {
    window.st = await import('/src/game/storage.js');
    window.__erros = [];
    addEventListener('error', (e) => __erros.push(e.message));
    addEventListener('unhandledrejection', (e) => __erros.push(String(e.reason?.message || e.reason)));
    const original = console.error;
    console.error = (...a) => { __erros.push(a.map(String).join(' ').slice(0, 200)); original(...a); };
  })()`);
  if (!(await rodar('typeof game === "object"'))) {
    console.error(`❌ [${idioma}] o jogo não abriu`);
    falhas++;
    continue;
  }

  console.log(`\n${idioma}`);
  for (const [nome, codigo] of PASSOS) {
    let problema = null;
    try {
      await rodar(`(async () => { ${codigo}; })()`);
      await espera(PAUSA);
      const erros = await rodar('__erros.splice(0)');
      if (erros.length) problema = erros.join(' | ');
    } catch (e) {
      problema = e.message;
    }
    if (problema) falhas++;
    console.log(`${problema ? '❌' : '✅'} ${nome}${problema ? ` — ${problema}` : ''}`);
  }
}

console.log(falhas ? `\n❌ ${falhas} tela(s) com erro` : `\n✅ ${PASSOS.length} telas abriram sem erro nos dois idiomas`);
encerrar();
process.exit(falhas ? 1 : 0);
