import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, compareAndSwap } from '../src/lib/sync.js';
import { demoBook } from '../src/lib/demo.js';
import { emptyBook } from '../src/lib/money.js';
test('full journal, limits, portfolio, goals and scheduled bills round trip', () => {
  const book = demoBook();
  assert.deepEqual(unpack(pack(0, book)), { version: 1, book });
  assert.deepEqual(unpack(null), { book: emptyBook(), version: 0 });
});
test('concurrent updates and second imports cannot replace a newer journal', () => {
  const first = pack(0, demoBook());
  const other = pack(0, emptyBook());
  assert.equal(compareAndSwap(null, first), first);
  assert.equal(compareAndSwap(first, other), undefined);
  const newer = pack(1, emptyBook());
  assert.equal(compareAndSwap(first, newer), newer);
  assert.equal(compareAndSwap(newer, pack(1, demoBook())), undefined);
});
test('bad cloud records are not treated as an empty journal', () => {
  for (const bad of [
    { version: 1, payload: '{}' },
    { version: 0, payload: 'null' },
    { version: 1, payload: 'broken' },
  ])
    assert.throws(() => unpack(bad));
  for (const bad of [
    { entries: [{}] },
    { opening: 1.123 },
    { positions: [{ id: 'AAA' }] },
    { goals: [null] },
    { limits: { '2026-01': { Інше: -2 } } },
    { session: {} },
  ])
    assert.throws(() => pack(1, { ...emptyBook(), ...bad }));
});
import { hasRecords } from '../src/lib/sync.js';
test('only empty journals can receive an import, even after deleting a temporary goal', () => {
  assert.equal(hasRecords({ ...emptyBook(), goals: [] }), false);
  assert.equal(hasRecords({ ...emptyBook(), opening: 0 }), true);
  assert.equal(hasRecords({ ...emptyBook(), limits: { '2026-01': { Інше: 500 } } }), true);
  assert.equal(hasRecords(demoBook()), true);
});
