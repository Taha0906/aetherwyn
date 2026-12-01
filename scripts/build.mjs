import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const { compile } = require('tailwindcss');
await mkdir('dist', { recursive: true });
await esbuild.build({ entryPoints: ['client/main.tsx'], bundle: true, minify: true, jsx: 'automatic', outfile: 'dist/app.js', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: (process.env.NODE_PATH ?? '').split(':').filter(Boolean), logLevel: 'warning' });
const twRoot = dirname(require.resolve('tailwindcss/package.json'));
const tw = await compile(await readFile('client/styles.css', 'utf8'), {
  base: resolve('client'),
  loadStylesheet: async (id) => { const p = id === 'tailwindcss' ? join(twRoot, 'index.css') : join(twRoot, id); return { path: p, base: dirname(p), content: await readFile(p, 'utf8') }; },
});
const walk = async d => (await Promise.all((await readdir(d, { withFileTypes: true })).map(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))).flat();
const tokens = new Set();
for (const f of (await walk('client')).filter(f => f.endsWith('.tsx'))) for (const t of (await readFile(f, 'utf8')).split(/[\s"'`{}<>=()]+/)) tokens.add(t);
await writeFile('dist/app.css', tw.build([...tokens]));
await copyFile('client/index.html', 'dist/index.html');
console.log('build ok');
