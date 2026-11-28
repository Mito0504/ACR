import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export const publicDir = new URL('../public/', import.meta.url);

const mediaTypes = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.gif': 'image/gif', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

export async function assetEntries() {
  const entries = [];
  for (const file of (await readdir(publicDir, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile())) {
    const filename = path.join(file.parentPath, file.name);
    const type = mediaTypes[path.extname(file.name).toLowerCase()];
    if (!type) continue;
    const bytes = await readFile(filename);
    const route = new URL(`../public/${filename.slice(new URL(publicDir).pathname.length)}`, import.meta.url);
    const requestPath = route.pathname.slice(publicDir.pathname.length - 1);
    const etag = `"${createHash('sha256').update(bytes).digest('hex').slice(0, 24)}"`;
    entries.push([requestPath, { type, etag, filename, bytes }]);
  }
  return entries.sort(([a], [b]) => a.localeCompare(b));
}
