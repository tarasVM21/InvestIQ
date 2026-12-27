import { balance, emptyBook, categories } from './money.js';

function check(test) {
  if (!test) throw new Error('invalid');
}
const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = (x) => typeof x === 'string' && x.length > 0 && x.length <= 256;
const cash = (x) => Number.isSafeInteger(x) && x > 0;
const date = (x) => text(x) && /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x));
function rows(list, valid) {
  check(Array.isArray(list));
  const ids = new Set();
  for (const row of list) {
    check(obj(row) && text(row.id) && !ids.has(row.id) && valid(row));
    ids.add(row.id);
  }
}
// Only the ledger is serialized. Login credentials, device settings and receipt images stay out.
export function validate(book) {
  check(
    obj(book) &&
      Object.keys(book).every((k) =>
        ['opening', 'entries', 'goals', 'limits', 'bills', 'positions'].includes(k),
      ),
  );
  check(book.opening === null || Number.isSafeInteger(book.opening));
  rows(
    book.entries,
    (e) =>
      ['expense', 'income'].includes(e.kind) &&
      categories[e.kind].includes(e.category) &&
      text(e.description) &&
      date(e.date) &&
      cash(e.amount),
  );
  check(Number.isSafeInteger(balance(book)));
  if (book.limits !== undefined) {
    check(obj(book.limits));
    for (const [month, items] of Object.entries(book.limits)) {
      check(/^\d{4}-\d\d$/.test(month) && obj(items));
      for (const [key, value] of Object.entries(items))
        check(categories.expense.includes(key) && cash(value));
    }
  }
  rows(
    book.goals ?? [],
    (g) =>
      text(g.name) &&
      cash(g.amount) &&
      Number.isSafeInteger(g.saved) &&
      g.saved >= 0 &&
      g.saved <= g.amount,
  );
  rows(
    book.bills ?? [],
    (b) =>
      text(b.name) &&
      date(b.date) &&
      cash(b.amount) &&
      categories.expense.includes(b.category) &&
      typeof b.repeat === 'boolean',
  );
  rows(
    book.positions ?? [],
    (p) =>
      text(p.symbol) &&
      /^[A-Z0-9.-]{1,12}$/.test(p.symbol) &&
      [p.units, p.cost, ...(['BTC', 'XAU'].includes(p.symbol) ? [] : [p.price])].every(
        (x) => Number.isFinite(x) && x > 0 && x <= 1000000,
      ),
  );
  return book;
}
export function unpack(record) {
  if (record === null) return { version: 0, book: emptyBook() };
  check(
    Number.isSafeInteger(record.version) &&
      record.version > 0 &&
      typeof record.payload === 'string',
  );
  return { version: record.version, book: validate(JSON.parse(record.payload)) };
}
// Never reapply a calculation made on an outdated balance.
export function pack(version, book) {
  check(Number.isSafeInteger(version) && version >= 0);
  const payload = JSON.stringify(validate(book));
  if (payload.length > 2000000) throw new Error('size');
  return { version: version + 1, payload };
}
export function compareAndSwap(current, record) {
  if ((current === null ? 0 : current.version) !== record.version - 1) return undefined;
  return record;
}

export function hasRecords(book) {
  return (
    book.opening !== null ||
    ['entries', 'goals', 'bills', 'positions'].some((key) => book[key]?.length) ||
    Object.values(book.limits || {}).some((m) => Object.keys(m).length)
  );
}
