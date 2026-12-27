import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createStore, get, update } from 'idb-keyval';
import { accountId, readBook } from './profile.js';
import { emptyBook } from './money.js';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const browserKeys = createStore('investiq-device', 'keys');

function avatar(url) {
  try {
    const photo = new URL(url);
    if (photo.protocol === 'https:' && photo.hostname.endsWith('.googleusercontent.com'))
      return photo.href;
  } catch {
    return null;
  }
  return null;
}

export async function verifyGoogle(credential, audience, nonce, keys = googleKeys) {
  if (!audience || !nonce) throw new Error('Google sign-in requires a client and nonce.');
  const { payload } = await jwtVerify(credential, keys, {
    algorithms: ['RS256'],
    audience,
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    requiredClaims: ['sub', 'iat', 'exp', 'nonce', 'email'],
    maxTokenAge: '10m',
    clockTolerance: 30,
  });
  if (
    payload.nonce !== nonce ||
    (payload.azp && payload.azp !== audience) ||
    typeof payload.sub !== 'string' ||
    !payload.sub.trim() ||
    typeof payload.email !== 'string' ||
    !/^[^\s@]+@[^\s@]+$/.test(payload.email) ||
    payload.email_verified !== true
  )
    throw new Error('Unverified Google account.');
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  return {
    id: await accountId('google', payload.sub),
    email: payload.email,
    name: name || payload.email.split('@')[0],
    picture: avatar(payload.picture),
  };
}

export async function openGoogleProfile(identity) {
  const { id } = identity;
  let key = await get(id, browserKeys);
  if (!key) {
    if (localStorage.getItem(id) !== null) throw new Error('Missing local device key.');
    const fresh = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ]);
    await update(id, (existing) => existing ?? fresh, browserKeys);
    key = await get(id, browserKeys);
  }
  const session = { ...identity, provider: 'google', key };
  const raw = localStorage.getItem(id);
  const book = raw === null ? emptyBook() : await readBook(JSON.parse(raw), key);
  return { session, book };
}
