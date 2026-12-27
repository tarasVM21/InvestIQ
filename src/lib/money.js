export const categories = {
  expense: [
    'Транспорт',
    'Продукти',
    'Здоров’я',
    'Алкоголь',
    'Розваги',
    'Все для дому',
    'Техніка',
    'Комуналка, зв’язок',
    'Спорт, хобі',
    'Навчання',
    'Інше',
  ],
  income: ['Зарплата', 'Додатковий дохід'],
};
export const months = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];

const pad = (n) => String(n).padStart(2, '0');
export const isoDay = (d = new Date()) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const prettyDay = (date) => date.split('-').reverse().join('.');
export const thisMonth = () => isoDay().slice(0, 7);
export function shiftMonth(month, offset) {
  const [year, num] = month.split('-').map(Number);
  return isoDay(new Date(year, num - 1 + offset, 1)).slice(0, 7);
}
export function monthName(month, year = true) {
  return months[Number(month.slice(5, 7)) - 1] + (year ? ' ' + month.slice(0, 4) : '');
}
export function parseAmount(value) {
  const normalized = String(value)
    .trim()
    .replace(/[\s\u00a0]/g, '')
    .replace(',', '.');
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, cents = ''] = normalized.split('.');
  return Number(whole) * 100 + Number(cents.padEnd(2, '0'));
}
export function money(value) {
  const number = Math.abs(value);
  const whole = String(Math.floor(number / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (value < 0 ? '−' : '') + whole + '.' + pad(number % 100);
}
export const sum = (list) => list.reduce((v, t) => v + t.amount, 0);
export const byKind = (list, kind) => list.filter((t) => t.kind === kind);
export const byMonth = (list, month) => list.filter((t) => t.date.startsWith(month));
export function balance(book) {
  return (
    (book.opening ?? 0) +
    sum(byKind(book.entries, 'income')) -
    sum(byKind(book.entries, 'expense'))
  );
}
export function setBalance(book, target) {
  return { ...book, opening: (book.opening ?? 0) + target - balance(book) };
}
export function totals(list, key) {
  const groups = new Map();
  list.forEach((t) => {
    const k = t[key];
    groups.set(k, (groups.get(k) ?? 0) + t.amount);
  });
  return Array.from(groups, ([label, amount]) => ({ label, amount })).sort(
    (a, b) => b.amount - a.amount,
  );
}
export function monthly(list, month) {
  return Array.from({ length: 6 }, (_, i) => {
    const period = shiftMonth(month, -i);
    return { period, amount: sum(byMonth(list, period)) };
  });
}
export function emptyBook() {
  return { opening: null, entries: [] };
}
