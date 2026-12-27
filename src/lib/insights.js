import { byKind, byMonth, sum, totals, shiftMonth, thisMonth } from './money.js';

const examples = {
  balance: [
    'скільки залишилося баланс на рахунку',
    'поточний залишок грошей',
    'balance left available money',
    'kontostand saldo wie viel geld übrig',
  ],
  income: [
    'дохід зарплата скільки зароблено надходження',
    'які мої доходи дохід за місяць',
    'earnings income salary received',
    'einkommen einnahmen gehalt verdient',
  ],
  leader: [
    'найбільші витрати категорія лідер',
    'на що йде найбільше грошей',
    'biggest largest spending category most expensive',
    'größte ausgabe wofür am meisten ausgegeben',
  ],
  savings: [
    'як заощадити зменшити економити витрати',
    'де можна зекономити заощадження',
    'how to save money savings reduce costs',
    'wie kann ich sparen ausgaben senken',
  ],
  trend: [
    'порівняння з минулим місяцем',
    'як змінилися витрати динаміка',
    'compare previous last month change',
    'vergleich letzten vormonat entwicklung',
  ],
  forecast: [
    'прогноз витрат на наступний місяць',
    'скільки витрачу прогнозування',
    'forecast predict next month estimate',
    'prognose nächsten monat schätzung',
  ],
  spending: [
    'витрати разом загалом скільки витрачено',
    'скільки я витратив витрати за місяць',
    'expenses total spending spent',
    'ausgaben insgesamt ausgegeben',
  ],
};
function features(input) {
  const words = input.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  return words.flatMap((word) =>
    word.length < 3
      ? []
      : [
          word,
          ...Array.from({ length: word.length - 2 }, (_, i) => '~' + word.slice(i, i + 3)),
        ],
  );
}
const vocabulary = new Set();
const model = Object.entries(examples).map(([key, texts]) => {
  const tokens = texts.flatMap(features);
  const counts = new Map();
  for (const word of tokens) {
    vocabulary.add(word);
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return { key, counts, size: tokens.length };
});
export function classify(input) {
  const tokens = features(input).filter((token) => vocabulary.has(token));
  if (!tokens.some((w) => !w.startsWith('~')) && new Set(tokens).size < 3) return null;
  const scores = model
    .map(({ key, counts, size }) => ({
      key,
      score: tokens.reduce(
        (value, w) => value + Math.log(((counts.get(w) ?? 0) + 1) / (size + vocabulary.size)),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score);
  return scores[0].score - scores[1].score > 0.15 ? scores[0].key : null;
}
export function history(entries, month) {
  return Array.from({ length: 6 }, (_, i) => {
    const period = shiftMonth(month, i - 5);
    return { period, amount: sum(byKind(byMonth(entries, period), 'expense')) };
  });
}
export function forecast(entries, month) {
  const current = thisMonth();
  const through = month >= current ? shiftMonth(current, -1) : month;
  const ahead = month >= current ? 2 : 1;
  const values = history(entries, through).map((row) => row.amount);
  const first = values.findIndex((v) => v > 0);
  const ys = values.slice(first);
  if (ys.filter((v) => v > 0).length < 3) return null;
  const mid = (ys.length - 1) / 2;
  const mean = ys.reduce((s, n) => s + n, 0) / ys.length;
  const slope =
    ys.reduce((s, y, i) => s + (i - mid) * (y - mean), 0) /
    ys.reduce((s, _, i) => s + (i - mid) ** 2, 0);
  return {
    amount: Math.max(0, Math.round(mean + slope * (ys.length - 1 + ahead - mid))),
    count: ys.length,
    period: shiftMonth(through, ahead),
  };
}
export function overview(book, month) {
  const rows = byMonth(book.entries, month);
  const expenses = byKind(rows, 'expense');
  const groups = totals(expenses, 'category');
  const previous = sum(byKind(byMonth(book.entries, shiftMonth(month, -1)), 'expense'));
  return {
    groups,
    previous,
    spent: sum(expenses),
    income: sum(byKind(rows, 'income')),
    series: history(book.entries, month),
  };
}
