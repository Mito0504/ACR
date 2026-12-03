"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import base from "../../data/catalogo.json";
import {
  SESSION_COOKIE,
  adminConfigured,
  clearFailures,
  clientKey,
  createSessionToken,
  isAdmin,
  loginBlocked,
  recordFailure,
  verifyCredentials,
} from "./auth";
import { deleteArticle, parseReferences, saveArticle, type ArticleInput } from "./articles";
import { IMPORTED_KEY, getCatalog, invalidateCatalog } from "./catalog";
import { mergeImports, parseImport, validateImport, type ImportReport } from "./catalog-import";
import { SITE } from "./site";
import { getJson, putJson, storage } from "./storage";
import { PORTADA_PREFIJO, getPortada, guardarPortada, normalizarPortada } from "./portada";
import type { CatalogData } from "./types";

async function guard() {
  if (!(await isAdmin())) redirect(`${SITE.panel}/login`);
}

/* ---------------------------------- Sesión --------------------------------- */

export async function login(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (!adminConfigured()) return { error: "La administración no está configurada en este servidor." };
  const ip = await clientKey();
  if (loginBlocked(ip)) return { error: "Demasiados intentos fallidos. Inténtelo de nuevo en una hora." };
  const ok = verifyCredentials(String(form.get("usuario") ?? ""), String(form.get("clave") ?? ""));
  if (!ok) {
    recordFailure(ip);
    return { error: "Usuario o contraseña incorrectos." };
  }
  clearFailures(ip);
  const token = createSessionToken();
  (await cookies()).set(SESSION_COOKIE, token.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: token.expires,
  });
  redirect(SITE.panel);
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}

/* --------------------------------- Artículos -------------------------------- */

export interface SaveState {
  error?: string;
  saved?: string;
}

const list = (form: FormData, name: string) => form.getAll(name).map(String).filter(Boolean);

export async function saveArticleAction(_: SaveState, form: FormData): Promise<SaveState> {
  await guard();
  const existing = String(form.get("existente") ?? "") || undefined;
  const input: ArticleInput = {
    slug: String(form.get("slug") ?? "").trim() || undefined,
    title: String(form.get("titulo") ?? ""),
    summary: String(form.get("resumen") ?? ""),
    body: String(form.get("cuerpo") ?? ""),
    kicker: String(form.get("rotulo") ?? ""),
    author: String(form.get("autor") ?? ""),
    works: list(form, "obras"),
    artists: list(form, "artistas"),
    cover: String(form.get("portada") ?? "") || undefined,
    references: parseReferences(String(form.get("referencias") ?? "")),
    status: form.get("accion") === "publicar" ? "publicado" : form.get("accion") === "despublicar" ? "borrador" : (String(form.get("estado")) === "publicado" ? "publicado" : "borrador"),
  };
  if (!input.title.trim()) return { error: "Escriba un título." };
  if (!input.summary.trim()) return { error: "Escriba un resumen (aparece en las fichas y al compartir)." };
  const catalog = await getCatalog();
  const missing = [...input.works.filter((w) => !catalog.work(w)), ...input.artists.filter((a) => !catalog.artist(a))];
  if (missing.length) return { error: `No existen en el catálogo: ${missing.join(", ")}.` };
  let article;
  try {
    article = await saveArticle(input, existing);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo guardar." };
  }
  revalidatePath("/", "layout");
  if (!existing) redirect(`${SITE.panel}/editar/${article.slug}?guardado=1`);
  return { saved: article.updated };
}

export async function deleteArticleAction(form: FormData) {
  await guard();
  await deleteArticle(String(form.get("slug") ?? ""));
  revalidatePath("/", "layout");
  redirect(SITE.panel);
}

/* --------------------------------- Catálogo --------------------------------- */

export interface ImportState {
  report?: ImportReport;
  applied?: boolean;
  error?: string;
}

export async function importCatalogAction(_: ImportState, form: FormData): Promise<ImportState> {
  await guard();
  const file = form.get("archivo");
  if (!(file instanceof File) || !file.size) return { error: "Elija un archivo JSON o CSV." };
  if (file.size > 60 * 1024 * 1024) return { error: "El archivo supera los 60 MB." };
  let parsed;
  try {
    parsed = parseImport(await file.text(), base as CatalogData);
  } catch {
    return { error: "No se pudo leer el archivo. ¿Es JSON o CSV con encabezados?" };
  }
  const catalog = await getCatalog();
  const report = validateImport(parsed.data, catalog.data, parsed.warnings);
  if (form.get("modo") !== "aplicar" || report.errors.length) return { report };
  const previous = await getJson<Partial<CatalogData>>(IMPORTED_KEY);
  // Copia de seguridad de la importación anterior antes de reemplazarla.
  if (previous) await putJson(`catalogo/respaldos/${new Date().toISOString().replace(/[:.]/g, "-")}.json`, previous);
  await putJson(IMPORTED_KEY, mergeImports(previous, parsed.data));
  invalidateCatalog();
  revalidatePath("/", "layout");
  return { report, applied: true };
}

/* --------------------------------- Mensajes --------------------------------- */

export async function deleteMessageAction(form: FormData) {
  await guard();
  const key = String(form.get("clave") ?? "");
  if (key.startsWith("mensajes/")) await storage().delete(key);
  revalidatePath(`${SITE.panel}/mensajes`);
}

/* ---------------------------------- Portada --------------------------------- */

export interface PortadaState {
  error?: string;
  saved?: string;
}

const MAX_IMAGEN = 12 * 1024 * 1024;

export async function savePortadaAction(_: PortadaState, form: FormData): Promise<PortadaState> {
  await guard();
  const actual = await getPortada();
  const txt = (k: string) => String(form.get(k) ?? "");
  let imagen = form.get("quitar-imagen") ? undefined : actual.imagen;
  const archivo = form.get("imagen");
  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > MAX_IMAGEN) return { error: "La imagen pesa más de 12 MB." };
    if (!/^image\/(jpeg|png|webp|avif)$/.test(archivo.type)) return { error: "Suba una imagen JPEG, PNG, WebP o AVIF." };
    try {
      const sharp = (await import("sharp")).default;
      const webp = await sharp(Buffer.from(await archivo.arrayBuffer()))
        .rotate()
        .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      imagen = `${PORTADA_PREFIJO}${Date.now().toString(36)}.webp`;
      await storage().put(imagen, webp, "image/webp");
    } catch {
      return { error: "No se pudo leer la imagen." };
    }
  }
  const obra = txt("obra");
  if (obra && !(await getCatalog()).work(obra)) return { error: `La obra «${obra}» no está en el catálogo.` };
  const portada = normalizarPortada({
    obra: obra || undefined,
    imagen,
    alt: txt("alt"),
    credito: txt("credito"),
    titulo: txt("titulo"),
    subtitulo: txt("subtitulo"),
    bajada: txt("bajada"),
    lateral: txt("lateral"),
    boton: { texto: txt("boton-texto"), enlace: txt("boton-enlace") },
    tono: txt("tono") as "claro" | "oscuro",
    estilo: txt("estilo") as "serif" | "sans",
    enfoque: { x: Number(txt("enfoque-x")), y: Number(txt("enfoque-y")) },
    cifras: form.get("cifras") === "on",
  });
  if (portada.imagen && !portada.alt) return { error: "Describa la imagen subida (texto alternativo)." };
  await guardarPortada(portada);
  if (actual.imagen && actual.imagen !== portada.imagen) await storage().delete(actual.imagen).catch(() => false);
  revalidatePath("/");
  return { saved: new Date().toISOString() };
}
