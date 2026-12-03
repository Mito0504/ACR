import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { Readable } from "node:stream";
import { Storage } from "@google-cloud/storage";

/**
 * Almacenamiento persistente, con la misma idea que historia.cr:
 *
 *   gcs    Google Cloud Storage cuando existe GCS_BUCKET_NAME. Usa las
 *          credenciales predeterminadas de la aplicación (en Cloud Run, la
 *          cuenta de servicio del servicio). Nunca claves JSON.
 *   local  Archivos bajo CONTENT_DIR (por defecto ./content) en desarrollo.
 *
 * Las claves se validan siempre: sin rutas absolutas, «..» ni caracteres raros.
 */
export interface StorageDriver {
  readonly name: "gcs" | "local";
  get(key: string): Promise<Buffer | null>;
  open(key: string): Promise<Readable | null>;
  exists(key: string): Promise<boolean>;
  put(key: string, data: Buffer | string, contentType?: string, gzip?: boolean): Promise<void>;
  putFileIfAbsent(key: string, filename: string, contentType: string): Promise<number>;
  update(key: string, change: (current: Buffer | null) => Buffer): Promise<void>;
  delete(key: string): Promise<boolean>;
  list(prefix: string): Promise<string[]>;
}

const KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)*$/;

export function isValidKey(key: unknown): key is string {
  return typeof key === "string" && key.length <= 512 && KEY_RE.test(key) && !key.split("/").some((p) => p === "." || p === "..");
}

function assertKey(key: string) {
  if (!isValidKey(key)) throw new Error(`Clave de almacenamiento inválida: ${JSON.stringify(key)}`);
}

