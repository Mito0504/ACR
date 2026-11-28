import { build } from 'esbuild';
import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { assetEntries } from './media.mjs';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('.openai/hosting.json', root), 'utf8'));
if (!manifest.project_id || !manifest.d1 || manifest.static) throw new Error('El manifiesto necesita un proyecto de Sites y una base D1.');

const assets = Object.fromEntries((await assetEntries()).map(([route, { type, etag, bytes }]) =>
  [route, { type, etag, data: bytes.toString('base64') }]));
const module = `import { makeApp } from './src/app.js';
import { assetResponse } from './src/asset-response.js';
const assets = new Map(Object.entries(${JSON.stringify(assets)}));
export default {
  fetch: makeApp((path, request) => assetResponse(request, assets.get(path), (asset) => Uint8Array.from(atob(asset.data), (char) => char.charCodeAt(0))))
};`;

const dist = new URL('dist/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(new URL('.openai/', dist), { recursive: true });
await cp(new URL('.openai/hosting.json', root), new URL('.openai/hosting.json', dist));
await cp(new URL('drizzle/', root), new URL('drizzle/', dist), { recursive: true });
await build({
  stdin: { contents: module, resolveDir: root.pathname, sourcefile: 'worker.js' },
  outfile: new URL('server/index.js', dist).pathname,
  platform: 'neutral', format: 'esm', target: 'es2022', bundle: true, minify: true, logLevel: 'info'
});
