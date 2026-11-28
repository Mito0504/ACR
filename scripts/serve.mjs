import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { makeApp } from '../src/app.js';
import { assetResponse } from '../src/asset-response.js';
import { createDatabase } from './sqlite.mjs';
import { assetEntries } from './media.mjs';

const args = process.argv.slice(2);
const option = (flag) => args.includes(flag) ? args[args.indexOf(flag) + 1] : '';
const hostname = option('--host') || process.env.BIND || '127.0.0.1';
const port = Number(option('--port') || process.env.PORT || 4173);
const assets = new Map(await assetEntries());
const fetch = makeApp((path, request) => assetResponse(request, assets.get(path), (asset) => asset.bytes));
const env = { ...process.env, DB: createDatabase(process.env.EDITORIAL_DB || '.local/editorial.sqlite') };

const server = createServer(async (incoming, outgoing) => {
  try {
    const method = incoming.method;
    if (!incoming.url?.startsWith('/') || incoming.url.startsWith('//')) {
      outgoing.writeHead(400).end();
      return;
    }
    const base = `http://${incoming.headers.host ?? `${hostname}:${port}`}`;
    const options = { method, headers: incoming.headers };
    if (!['GET', 'HEAD'].includes(method)) {
      options.body = Readable.toWeb(incoming);
      options.duplex = 'half';
    }
    const response = await fetch(new Request(new URL(incoming.url, base), options), env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body && method !== 'HEAD') Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch (error) {
    console.error(error);
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end('No se pudo procesar la solicitud.');
  }
});

server.listen(port, hostname, () => console.log(`arte.cr disponible en http://${hostname}:${server.address().port}`));
