#!/usr/bin/env node
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, copyFile, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { parseArgs, promisify } from "node:util";
import { constants, createBrotliCompress, createBrotliDecompress } from "node:zlib";
import sharp from "sharp";
import { JXL_MAX_BYTES, JXL_MAX_PIXELS, photoKey, readArchivedPhoto, reconstructJpeg, zstdDecoder } from "../src/lib/archivo-fotos.ts";
import { parseCsv, parseImport, validateImport } from "../src/lib/catalog-import.ts";
import { PHOTO_TYPES, photoUrls } from "../src/lib/foto-rutas.ts";
import { markedPreview, publicWebp } from "../src/lib/marca-agua.ts";
import { storage } from "../src/lib/storage.ts";

const run = promisify(execFile);
const extensions = /\.(?:jpe?g|png|webp|avif|tiff?|gif)$/i;
const maxPreviewPixels = 160_000_000;

async function hash(stream) {
  const digest = createHash("sha256");
  for await (const chunk of stream) digest.update(chunk);
  return digest.digest("hex");
}

async function* images(dir, parent = "") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = parent ? `${parent}/${entry.name}` : entry.name;
    if (entry.isDirectory()) yield* images(path.join(dir, entry.name), rel);
    else if (entry.isFile() && extensions.test(entry.name)) yield rel;
  }
}

function dimensions(meta) {
  const height = meta.pageHeight ?? meta.height;
  return [5, 6, 7, 8].includes(meta.orientation)
    ? { width: height, height: meta.width }
    : { width: meta.width, height };
}

async function chooseEncoding(source, dir, id, photo, compactador) {
  const smaller = async (file) => (await stat(file)).size <= photo.size - Math.max(128, Math.ceil(photo.size * 0.01));
  if (photo.format === "jpg" && photo.size <= JXL_MAX_BYTES && photo.width * photo.height <= JXL_MAX_PIXELS) {
    const jxl = path.join(dir, "original.jxl");
    const restored = path.join(dir, "restaurada.jpg");
    try {
      await run("cjxl", [source, jxl, "--lossless_jpeg=1", "--effort=5", "--num_threads=1", "--quiet"], { timeout: 60_000, maxBuffer: 64 * 1024 });
      if (await smaller(jxl)) {
        await reconstructJpeg(jxl, restored);
        if (await hash(createReadStream(restored)) === id) return { file: jxl, encoding: "jxl", type: "image/jxl" };
      }
    } catch (error) {
      if (error.code === "ENOENT") throw new Error("Instale cjxl y djxl (paquete libjxl-tools) para archivar JPEG.");
      // JPEG con características que el códec no admite: se conserva recuperable por otra vía.
    } finally {
      await rm(restored, { force: true });
    }
  }

  const br = path.join(dir, "original.br");
  await pipeline(createReadStream(source), createBrotliCompress({
    params: { [constants.BROTLI_PARAM_QUALITY]: 5, [constants.BROTLI_PARAM_LGWIN]: 20 },
  }), createWriteStream(br));
  let selected = { file: source, encoding: "source", type: PHOTO_TYPES[photo.format] };
  if (await smaller(br) && await pipeline(createReadStream(br), createBrotliDecompress(), hash) === id) {
    selected = { file: br, encoding: "br", type: "application/octet-stream" };
  }

  if (compactador && photo.size >= 4096) {
    const zst = path.join(dir, "original.zst");
    await run(compactador, ["comprimir", source, zst], { timeout: 180_000, maxBuffer: 64 * 1024 });
    if (await smaller(zst) && (await stat(zst)).size < (await stat(selected.file)).size &&
        await pipeline(createReadStream(zst), zstdDecoder(), hash) === id) {
      selected = { file: zst, encoding: "zst", type: "application/zstd" };
    }
  }
  return selected;
}

async function archive(source, dir, id, compactador) {
  const existing = await readArchivedPhoto(id);
  if (existing) return existing;

  const meta = await sharp(source).metadata();
  const format = meta.format === "jpeg" ? "jpg" : meta.format === "heif" && meta.compression === "av1" ? "avif" : meta.format;
  if (!Object.hasOwn(PHOTO_TYPES, format) || !meta.width || !meta.height) throw new Error("Formato de imagen no admitido.");
  const photo = { version: 1, format, size: (await stat(source)).size, ...dimensions(meta) };
  const { file, encoding, type } = await chooseEncoding(source, dir, id, photo, compactador);
  const storedSize = await storage().putFileIfAbsent(photoKey(id, `original.${encoding}`), file, type);
  const record = path.join(dir, "archivo.json");
  await writeFile(record, JSON.stringify({ ...photo, encoding, storedSize }));
  await storage().putFileIfAbsent(photoKey(id, "archivo.json"), record, "application/json");
  // Si otra importación llegó primero, el registro definitivo elige el objeto correcto.
  return await readArchivedPhoto(id);
}

async function publishViews(source, dir, id) {
  for (const [name, side, quality] of [["miniatura.webp", 560, 78], ["vista.webp", 2048, 86]]) {
    const key = photoKey(id, markedPreview(name));
    if (await storage().exists(key)) continue;
    const preview = path.join(dir, name);
    await writeFile(preview, await publicWebp(sharp(source, { limitInputPixels: maxPreviewPixels }), side, quality));
    await storage().putFileIfAbsent(key, preview, "image/webp");
  }
}

