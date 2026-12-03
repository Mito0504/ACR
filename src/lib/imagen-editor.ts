import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { photoKey, readArchivedPhoto, type ArchivedPhoto } from "./archivo-fotos";
import { PHOTO_TYPES, photoUrls, type PhotoFormat } from "./foto-rutas";
import { markedPreview, publicWebp } from "./marca-agua";
import { storage } from "./storage";

export async function saveEditorPhoto(file: File) {
  if (file.size > 12 * 1024 * 1024) throw new Error("La imagen pesa más de 12 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const id = createHash("sha256").update(bytes).digest("hex");
  const meta = await sharp(bytes, { limitInputPixels: 80_000_000 }).metadata();
  const format = (meta.format === "jpeg" ? "jpg" : meta.format === "heif" && meta.compression === "av1" ? "avif" : meta.format) as PhotoFormat;
  if (!Object.hasOwn(PHOTO_TYPES, format) || !meta.width || !meta.height) throw new Error("Suba una imagen JPEG, PNG, TIFF, AVIF, WebP o GIF.");
  const { width, height } = meta.autoOrient ?? { width: meta.width, height: meta.height };
  const dir = await mkdtemp(path.join(tmpdir(), "arte-edicion-foto-"));
  async function put(name: string, data: Buffer | string, type: string) {
    const file = path.join(dir, name);
    await writeFile(file, data);
    await storage().putFileIfAbsent(photoKey(id, name), file, type);
  }
  try {
    if (!(await readArchivedPhoto(id))) {
      const archive: ArchivedPhoto = { version: 1, format, width, height, encoding: "source", size: bytes.length, storedSize: bytes.length };
      await put("original.source", bytes, PHOTO_TYPES[format]);
      await put("archivo.json", JSON.stringify(archive), "application/json");
    }
    for (const [name, side] of [["miniatura.webp", 560], ["vista.webp", 2048]] as const) {
      const key = markedPreview(name);
      if (!(await storage().exists(photoKey(id, key)))) await put(key, await publicWebp(sharp(bytes, { limitInputPixels: 80_000_000 }), side), "image/webp");
    }
    return { ...photoUrls(id, format), width, height };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
