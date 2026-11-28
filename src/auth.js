const cookieName = '__acr_editor';
const lifetime = 8 * 60 * 60;
const encoder = new TextEncoder();

function equal(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

const hash = async (value) => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));

async function sign(secret, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const localLoginEnabled = (env) => !env.SITES_ORIGIN && (env.EDITORIAL_PASSWORD?.length ?? 0) >= 24;
export const getOrigin = (request, env) => env.SITES_ORIGIN || env.EDITORIAL_ORIGIN || new URL(request.url).origin;

function cookie(request) {
  return request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]*)`))?.[1] ?? '';
}

export async function isEditor(request, env) {
  if (env.SITES_ORIGIN) {
    const identity = request.headers.get('oai-authenticated-user-id');
    const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
    return Boolean(identity && email && env.EDITORIAL_EMAIL && email === env.EDITORIAL_EMAIL.trim().toLowerCase());
  }
  if (!localLoginEnabled(env)) return false;
  const value = cookie(request);
  if (!/^\d{10}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(value)) return false;
  const [expiry, nonce, signature] = value.split('.');
  if (Number(expiry) < Date.now() / 1000) return false;
  const expected = await sign(env.EDITORIAL_PASSWORD, `${expiry}.${nonce}`);
  return equal(encoder.encode(signature), encoder.encode(expected));
}

export function sameOrigin(request, env) {
  return request.headers.get('origin') === getOrigin(request, env);
}

export async function localLogin(request, env, password) {
  if (!localLoginEnabled(env) || password.length > 1024) return '';
  if (!equal(await hash(password), await hash(env.EDITORIAL_PASSWORD))) return '';
  const value = `${Math.floor(Date.now() / 1000) + lifetime}.${crypto.randomUUID().replaceAll('-', '')}`;
  const signature = await sign(env.EDITORIAL_PASSWORD, value);
  return makeCookie(request, env, `${value}.${signature}`, lifetime);
}

export function makeCookie(request, env, value, maxAge) {
  const secure = getOrigin(request, env).startsWith('https:') ? '; Secure' : '';
  return `${cookieName}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Strict${secure}`;
}
