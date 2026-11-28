#!/usr/bin/env node
// Copia los artículos de ejemplo (datos-demo/) al contenido local, sin sobrescribir.
// Solo para desarrollo: se niega con un bucket, en Cloud Run o en producción.
import { copyFile, mkdir, readdir, access } from "node:fs/promises";
import path from "node:path";

if (process.env.GCS_BUCKET_NAME || process.env.K_SERVICE || process.env.NODE_ENV === "production") {
  console.error("demo:cargar solo funciona en desarrollo local (sin GCS_BUCKET_NAME, fuera de Cloud Run).");
  process.exit(1);
}
const root = process.cwd();
const target = path.resolve(process.env.CONTENT_DIR || path.join(root, "content"), "articulos");
const source = path.join(root, "datos-demo", "articulos");
await mkdir(target, { recursive: true });
let copied = 0;
for (const name of await readdir(source)) {
  if (!name.endsWith(".json")) continue;
  const dest = path.join(target, name);
  try { await access(dest); continue; } catch {}
  await copyFile(path.join(source, name), dest);
  copied++;
}
console.log(`Artículos de ejemplo copiados: ${copied} (en ${target}).`);
