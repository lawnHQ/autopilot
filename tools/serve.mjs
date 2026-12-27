#!/usr/bin/env node
// Preview the page on this computer only: node tools/serve.mjs [port], then open http://localhost:4519/autopilot/
// Serves only this public folder, only to this machine. Never use a general file server here: it can expose the folders around it.
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), port = +process.argv[2] || 4519, OK = /^(index\.html|(assets|content)\/[\w./-]+)$/;
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2' };
createServer(async (q, r) => {
  const f = path.posix.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/autopilot\/?/, '') || 'index.html';
  try { if (!OK.test(f) || f.includes('..')) throw 0; const b = await readFile(path.join(root, f)); r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/autopilot/`));
