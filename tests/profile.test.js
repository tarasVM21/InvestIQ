import test from 'node:test';
import assert from 'node:assert/strict';
import { openProfile, persist } from '../src/lib/profile.js';
import { emptyBook, setBalance } from '../src/lib/money.js';

test('A local profile restores only its own ledger after sign-in', async (t) => {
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
  const email = 'local@example.test';
  const password = 'test-account-only';
  const { session, book } = await openProfile(email, password, true);
  assert.deepEqual(book, emptyBook());
  const changed = setBalance(book, 123456);
  await persist(session, changed);
  const reopened = await openProfile(email.toUpperCase(), password, false);
  assert.deepEqual(reopened.book, changed);
  assert.equal(reopened.session.email, email);
  assert.equal(reopened.session.provider, 'local');
  assert.equal(JSON.stringify([...saved]).includes(email), false);
  await assert.rejects(openProfile(email, 'incorrect', false), /Неправильний пароль/);
  await assert.rejects(openProfile(email, password, true), /профіль уже є/);
  await assert.rejects(openProfile('other@example.test', password, false), /не знайдено/);
});
