// Demo sign-in: username + password, then a 6-digit code from an
// authenticator app (standard TOTP, the same kind of code Microsoft
// Authenticator shows). It all runs in the browser, so it's a stand-in
// for a real login, not security.
import { CONFIG } from './config.js';

const SESSION_KEY = 'mtrack.session';

function base32ToBytes(base32) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = base32.replace(/=+$/, '').replace(/\s+/g, '').toUpperCase();
  let bits = '';
  for (const ch of clean) {
    const v = alphabet.indexOf(ch);
    if (v === -1) throw new Error('Invalid base32 secret');
    bits += v.toString(2).padStart(5, '0');
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return bytes;
}

export async function totpCode(secret, timeMs = Date.now(), step = 30) {
  const counter = Math.floor(timeMs / 1000 / step);
  const msg = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c & 0xff; c = Math.floor(c / 256); }
  const key = await crypto.subtle.importKey('raw', base32ToBytes(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const offset = sig[sig.length - 1] & 0x0f;
  const bin = ((sig[offset] & 0x7f) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
  return String(bin % 1_000_000).padStart(6, '0');
}

export function checkPassword(username, password) {
  const user = CONFIG.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
  return user && user.password === password ? user : null;
}

export async function checkCode(user, code) {
  const now = Date.now();
  for (const drift of [0, -30_000, 30_000]) {
    if ((await totpCode(user.totpSecret, now + drift)) === code.trim()) return true;
  }
  return false;
}

export function startSession(user) {
  const session = { username: user.username, displayName: user.displayName, initials: user.initials, at: Date.now() };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
  location.href = 'index.html';
}

// Call at the top of every protected page. Returns null (and redirects) when signed out.
export function requireSession() {
  const s = getSession();
  if (!s) {
    const next = location.pathname.split('/').pop() + location.search + location.hash;
    location.replace(`index.html?next=${encodeURIComponent(next || 'board.html')}`);
    return null;
  }
  return s;
}
