import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE } from "./site";

/**
 * Acceso exclusivo del administrador, como en historia.cr: ADMIN_USERNAME y
 * ADMIN_PASSWORD en variables de entorno (Secret Manager en Cloud Run) y una
 * cookie httpOnly firmada con HMAC. Cambiar las credenciales o SESSION_SECRET
 * invalida todas las sesiones. Sin ADMIN_PASSWORD el panel está deshabilitado.
 */
export const SESSION_COOKIE = "arte_admin";
export const EDIT_COOKIE = "arte_edicion";
const SESSION_DAYS = 7;

const sha256 = (v: string) => createHash("sha256").update(v).digest();
const same = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));

export const adminUsername = () => process.env.ADMIN_USERNAME?.trim() || null;
export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

let cachedKey: { material: string; key: string } | null = null;
function signingKey() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  const secret = process.env.SESSION_SECRET || "";
  const material = JSON.stringify([secret, adminUsername() ?? "", password]);
  if (cachedKey?.material === material) return cachedKey.key;
  const credentials = JSON.stringify([adminUsername() ?? "", password]);
  const key = secret
    ? createHmac("sha256", secret).update(credentials).digest("hex")
    : scryptSync(credentials, "arte.cr:sesion", 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("hex");
  cachedKey = { material, key };
  return key;
}

const sign = (payload: string, key: string) => createHmac("sha256", key).update(payload).digest("base64url");

export function verifyCredentials(username: string, password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const user = adminUsername();
  const userOk = user === null || same(username.trim().toLowerCase(), user.toLowerCase());
  const passOk = same(password, expected);
  return userOk && passOk;
}

export function createSessionToken() {
  const key = signingKey();
  if (!key) throw new Error("ADMIN_PASSWORD no está configurada.");
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  const payload = `${expires}.${randomBytes(16).toString("hex")}`;
  return { value: `${payload}.${sign(payload, key)}`, expires: new Date(expires) };
}

export function validSession(token: string | undefined) {
  if (!token || token.length > 256) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expires, nonce, signature] = parts;
  if (!/^\d{13}$/.test(expires) || Number(expires) < Date.now() || !/^[a-f0-9]{32}$/.test(nonce)) return false;
  const key = signingKey();
  if (!key) return false;
  const a = Buffer.from(sign(`${expires}.${nonce}`, key));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isAdmin() {
  return validSession((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect(`${SITE.panel}/login`);
}

/* ------------------------- Límite de intentos ------------------------- */

const attempts = new Map<string, number[]>();
const WINDOW = 3_600_000;
const MAX_FAILS = 5;

export async function clientKey() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",").map((entry) => entry.trim());
  const address = process.env.K_SERVICE ? forwarded?.at(-1) : forwarded?.[0] ?? h.get("x-real-ip");
  return address && /^[\da-f.:]+$/i.test(address) && address.length <= 64 ? address : "local";
}

export function loginBlocked(ip: string) {
  const now = Date.now();
  const list = (attempts.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length) attempts.set(ip, list);
  else attempts.delete(ip);
  return list.length >= MAX_FAILS;
}

export function recordFailure(ip: string) {
  if (attempts.size >= 4000 && !attempts.has(ip)) {
    const expired = Date.now() - WINDOW;
    for (const [key, values] of attempts) if ((values.at(-1) ?? 0) <= expired) attempts.delete(key);
    if (attempts.size >= 4000) attempts.delete(attempts.keys().next().value!);
  }
  attempts.set(ip, [...(attempts.get(ip) ?? []), Date.now()]);
}

export function clearFailures(ip: string) {
  attempts.delete(ip);
}
