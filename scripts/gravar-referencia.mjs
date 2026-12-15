// Grava o retrato de referência de um unicórnio para gerar as páginas de
// colorir (ver docs/desenhos-personagens.md):
//
//   npm run gravar-referencia -- elfo [23]
//
// Abre `scripts/referencia.html` num Chrome sem janela e salva
// `pintar/referencias/NN-id.png` (NN é o número da ficha; sem ele, o próximo
// da pasta). A pasta fica fora do git.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');
const [id, numero] = process.argv.slice(2);
if (!id) { console.error('uso: npm run gravar-referencia -- <id> [numero]'); process.exit(1); }

const PASTA = join(RAIZ, 'pintar/referencias');
mkdirSync(PASTA, { recursive: true });
const existente = readdirSync(PASTA).find((f) => f.endsWith(`-${id}.png`));
const nn = numero ? String(numero).padStart(2, '0')
  : existente?.slice(0, 2) ?? String(readdirSync(PASTA).length + 1).padStart(2, '0');
const saida = join(PASTA, `${nn}-${id}.png`);

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find(existsSync);
if (!CHROME) { console.error('❌ Chrome não encontrado (ou aponte com CHROME=/caminho).'); process.exit(1); }

const PORTA = 5197;
const servidor = spawn(process.execPath, [join(RAIZ, 'server.js')], { env: { ...process.env, PORT: String(PORTA) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const r = spawnSync(CHROME, [
  '--headless=new', '--disable-gpu', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  '--default-background-color=00000000', '--window-size=1024,1174', '--virtual-time-budget=8000',
  `--screenshot=${saida}`, `http://localhost:${PORTA}/scripts/referencia.html?id=${id}`,
], { stdio: 'ignore' });
servidor.kill();
if (r.status !== 0 || !existsSync(saida)) { console.error('❌ o Chrome não gravou o retrato.'); process.exit(1); }
console.log(`✅ ${saida.replace(RAIZ + '/', '')}`);
