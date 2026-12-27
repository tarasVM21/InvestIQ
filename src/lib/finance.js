import { isoDay, byKind, byMonth, money, parseAmount, balance, totals } from './money.js';

export function normalizeRates(snapshot) {
  const { usd, date } = snapshot;
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !['uah', 'eur', 'btc', 'xau'].every((key) => Number.isFinite(usd?.[key]) && usd[key] > 0)
  )
    throw new Error('Invalid snapshot');
  return {
    date,
    UAH: 1,
    USD: usd.uah,
    EUR: usd.uah / usd.eur,
    BTC: 1 / usd.btc,
    XAU: 1 / usd.xau,
  };
}
export function currencyTools(code, rates, lang = 'uk') {
  const rate = rates[code];
  const unit = code === 'UAH' && lang === 'uk' ? 'грн' : code;
  const convert = (value) => Math.round(value / rate);
  const number = (value) => money(convert(value));
  const read = (input) => {
    const v = parseAmount(input);
    if (v === null) return null;
    const base = Math.round(v * rate);
    return Number.isSafeInteger(base) && base <= 999999999999 ? base : null;
  };
  return { code, unit, convert, number, read, cash: (value) => number(value) + ' ' + unit };
}

export function budgetRows(book, month) {
  const spent = new Map(
    totals(byKind(byMonth(book.entries, month), 'expense'), 'category').map(
      ({ label, amount }) => [label, amount],
    ),
  );
  return Object.entries(book.limits?.[month] ?? {})
    .map(([category, amount]) => {
      const used = spent.get(category) || 0;
      return { category, amount, used, ratio: used / amount, left: amount - used };
    })
    .sort((a, b) => b.ratio - a.ratio);
}

export const daysInMonth = (month) =>
  new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
export function payments(book, month) {
  const paid = new Set(book.entries.map((e) => e.billId));
  return (book.bills ?? [])
    .filter((b) => (b.repeat ? b.date.slice(0, 7) <= month : b.date.startsWith(month)))
    .map((b) => {
      const day = Math.min(Number(b.date.slice(-2)), daysInMonth(month));
      const date = month + '-' + String(day).padStart(2, '0');
      const billId = b.id + '@' + month;
      return { ...b, date, billId, paid: paid.has(billId) };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function payBill(book, bill) {
  if (bill.date > isoDay() || book.entries.some((e) => e.billId === bill.billId)) return book;
  const row = {
    id: crypto.randomUUID(),
    date: bill.date,
    billId: bill.billId,
    kind: 'expense',
    description: bill.name,
    category: bill.category,
    amount: bill.amount,
  };
  if (balance(book) < row.amount) return book;
  return { ...book, entries: [row, ...book.entries] };
}
export function alerts(book, today = isoDay()) {
  const month = today.slice(0, 7);
  const due = payments(book, month).filter((b) => !b.paid && b.date <= today);
  const near = budgetRows(book, month).filter((x) => x.ratio >= 0.8);
  return { due, near, total: near.length + due.length };
}
export function valuePositions(positions, rates) {
  return positions.map((pos) => {
    const current =
      pos.symbol === 'BTC' || pos.symbol === 'XAU' ? rates[pos.symbol] : pos.price;
    const value = Math.round(current * pos.units * 100);
    const cost = Math.round(pos.cost * pos.units * 100);
    return { ...pos, current, value, costCents: cost, profit: value - cost };
  });
}
export function restore(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem('investiq:' + name)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function remember(name, value) {
  try {
    localStorage.setItem('investiq:' + name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