const TYPES: Record<string, string> = {
  json: "application/json; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  avif: "image/avif",
};
export const contentTypeFor = (key: string) => TYPES[key.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

export function localDriver(root: string): StorageDriver {
  const base = path.resolve(/* turbopackIgnore: true */ root);
  const file = (key: string) => {
    assertKey(key);
    const full = path.resolve(/* turbopackIgnore: true */ base, ...key.split("/"));
    if (!full.startsWith(base + path.sep)) throw new Error("Clave fuera del directorio de contenido");
    return full;
  };
  const queues = new Map<string, Promise<void>>();
  const driver: StorageDriver = {
    name: "local",
    async get(key) {
      try {
        return await fs.readFile(file(key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    async open(key) {
      try {
        const handle = await fs.open(file(key), "r");
        return handle.createReadStream();
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    async exists(key) {
      try {
        return (await fs.stat(file(key))).isFile();
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        throw error;
      }
    },
    async put(key, data) {
      const target = file(key);
      await fs.mkdir(path.dirname(target), { recursive: true });
      // Escritura atómica: un lector nunca ve un archivo a medias.
      const tmp = `${target}.${randomUUID()}.tmp`;
      await fs.writeFile(tmp, data);
      await fs.rename(tmp, target);
    },
    async putFileIfAbsent(key, filename) {
      const target = file(key);
      const tmp = `${target}.${randomUUID()}.tmp`;
      await fs.mkdir(path.dirname(target), { recursive: true });
      try {
        await fs.copyFile(filename, tmp);
        // El enlace publica el archivo completo sin reemplazar a otro escritor.
        await fs.link(tmp, target);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      } finally {
        await fs.rm(tmp, { force: true });
      }
      return (await fs.stat(target)).size;
    },
    async update(key, change) {
      const previous = queues.get(key);
      const next = (previous?.catch(() => {}) ?? Promise.resolve()).then(async () => {
        await driver.put(key, change(await driver.get(key)), "application/json");
      });
      queues.set(key, next);
      try { await next; } finally { if (queues.get(key) === next) queues.delete(key); }
    },
    async delete(key) {
      try {
        await fs.unlink(file(key));
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        throw error;
      }
    },
    async list(prefix) {
      const dir = prefix.replace(/\/$/, "");
      if (dir) assertKey(dir);
      const out: string[] = [];
      const walk = async (rel: string) => {
        let entries;
        try {
          entries = await fs.readdir(path.join(base, rel), { withFileTypes: true });
        } catch {
          return;
        }
        for (const entry of entries) {
          const key = rel ? `${rel}/${entry.name}` : entry.name;
          if (entry.isDirectory()) await walk(key);
          else if (!entry.name.endsWith(".tmp")) out.push(key);
        }
      };
      await walk(dir);
      return out.sort();
    },
  };
  return driver;
}

export function gcsDriver(bucketName: string): StorageDriver {
  const bucket = new Storage().bucket(bucketName);
  return {
    name: "gcs",
    async get(key) {
      assertKey(key);
      try {
        const [data] = await bucket.file(key).download();
        return data;
      } catch (error) {
        if ((error as { code?: number }).code === 404) return null;
        throw error;
      }
    },
    async open(key) {
      assertKey(key);
      try {
        const [meta] = await bucket.file(key).getMetadata();
        return bucket.file(key, { generation: meta.generation }).createReadStream({ decompress: false });
      } catch (error) {
        if ((error as { code?: number }).code === 404) return null;
        throw error;
      }
    },
    async exists(key) {
      assertKey(key);
      const [found] = await bucket.file(key).exists();
      return found;
    },
    async put(key, data, contentType, gzip) {
      assertKey(key);
      await bucket.file(key).save(typeof data === "string" ? Buffer.from(data) : data, {
        contentType: contentType ?? contentTypeFor(key),
        gzip,
        resumable: false,
        metadata: { cacheControl: "no-store" },
      });
    },
    async putFileIfAbsent(key, filename, contentType) {
      assertKey(key);
      const { size } = await fs.stat(filename);
      try {
        await bucket.upload(filename, {
          destination: key,
          resumable: size >= 5 * 1024 * 1024,
          metadata: { contentType, cacheControl: "no-store" },
          preconditionOpts: { ifGenerationMatch: 0 },
        });
        return size;
      } catch (error) {
        if ((error as { code?: number }).code !== 412) throw error;
        const [meta] = await bucket.file(key).getMetadata();
        return Number(meta.size);
      }
    },
    async update(key, change) {
      assertKey(key);
      const object = bucket.file(key);
      for (let attempt = 0; attempt < 4; attempt++) {
        let generation: string | number = 0;
        let data: Buffer | null = null;
        try {
          const [info] = await object.getMetadata();
          if (!info.generation) throw new Error("El archivo no tiene una generación de Storage.");
          generation = info.generation;
          [data] = await bucket.file(key, { generation }).download();
        } catch (error) {
          if ((error as { code?: number }).code !== 404) throw error;
          if (generation !== 0) continue;
        }
        const next = change(data);
        try {
          await object.save(next, {
            contentType: "application/json", gzip: next.byteLength >= 4096, resumable: false,
            metadata: { cacheControl: "no-store" }, preconditionOpts: { ifGenerationMatch: generation },
          });
          return;
        } catch (error) {
          if ((error as { code?: number }).code !== 412) throw error;
        }
      }
      throw new Error("Hubo otra edición simultánea. Vuelva a guardar.");
    },
    async delete(key) {
      assertKey(key);
      try {
        await bucket.file(key).delete();
        return true;
      } catch (error) {
        if ((error as { code?: number }).code === 404) return false;
        throw error;
      }
    },
    async list(prefix) {
      const [files] = await bucket.getFiles({ prefix });
      return files.map((f) => f.name).sort();
    },
  };
}

let driver: StorageDriver | null = null;

export function storage(): StorageDriver {
  if (!driver) {
    const bucket = process.env.GCS_BUCKET_NAME?.trim();
    driver = bucket ? gcsDriver(bucket) : localDriver(process.env.CONTENT_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "content"));
  }
  return driver;
}

export async function getJson<T>(key: string): Promise<T | null> {
  const data = await storage().get(key);
  return data ? (JSON.parse(data.toString("utf8")) as T) : null;
}

export async function putJson(key: string, value: unknown, compact = false) {
  const data = JSON.stringify(value, null, compact ? undefined : 1);
  await storage().put(key, data, "application/json; charset=utf-8", compact && Buffer.byteLength(data) >= 4096);
}

export async function changeJson<T>(key: string, change: (current: T | null) => T) {
  await storage().update(key, (data) => Buffer.from(JSON.stringify(change(data ? JSON.parse(data.toString("utf8")) as T : null))));
}
