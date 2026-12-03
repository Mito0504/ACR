"use server";

import { randomBytes } from "node:crypto";
import { clientKey } from "./auth";
import { putJson } from "./storage";

export interface ContactState {
  ok?: boolean;
  error?: string;
}

const recent = new Map<string, number[]>();
const LIMIT = 3;
const WINDOW = 3_600_000;

/** Guarda el mensaje en el almacenamiento (mensajes/), que el administrador lee en el panel. */
export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  // Campo trampa: invisible para las personas.
  if (String(form.get("sitio_web") ?? "")) return { ok: true };
  const name = String(form.get("nombre") ?? "").trim().slice(0, 120);
  const email = String(form.get("correo") ?? "").trim().slice(0, 200);
  const subject = String(form.get("asunto") ?? "").trim().slice(0, 200);
  const message = String(form.get("mensaje") ?? "").trim().slice(0, 5000);
  if (!name || !message) return { error: "Escriba su nombre y el mensaje." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Revise el correo electrónico." };
  const ip = await clientKey();
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) return { error: "Ya recibimos varios mensajes desde esta red. Inténtelo de nuevo más tarde." };
  if (recent.size >= 4000 && !recent.has(ip)) {
    for (const [key, values] of recent) if ((values.at(-1) ?? 0) <= now - WINDOW) recent.delete(key);
    if (recent.size >= 4000) recent.delete(recent.keys().next().value!);
  }
  recent.set(ip, [...list, now]);
  const at = new Date().toISOString();
  await putJson(`mensajes/${at.replace(/[:.]/g, "-")}-${randomBytes(3).toString("hex")}.json`, { at, name, email, subject, message });
  return { ok: true };
}
