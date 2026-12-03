import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { photoKey } from "./archivo-fotos";
import { markedPreview, publicWebp } from "./marca-agua";
import { storage } from "./storage";

const profiles = [{ side: 960, size: 280 }, { side: 1440, size: 240 }, { side: 2048, size: 208 }];
const localMedia = /^\/media\/([a-z0-9][a-z0-9._-]*\.webp)$/i;
const managedMedia = /^\/medios\/fotos\/([a-f0-9]{64})\/(?:miniatura|vista)\.webp$/;
const SECRET = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "arte.cr/teselas-publicas";
const sources = new Map<string, Promise<SourceImage | null>>();
const pendingTiles = new Map<string, Promise<Buffer | null>>();
const waiting: (() => void)[] = [];
const cachedTiles = new Map<string, { file: string; bytes: number }>();
let active = 0;
let cacheBytes = 0;
let temp: Promise<string> | undefined;

interface SourceImage { data: Buffer; hash: string; width: number; height: number; levels: Map<number, Promise<Buffer>> }

async function readSource(src: string): Promise<SourceImage | null> {
  const local = localMedia.exec(src), managed = managedMedia.exec(src);
  let data: Buffer | null;
  let marked = true;
  let replacePreviousMark = false;
  if (local) {
    const root = path.join(/* turbopackIgnore: true */ process.cwd(), "medios-teselas");
    try { data = await readFile(path.join(/* turbopackIgnore: true */ root, local[1])); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
  } else if (managed) {
    data = await storage().get(photoKey(managed[1], markedPreview("vista.webp")));
    if (!data) {
      marked = false;
      data = await storage().get(photoKey(managed[1], "vista.webp"));
      if (!data) {
        replacePreviousMark = true;
        data = await storage().get(photoKey(managed[1], markedPreview("vista.webp", 1)));
      }
    }
  } else return null;
  if (!data) return null;
  const input = sharp(data, { limitInputPixels: 5_000_000 });
  const { width, height } = await input.metadata();
  if (!width || !height || Math.max(width, height) <= 560) return null;
  const bytes = marked ? data : await publicWebp(input, 2048, 86, replacePreviousMark);
  const hash = createHash("sha256").update(bytes).digest("hex");
  return { data: bytes, width, height, hash, levels: new Map() };
}

function sourceFor(src: string) {
  let saved = sources.get(src);
  if (!saved) {
    saved = readSource(src).then((image) => {
      if (!image) sources.delete(src);
      return image;
    }).catch((error) => { sources.delete(src); throw error; });
    sources.set(src, saved);
    if (sources.size > 5) sources.delete(sources.keys().next().value!);
    const expiry = setTimeout(() => { if (sources.get(src) === saved) sources.delete(src); }, 120_000);
    expiry.unref();
  }
  return saved;
}

function grid(image: SourceImage, level: number) {
  const { side, size } = profiles[level];
  const ratio = Math.min(1, side / Math.max(image.width, image.height));
  return { width: Math.max(1, Math.round(image.width * ratio)), height: Math.max(1, Math.round(image.height * ratio)), size };
}

const sign = (value: string) => createHmac("sha256", SECRET).update(`arte.cr/tesela/v1/${value}`).digest("hex").slice(0, 32);

export async function tilePlan(src: string, level: number) {
  if (!Number.isInteger(level) || !profiles[level] || src.length > 180 || (!localMedia.test(src) && !managedMedia.test(src))) return null;
  const image = await sourceFor(src);
  if (!image) return null;
  const { width, height, size } = grid(image, level);
  const tiles = [];
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    const payload = Buffer.from(JSON.stringify([src, image.hash, level, x, y])).toString("base64url");
    const id = sign(payload);
    tiles.push({ x, y, w: Math.min(size, width - x), h: Math.min(size, height - y), url: `/teselas/${id.slice(0, 2)}/${id.slice(2, 4)}/${payload}.${id}` });
  }
  return { width, height, tiles };
}

function levelImage(image: SourceImage, level: number, width: number, height: number) {
  let saved = image.levels.get(level);
  if (!saved) {
    saved = sharp(image.data).resize(width, height, { fit: "fill" }).timeout({ seconds: 5 })
      .webp({ quality: 92 }).toBuffer().catch((error) => { image.levels.delete(level); throw error; });
    image.levels.set(level, saved);
  }
  return saved;
}

async function produceTile(id: string, image: SourceImage, level: number, x: number, y: number) {
  const { width, height, size } = grid(image, level);
  const raw = await levelImage(image, level, width, height);
  const data = await sharp(raw)
    .extract({ left: x, top: y, width: Math.min(size, width - x), height: Math.min(size, height - y) })
    .timeout({ seconds: 5 }).webp({ quality: 85 }).toBuffer();
  try {
    temp ??= mkdtemp(path.join(tmpdir(), "arte-teselas-"));
    const folder = path.join(await temp, String(level), id.slice(0, 2));
    const file = path.join(folder, `${id}.webp`);
    await mkdir(folder, { recursive: true });
    await writeFile(file, data);
    cachedTiles.set(id, { file, bytes: data.length });
    cacheBytes += data.length;
    while (cachedTiles.size > 256 || cacheBytes > 12 * 1024 * 1024) {
      const first = cachedTiles.keys().next().value!;
      const item = cachedTiles.get(first)!;
      cachedTiles.delete(first);
      cacheBytes -= item.bytes;
      await rm(item.file, { force: true });
    }
  } catch (error) {
    console.error("No se pudo guardar la tesela temporal", error);
  }
  return data;
}

export class TilesBusy extends Error {}

async function withTileSlot<T>(build: () => Promise<T>) {
  if (active >= 6) await new Promise<void>((resolve) => waiting.push(resolve));
  else active++;
  try { return await build(); }
  finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}

export async function tile(group: string, shard: string, token: string) {
  const match = /^([A-Za-z0-9_-]{1,450})\.([a-f0-9]{32})$/.exec(token);
  if (!match || match[2].slice(0, 4) !== group + shard || group.length !== 2 || shard.length !== 2) return null;
  const [, payload, id] = match;
  if (!timingSafeEqual(Buffer.from(id), Buffer.from(sign(payload)))) return null;
  const hit = cachedTiles.get(id);
  if (hit) {
    try { return await readFile(hit.file); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  }
  const current = pendingTiles.get(id);
  if (current) return current;
  if (pendingTiles.size >= 96) throw new TilesBusy();
  const load = async () => {
    const [src, hash, level, x, y] = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof src !== "string" || !profiles[level]) return null;
    const image = await sourceFor(src);
    if (!image || image.hash !== hash) return null;
    const { width, height, size } = grid(image, level);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height || x % size || y % size) return null;
    return produceTile(id, image, level, x, y);
  };
  const job = withTileSlot(load);
  pendingTiles.set(id, job);
  try { return await job; } finally { pendingTiles.delete(id); }
}
