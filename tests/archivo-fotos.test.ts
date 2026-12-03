import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { brotliDecompressSync } from "node:zlib";
import { test } from "node:test";
import sharp from "sharp";
import { photoKey, reconstructJpeg } from "../src/lib/archivo-fotos.ts";
import { parseImport, validateImport } from "../src/lib/catalog-import.ts";
import { localDriver } from "../src/lib/storage.ts";

const run = promisify(execFile);
const script = new URL("../scripts/archivar-fotos.mjs", import.meta.url);

async function importPhotos(root: string, ...args: string[]) {
  const { stdout } = await run(process.execPath, ["--experimental-strip-types", script.pathname, path.join(root, "fotos"), ...args], {
    env: { ...process.env, GCS_BUCKET_NAME: "", CONTENT_DIR: path.join(root, "contenido") },
  });
  return stdout.trim().split("\n").map((line) => JSON.parse(line));
}

test("el archivo conserva un solo TIFF privado y publica vistas con marca", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "arte-fotos-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const input = path.join(root, "fotos");
  await mkdir(input);
  const tiff = await sharp({ create: { width: 128, height: 64, channels: 3, background: "#27696a" } })
    .tiff({ compression: "none" }).toBuffer();
  await Promise.all([writeFile(path.join(input, "foto.tif"), tiff), writeFile(path.join(input, "copia.tif"), tiff)]);
  const base = JSON.parse(await readFile(new URL("../data/catalogo.json", import.meta.url), "utf8"));
  const work = base.works[0];
  const links = path.join(root, "vinculos.csv");
  const output = path.join(root, "catalogo.json");
  await writeFile(links, `archivo,obra_id,publicar_original\nfoto.tif,${work.id},0\n`);

  const rows = await importPhotos(root, "--concurrencia", "2", "--vinculos", links, "--salida", output);
  const id = createHash("sha256").update(tiff).digest("hex");
  assert.deepEqual(rows.map((row) => row.id), [id, id]);
  const driver = localDriver(path.join(root, "contenido"));
  assert.deepEqual(await driver.list("fotos/"), ["archivo.json", "miniatura-marca-2.webp", "original.br", "vista-marca-2.webp"].map((key) => photoKey(id, key)));
  assert.deepEqual(brotliDecompressSync((await driver.get(photoKey(id, "original.br")))!), tiff);
  const { data } = parseImport(await readFile(output, "utf8"), base);
  assert.deepEqual(validateImport(data, base).errors, []);
  assert.equal(data.works?.[0].image?.url, `/medios/fotos/${id}/vista.webp`);
  assert.equal(data.works?.[0].image?.original, `/medios/fotos/${id}/original.tiff`);

  await writeFile(links, `archivo,obra_id,publicar_original\nfoto.tif,${work.id},1\n`);
  await importPhotos(root, "--vinculos", links, "--salida", output);
  assert.equal(await driver.exists(photoKey(id, "original-publico")), false);
  const publicCatalog = parseImport(await readFile(output, "utf8"), base);
  assert.equal(publicCatalog.data.works?.[0].image?.original, `/medios/fotos/${id}/original.tiff`);
});

const haveJxl = ["cjxl", "djxl"].every((bin) => spawnSync(bin, ["--version"]).status === 0);

test("JPEG XL reconstruye el JPEG recibido con sus metadatos intactos", { skip: !haveJxl }, async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "arte-jxl-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const input = path.join(root, "fotos");
  await mkdir(input);
  const jpeg = await sharp({ create: { width: 1024, height: 512, channels: 3, background: "#664731" } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  await writeFile(path.join(input, "foto.jpg"), jpeg);
  const [row] = await importPhotos(root);
  assert.equal(row.encoding, "jxl");
  assert.equal(row.width, 512);
  assert.equal(row.height, 1024);
  assert.ok(row.storedSize < jpeg.length);
  const restored = path.join(root, "recuperada.jpg");
  await reconstructJpeg(path.join(root, "contenido", photoKey(row.id, "original.jxl")), restored);
  assert.deepEqual(await readFile(restored), jpeg);
});
