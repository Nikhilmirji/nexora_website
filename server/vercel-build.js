import fs from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { ROOT } from './config.js';

/**
 * Packs the finished build for Vercel, after `vite build` (see vercel.json). Vercel serves the files in
 * `static` itself. Everything else, so every page, goes to one function: server/vercel.js.
 * https://vercel.com/docs/build-output-api
 */
const from = (...parts) => path.join(ROOT, ...parts);
const out = from('.vercel/output');
const site = path.join(out, 'static');
const pack = path.join(out, 'functions/nexora.func');
const copy = (source, target) => fs.cp(source, target, { recursive: true });

await fs.rm(out, { recursive: true, force: true });

// The page itself is left out: the function fills it with the content first.
await copy(from('dist'), site);
await fs.rm(path.join(site, 'index.html'));
for (const folder of ['cmaps', 'standard_fonts', 'wasm']) await copy(from('node_modules/pdfjs-dist', folder), path.join(site, 'files/reader', folder));

await build({
  entryPoints: [from('server/vercel.js')],
  outdir: path.join(pack, 'server'),
  outExtension: { '.js': '.mjs' },
  bundle: true,
  splitting: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  // The first draws pictures and is not plain JavaScript. The second is only for the club's own computer.
  external: ['@resvg/resvg-js', '@google-cloud/firestore'],
  banner: { js: "import { createRequire as nodeRequire } from 'node:module'; const require = nodeRequire(import.meta.url);" },
  logLevel: 'warning',
});
await copy(from('node_modules/@resvg'), path.join(pack, 'node_modules/@resvg'));
for (const file of ['dist/index.html', 'public/fonts/PPMori-Regular.otf', 'public/assets/logo.png', 'shipped']) await copy(from(file), path.join(pack, file));

const write = (file, value) => fs.writeFile(file, JSON.stringify(value, null, 2));
await write(path.join(pack, '.vc-config.json'), { runtime: 'nodejs22.x', handler: 'server/vercel.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, supportsResponseStreaming: true, maxDuration: 30 });
const keep = (src, value) => ({ src, headers: { 'Cache-Control': value, 'X-Content-Type-Options': 'nosniff' }, continue: true });
await write(path.join(out, 'config.json'), {
  version: 3,
  routes: [
    keep('/(?:build|fonts)/.*', 'public, max-age=31536000, immutable'),
    keep('/(?:assets|files/reader)/.*', 'public, max-age=2592000'),
    // The PDF reader has a part with this ending. Browsers refuse it when it is not announced as a script.
    { src: '/build/.*\\.mjs', headers: { 'Content-Type': 'text/javascript; charset=utf-8' }, continue: true },
    { handle: 'filesystem' },
    { src: '/.*', dest: '/nexora' },
  ],
});
console.log('Packed for Vercel in .vercel/output');
