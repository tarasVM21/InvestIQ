import test from 'node:test';
import assert from 'node:assert/strict';
import {
  balance,
  byKind,
  byMonth,
  emptyBook,
  money,
  monthly,
  parseAmount,
  setBalance,
  shiftMonth,
  sum,
  thisMonth,
  totals,
} from '../src/lib/money.js';
import { demoBook } from '../src/lib/demo.js';

test('Amounts use integer kopiykas with either decimal separator', () => {
  assert.equal(parseAmount('0'), 0);
  assert.equal(parseAmount('2 000,50'), 200050);
  assert.equal(parseAmount('1.7'), 170);
  assert.equal(parseAmount('0.01'), 1);
  assert.equal(money(200050), '2 000.50');
  assert.equal(money(parseAmount('0.1') + parseAmount('0.2')), '0.30');
  for (const entry of ['1.235', '-1', '+8', '1e3', '1.2.3', '', 'грн', '99999999999']) {
    assert.equal(parseAmount(entry), null, entry);
  }
});

test('Adding, adjusting and deleting entries keeps the current balance consistent', () => {
  const clean = emptyBook();
  assert.equal(balance(clean), 0);
  const book = setBalance(clean, 200050);
  book.entries.push({ kind: 'expense', amount: 2025 });
  assert.equal(balance(book), 198025);
  book.entries.push({ kind: 'income', amount: 50000 });
  assert.equal(balance(book), 248025);
  const adjusted = setBalance(book, 100000);
  assert.equal(balance(adjusted), 100000);
  assert.equal(balance(book), 248025);
  assert.equal(balance({ ...adjusted, entries: adjusted.entries.slice(1) }), 102025);
});

test('Monthly summary covers six months across a year boundary', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2025-12', 1), '2026-01');
  const data = [
    { date: '2025-12-30', amount: 1020 },
    { date: '2025-12-31', amount: 2040 },
    { date: '2026-01-02', amount: 500 },
    { date: '2025-05-01', amount: 1000 },
  ];
  const rows = monthly(data, '2026-01');
  assert.deepEqual(
    rows.map((row) => row.amount),
    [500, 3060, 0, 0, 0, 0],
  );
  assert.equal(rows.at(-1).period, '2025-08');
});

test('Chart groups repeated items and sorts by amount', () => {
  const rows = [
    { description: 'Кава', amount: 3000 },
    { description: 'Чай', amount: 3500 },
    { description: 'Кава', amount: 750 },
  ];
  assert.deepEqual(totals(rows, 'description'), [
    { label: 'Кава', amount: 3750 },
    { label: 'Чай', amount: 3500 },
  ]);
  assert.deepEqual(totals([], 'category'), []);
});

test('Demo report, category totals and ledger use the same amounts', () => {
  const book = demoBook();
  const data = byMonth(book.entries, thisMonth());
  assert.equal(balance(book), 5500000);
  const expense = byKind(data, 'expense');
  const income = byKind(data, 'income');
  assert.equal(sum(expense), 1800000);
  assert.equal(sum(income), 4650000);
  const categories = totals(expense, 'category');
  assert.equal(categories.length, 11);
  assert.equal(sum(categories), sum(expense));
  assert.equal(categories.find((c) => c.label === 'Продукти').amount, 500000);
  assert.equal(totals(income, 'category').length, 2);
  assert.equal(sum(income.filter((row) => row.category === 'Зарплата')), 4500000);
});
