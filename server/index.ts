import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.ts';
import { createApi } from './api.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const api = createApi(openDb(process.env.DB_PATH ?? join(root, 'data/arcanum.db')), { secureCookie: process.env.SECURE_COOKIE === '1' });
const STATIC: Record<string, string> = { '/': 'index.html', '/app.js': 'app.js', '/app.css': 'app.css' };
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const security = {
  'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:",
};

createServer(async (req, res) => {
  try {
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    if (path.startsWith('/api/')) {
      const chunks: Buffer[] = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > 8000) { res.writeHead(413).end(); return; } chunks.push(c); }
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      const out = await api(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), req.socket.remoteAddress ?? '');
      res.writeHead(out.status, { ...security, ...Object.fromEntries(out.headers) }).end(await out.text());
      return;
    }
    const file = STATIC[path];
    if (!file) { res.writeHead(404, security).end('Not found'); return; }
    const data = await readFile(join(root, 'dist', file));
    res.writeHead(200, { ...security, 'content-type': TYPES[extname(file)], 'cache-control': 'no-cache' }).end(data);
  } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }
}).listen(Number(process.env.PORT ?? 3000), () => console.log(`ARCANUM → http://localhost:${process.env.PORT ?? 3000}`));