async function loadLinks(values, files) {
  if (!values.vinculos) return null;
  const base = JSON.parse(await readFile(new URL("../data/catalogo.json", import.meta.url), "utf8"));
  const parsed = values.catalogo ? parseImport(await readFile(values.catalogo, "utf8"), base) : { data: {}, warnings: [] };
  const { errors, warnings } = validateImport(parsed.data, base, parsed.warnings);
  for (const message of warnings) console.error(message);
  if (errors.length) throw new Error(errors.join("\n"));

  const works = new Map([...base.works, ...(parsed.data.works ?? [])].map((work) => [work.id, work]));
  const output = new Map((parsed.data.works ?? []).map((work) => [work.id, work]));
  const links = new Map();
  const linkedWorks = new Set();
  const found = new Set(files);
  const rows = parseCsv(await readFile(values.vinculos, "utf8"));
  for (const [index, row] of rows.entries()) {
    if (!found.has(row.archivo)) throw new Error(`Vínculos, fila ${index + 2}: no se encontró la foto «${row.archivo ?? ""}».`);
    if (!works.has(row.obra_id) || linkedWorks.has(row.obra_id)) throw new Error(`Vínculos, fila ${index + 2}: obra inexistente o repetida «${row.obra_id ?? ""}».`);
    if (!["", "0", "1"].includes(row.publicar_original ?? "")) throw new Error(`Vínculos, fila ${index + 2}: publicar_original debe ser 0 o 1.`);
    if (row.publicar_original === "1") console.error(`Vínculo ${index + 2}: el original queda en el panel privado.`);
    linkedWorks.add(row.obra_id);
    if (!links.has(row.archivo)) links.set(row.archivo, []);
    links.get(row.archivo).push(row);
  }
  if (!links.size) throw new Error("El CSV de vínculos no tiene filas.");
  return { data: parsed.data, works, output, links };
}

async function report(record) {
  if (!process.stdout.write(`${JSON.stringify(record)}\n`)) await once(process.stdout, "drain");
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      vinculos: { type: "string" },
      catalogo: { type: "string" },
      salida: { type: "string" },
      "compresor-rust": { type: "string" },
      concurrencia: { type: "string", default: "1" },
    },
  });
  const [folder] = positionals;
  if (positionals.length !== 1 || Boolean(values.vinculos) !== Boolean(values.salida) || (values.catalogo && !values.vinculos)) {
    throw new Error("Uso: npm run --silent fotos:archivar -- <carpeta> [--compresor-rust <ejecutable>] [--concurrencia 1–4] [--vinculos <csv> --salida <json> [--catalogo <csv|json>]]");
  }
  const compactador = values["compresor-rust"] && path.resolve(values["compresor-rust"]);
  if (compactador) {
    await access(compactador);
    zstdDecoder().destroy();
  }
  const jobs = Number(values.concurrencia);
  if (!Number.isInteger(jobs) || jobs < 1 || jobs > 4) throw new Error("La concurrencia debe ser un entero de 1 a 4.");
  if (values.salida && [values.catalogo, values.vinculos].some((file) => file && path.resolve(file) === path.resolve(values.salida))) {
    throw new Error("El archivo de salida debe ser distinto de los archivos de entrada.");
  }
  const files = [];
  for await (const file of images(folder)) files.push(file);
  if (!files.length) throw new Error("La carpeta no contiene fotos de un formato compatible.");
  const catalog = await loadLinks(values, files);
  console.error(`Archivando ${files.length} fotos en ${storage().name === "gcs" ? `gs://${process.env.GCS_BUCKET_NAME.trim()}` : "el almacenamiento local"}.`);

  let cursor = 0;
  let failures = 0;
  let inBytes = 0;
  let storedBytes = 0;
  const unique = new Set();
  async function workBatch() {
    while (cursor < files.length) {
      const archivo = files[cursor++];
      const dir = await mkdtemp(path.join(tmpdir(), "arte-importar-foto-"));
      try {
        const source = path.join(dir, `origen${path.extname(archivo).toLowerCase()}`);
        await copyFile(path.join(folder, archivo), source);
        const id = await hash(createReadStream(source));
        const photo = await archive(source, dir, id, compactador);
        if (!photo) throw new Error("No se guardó el registro de la foto.");
        const { original, ...views } = photoUrls(id, photo.format);
        const links = catalog?.links.get(archivo) ?? [];
        if (links.length) {
          await publishViews(source, dir, id);
          for (const link of links) {
            const work = catalog.works.get(link.obra_id);
            catalog.output.set(work.id, {
              ...work,
              image: {
                ...work.image,
                ...views,
                original,
                alt: link.alt || work.image?.alt || work.title,
                credit: link.credito || work.image?.credit,
                license: link.licencia || work.image?.license,
                licenseUrl: link.licencia_url || work.image?.licenseUrl,
                source: link.origen || work.image?.source,
                width: photo.width,
                height: photo.height,
              },
            });
          }
        }
        inBytes += photo.size;
        if (!unique.has(id)) {
          unique.add(id);
          storedBytes += photo.storedSize;
        }
        await report({ archivo, id, original, ...(links.length ? views : {}), ...photo });
      } catch (error) {
        failures++;
        await report({ archivo, error: error.message });
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }
  }
  await Promise.all(Array.from({ length: jobs }, workBatch));
  console.error(`${files.length - failures} archivos, ${unique.size} originales únicos, ${inBytes} bytes de entrada y ${storedBytes} bytes en originales archivados.`);
  if (failures) throw new Error(`${failures} archivos fallaron. Vuelva a ejecutar con la carpeta corregida. Los originales ya archivados se reutilizan.`);
  if (catalog) {
    const target = path.resolve(values.salida);
    const temporary = await mkdtemp(path.join(path.dirname(target), ".arte-catalogo-"));
    try {
      const staged = path.join(temporary, "catalogo.json");
      await writeFile(staged, JSON.stringify({ ...catalog.data, works: [...catalog.output.values()] }));
      await rename(staged, target);
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
    console.error(`Catálogo vinculable desde el panel: ${target}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
