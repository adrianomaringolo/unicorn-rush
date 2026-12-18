// Grava as fotos dos modelos 3D como arquivos, para o jogo não tirá-las no
// celular:
//
//   assets/enfeites/<id>.webp      a grade da tela de enfeites
//   assets/figurinhas/<id>.webp    o álbum
//   assets/pistas/<id>.webp        a escolha de pista
//
// As telas tiravam essas fotos no próprio aparelho (uma cena 3D por foto,
// num segundo contexto WebGL), e era isso que as deixava pesadas. Aqui elas
// são tiradas **uma vez**, num Chrome sem janela, com os mesmos estúdios do
// jogo (`models/portraits.js` e `models/trackPortraits.js`), e viram imagens
// comuns — o celular só baixa e mostra. Rode de novo sempre que um enfeite,
// uma figurinha ou uma pista for criado ou mudar de cara.
//
// Uso: npm run gravar-fotos [enfeites|figurinhas|pistas]   (precisa do Chrome)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const RAIZ = join(import.meta.dirname, '..');
const SO = process.argv[2];   // só um dos grupos, se pedido
const PORTA = 5196;
const DEPURAR = 9300 + Math.floor(Math.random() * 90);

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find(existsSync);
if (!CHROME) { console.error('❌ Chrome não encontrado (ou aponte com CHROME=/caminho).'); process.exit(1); }

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const servidor = spawn(process.execPath, [join(RAIZ, 'server.js')], { env: { ...process.env, PORT: String(PORTA) }, stdio: 'ignore' });
const perfil = mkdtempSync(join(tmpdir(), 'unicornrush-enfeites-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${DEPURAR}`, `--user-data-dir=${perfil}`,
  '--window-size=400,800', '--enable-unsafe-swiftshader', 'about:blank',
], { stdio: 'ignore' });
const encerrar = () => { chrome.kill(); servidor.kill(); try { rmSync(perfil, { recursive: true, force: true }); } catch { /* em uso */ } };
process.on('exit', encerrar);

let alvo;
for (let i = 0; i < 60 && !alvo; i++) {
  await espera(250);
  try { alvo = (await (await fetch(`http://127.0.0.1:${DEPURAR}/json`)).json()).find((t) => t.type === 'page'); } catch { /* abrindo */ }
}
if (!alvo) { console.error('❌ o Chrome não abriu.'); process.exit(1); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let ultimo = 0;
const pendentes = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); pendentes.get(d.id)?.(d); pendentes.delete(d.id); };
const enviar = (method, params = {}) => new Promise((r) => { pendentes.set(++ultimo, r); ws.send(JSON.stringify({ id: ultimo, method, params })); });

await enviar('Page.enable');
await enviar('Runtime.enable');
// 1,2× dá miniaturas de 192 px: nítidas na tela de um celular sem pesar.
await enviar('Emulation.setDeviceMetricsOverride', { width: 400, height: 800, deviceScaleFactor: 1.2, mobile: false });
await enviar('Page.navigate', { url: `http://localhost:${PORTA}/` });
await espera(5000);

// Cada grupo: a pasta e o trecho que roda na página e devolve { id: urlDaFoto }.
const PAGINA = {
  enfeites: `
    const { ENFEITES } = await import('/src/models/accessories.js');
    const { pedirMiniaturas } = await import('/src/models/portraits.js');
    const ids = ENFEITES.map((e) => e.id);
    const urls = {};
    await new Promise((fim) => pedirMiniaturas(ids, (id, url) => { urls[id] = url; if (Object.keys(urls).length === ids.length) fim(); }, { limpar: true }));
    return urls;`,
  figurinhas: `
    const { FIGURINHAS } = await import('/src/models/stickers.js');
    const { pedirFotosDeFigurinhas } = await import('/src/models/portraits.js');
    const ids = FIGURINHAS.map((f) => f.id);
    const urls = {};
    await new Promise((fim) => pedirFotosDeFigurinhas(ids, (id, url) => { urls[id] = url; if (Object.keys(urls).length === ids.length) fim(); }, { limpar: true }));
    return urls;`,
  pistas: `
    const { TRACK_LIST } = await import('/src/game/tracks.js');
    const { fotografarPistas } = await import('/src/models/trackPortraits.js');
    return fotografarPistas(TRACK_LIST);`,
};

const total = { n: 0, bytes: 0 };
for (const [grupo, codigo] of Object.entries(PAGINA)) {
  if (SO && SO !== grupo) continue;
  console.log(`📸 ${grupo}…`);
  const r = await enviar('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async () => {
      const urls = await (async () => { ${codigo} })();
      const saida = {};
      for (const [id, url] of Object.entries(urls)) {
        const img = await createImageBitmap(await (await fetch(url)).blob());
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        saida[id] = c.toDataURL('image/webp', 0.88).split(',')[1];
      }
      return saida;
    })()`,
  });
  const erro = r.result?.exceptionDetails;
  if (erro) { console.error('❌', grupo, erro.exception?.description || erro.text); process.exit(1); }
  const fotos = r.result.result.value;

  const pasta = join(RAIZ, 'assets', grupo);
  mkdirSync(pasta, { recursive: true });
  // O que deixou de existir não fica como arquivo órfão.
  for (const arquivo of readdirSync(pasta)) if (!(arquivo.replace(/\.webp$/, '') in fotos)) unlinkSync(join(pasta, arquivo));
  let bytes = 0;
  for (const [id, b64] of Object.entries(fotos)) {
    const buf = Buffer.from(b64, 'base64');
    bytes += buf.length;
    writeFileSync(join(pasta, `${id}.webp`), buf);
  }
  console.log(`✅ ${Object.keys(fotos).length} em assets/${grupo}/ (${(bytes / 1024).toFixed(0)} KB)`);
  total.n += Object.keys(fotos).length;
  total.bytes += bytes;
}
process.exit(0);
