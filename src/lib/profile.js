import { emptyBook } from './money.js';
const encoder = new TextEncoder();
const encode = (bytes) =>
  btoa(Array.from(new Uint8Array(bytes), (n) => String.fromCharCode(n)).join(''));
const decode = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const random = (size) => crypto.getRandomValues(new Uint8Array(size));

async function accountKey(password, salt) {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
export async function persist(session, book) {
  if (session.demo) {
    localStorage.setItem('investiq:sample', JSON.stringify(book));
    return;
  }
  const iv = random(12);
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    session.key,
    encoder.encode(JSON.stringify(book)),
  );
  localStorage.setItem(
    session.id,
    JSON.stringify({ iv: encode(iv), data: encode(data), salt: encode(session.salt) }),
  );
}
export async function openProfile(email, password, register) {
  const normalized = email.trim().toLowerCase();
  const id =
    'investiq:local:' +
    encode(await crypto.subtle.digest('SHA-256', encoder.encode(normalized)));
  const saved = localStorage.getItem(id);
  if (register && saved) throw new Error('Цей профіль уже є в браузері. Натисни «Увійти».');
  if (!register && !saved)
    throw new Error('Профіль не знайдено. Натисни «Реєстрація» або відкрий демо.');
  const raw = saved ? JSON.parse(saved) : null;
  const salt = raw ? decode(raw.salt) : random(16);
  const key = await accountKey(password, salt);
  const session = { id, salt, key, name: normalized.split('@')[0] };
  let book = emptyBook();
  if (raw) {
    try {
      const json = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: decode(raw.iv) },
        key,
        decode(raw.data),
      );
      book = JSON.parse(new TextDecoder().decode(json));
    } catch {
      throw new Error('Неправильний пароль для цього профілю.');
    }
  } else await persist(session, book);
  return { session, book };
}
