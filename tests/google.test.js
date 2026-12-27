import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT, generateKeyPair } from 'jose';
import { createStore, del } from 'idb-keyval';
import { openGoogleProfile, verifyGoogle } from '../src/lib/google.js';
import { accountId, persist } from '../src/lib/profile.js';
import { emptyBook, setBalance } from '../src/lib/money.js';

const { privateKey, publicKey } = await generateKeyPair('RS256');
const client = 'test-client';
const nonce = crypto.randomUUID();
const person = {
  sub: 'person-one',
  email: 'person@example.test',
  name: 'Test Person',
  picture: 'https://lh3.googleusercontent.com/photo',
  email_verified: true,
  nonce,
  iss: 'https://accounts.google.com',
  aud: client,
};

function token(changes = {}) {
  return new SignJWT({ ...person, ...changes })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);
}

const identity = async (changes) =>
  verifyGoogle(await token(changes), client, nonce, publicKey);

test('Only verified claims from the intended client can open a Google profile', async () => {
  const valid = await identity();
  assert.equal(valid.email, person.email);
  assert.equal(valid.name, person.name);
  assert.equal(valid.picture, person.picture);
  assert.notEqual(valid.id, await accountId('local', person.email));
  assert.equal((await identity({ email: 'changed@example.test' })).id, valid.id);
  assert.equal((await identity({ picture: 'https://example.test/image' })).picture, null);
  for (const changes of [
    { iss: 'https://example.test' },
    { aud: 'other' },
    { azp: 'other' },
    { email_verified: false },
    { nonce: 'different' },
    { sub: '' },
  ])
    await assert.rejects(identity(changes));
  const other = await generateKeyPair('RS256');
  await assert.rejects(verifyGoogle(await token(), client, nonce, other.publicKey));
  const expired = await new SignJWT(person)
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt('-10m')
    .setExpirationTime('-1m')
    .sign(privateKey);
  await assert.rejects(verifyGoogle(expired, client, nonce, publicKey));
});

test('Switching Google users keeps the two local books separate, even after an email change', async (t) => {
  const saved = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const first = await identity();
  const a = await openGoogleProfile(first);
  assert.equal(a.session.key.extractable, false);
  assert.equal(a.session.provider, 'google');
  const changed = setBalance(a.book, 481222);
  await persist(a.session, changed);
  assert.equal(JSON.stringify([...saved]).includes(person.email), false);
  assert.equal(JSON.stringify([...saved]).includes('opening'), false);
  const b = await openGoogleProfile(await identity({ sub: 'person-two' }));
  assert.deepEqual(b.book, emptyBook());
  await persist(b.session, setBalance(b.book, 6700));
  const returned = await openGoogleProfile(await identity({ email: 'other@example.test' }));
  assert.deepEqual(returned.book, changed);
  const old = saved.get(first.id);
  await del(first.id, createStore('investiq-device', 'keys'));
  await assert.rejects(openGoogleProfile(first), /Missing local device key/);
  assert.equal(saved.get(first.id), old);
});
