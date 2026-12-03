import { execFile } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { addAbortSignal, Readable, type Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import * as zlib from "node:zlib";
import { PHOTO_TYPES, type PhotoFormat } from "./foto-rutas.ts";
import { getJson, storage } from "./storage.ts";

export interface ArchivedPhoto {
  version: 1;
  format: PhotoFormat;
  encoding: "source" | "jxl" | "br" | "zst";
  size: number;
  storedSize: number;
  width: number;
  height: number;
}

export const JXL_MAX_BYTES = 32 * 1024 * 1024;
export const JXL_MAX_PIXELS = 32_000_000;
export const photoKey = (id: string, name: string) => `fotos/${id.slice(0, 2)}/${id}/${name}`;

export async function readArchivedPhoto(id: string): Promise<ArchivedPhoto | null> {
  const photo = await getJson<ArchivedPhoto>(photoKey(id, "archivo.json"));
  if (!photo) return null;
  if (photo.version !== 1 || !Object.hasOwn(PHOTO_TYPES, photo.format) || !["source", "jxl", "br", "zst"].includes(photo.encoding) ||
      ![photo.size, photo.storedSize, photo.width, photo.height].every((n) => Number.isSafeInteger(n) && n > 0) ||
      photo.storedSize > photo.size ||
      (photo.encoding === "jxl" && (photo.format !== "jpg" || photo.size > JXL_MAX_BYTES || photo.width * photo.height > JXL_MAX_PIXELS))) {
    throw new Error("Registro de foto inválido");
  }
  return photo;
}

const run = promisify(execFile);

// La versión de tipos de Node del proyecto es anterior al códec de Node 22.15.
const zstd = zlib as typeof zlib & {
  createZstdDecompress?: (options: { params: Record<number, number> }) => Transform;
  constants: typeof zlib.constants & { ZSTD_d_windowLogMax: number };
};

export function zstdDecoder() {
  if (!zstd.createZstdDecompress) throw new Error("La recuperación de Zstandard requiere Node 22.15 o posterior.");
  return zstd.createZstdDecompress({ params: { [zstd.constants.ZSTD_d_windowLogMax]: 20 } });
}

export async function reconstructJpeg(source: string, target: string, signal?: AbortSignal) {
  await run("djxl", [source, target, "--num_threads=1", "--quiet"], { signal, timeout: 30_000, maxBuffer: 64 * 1024 });
}

export class PhotoArchiveBusy extends Error {}

// En Cloud Run /tmp ocupa memoria. Cada instancia reconstruye un solo JPEG a la vez.
let reconstructing = false;

async function openJxl(key: string, size: number, signal: AbortSignal): Promise<Readable> {
  if (reconstructing) throw new PhotoArchiveBusy("El conversor de fotos está ocupado");
  reconstructing = true;
  let dir: string | undefined;
  const clean = async () => {
    try {
      if (dir) await rm(dir, { recursive: true, force: true });
    } finally {
      reconstructing = false;
    }
  };
  try {
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(30_000)]);
    dir = await mkdtemp(path.join(tmpdir(), "arte-jxl-"));
    const src = path.join(dir, "original.jxl");
    const dst = path.join(dir, "original.jpg");
    const input = await storage().open(key);
    if (!input) throw new Error("Falta el original JPEG XL");
    await pipeline(input, createWriteStream(src), { signal: deadline });
    await reconstructJpeg(src, dst, deadline);
    if ((await stat(dst)).size !== size) throw new Error("La reconstrucción JPEG tiene un tamaño inesperado");
    await rm(src);

    // El archivo reconstruido se conserva solo hasta terminar o cancelar la respuesta.
    const output = createReadStream(dst);
    output.once("close", () => void clean().catch(console.error));
    return addAbortSignal(signal, output);
  } catch (error) {
    await clean();
    throw error;
  }
}

export async function openOriginal(id: string, photo: ArchivedPhoto, signal: AbortSignal): Promise<Readable> {
  const key = photoKey(id, `original.${photo.encoding}`);
  if (photo.encoding === "jxl") return openJxl(key, photo.size, signal);
  const output = photo.encoding === "zst" ? zstdDecoder() : photo.encoding === "br" ? zlib.createBrotliDecompress() : null;
  const input = await storage().open(key);
  if (!input) throw new Error("Falta el original archivado");
  if (!output) return addAbortSignal(signal, input);

  // pipeline comunica los fallos del objeto y cancela la lectura al cerrar el cliente.
  void pipeline(input, output, { signal }).catch(() => {});
  return output;
}
