import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { demoBook } from '../src/lib/demo.js';
import { balance, isoDay, thisMonth } from '../src/lib/money.js';
import {
  normalizeRates,
  currencyTools,
  alerts,
  budgetRows,
  payments,
  payBill,
  valuePositions,
} from '../src/lib/finance.js';
import { classify, forecast, overview } from '../src/lib/insights.js';
import { receiptFields } from '../src/lib/receipt.js';
import { workbook } from '../src/lib/export.js';

const sample = {
  date: '2024-01-01',
  usd: { uah: 40, eur: 0.8, xau: 1 / 3000, btc: 1 / 50000 },
};
const rates = normalizeRates(sample);
const expense = (date, amount) => ({ kind: 'expense', category: 'Продукти', date, amount });

test('Exchange rates preserve the UAH ledger and reject missing quotes', () => {
  const euro = currencyTools('EUR', rates, 'de');
  assert.equal(euro.cash(5500000), '1 100.00 EUR');
  assert.equal(euro.read('1 100,00'), 5500000);
  assert.equal(currencyTools('USD', rates).read('1.01'), 4040);
  assert.equal(currencyTools('UAH', rates).cash(1050), '10.50 грн');
  assert.equal(euro.read('1,001'), null);
  assert.throws(() => normalizeRates({ ...sample, usd: { ...sample.usd, btc: 0 } }));
  assert.throws(() => normalizeRates({ usd: sample.usd }));
});

test('Budget warnings start at 80% of the current month only', () => {
  const book = {
    entries: [expense('2024-01-02', 9999), expense('2024-02-01', 799)],
    limits: { '2024-02': { Продукти: 1000 } },
  };
  assert.equal(alerts(book, '2024-02-05').total, 0);
  book.entries.push(expense('2024-02-02', 1));
  assert.equal(alerts(book, '2024-02-05').near[0].ratio, 0.8);
  book.entries.push(expense('2024-02-03', 250));
  assert.equal(budgetRows(book, '2024-02')[0].left, -50);
  assert.equal(alerts(book, '2024-03-01').total, 0);
});

test('A recurring bill follows the last available day and can only be recorded once', () => {
  const bill = {
    id: 'A',
    name: 'Internet',
    category: 'Інше',
    amount: 4000,
    date: '2024-01-31',
    repeat: true,
  };
  const book = {
    opening: 6000,
    entries: [],
    bills: [bill, { ...bill, id: 'B', repeat: false }],
  };
  assert.equal(payments(book, '2023-12').length, 0);
  assert.equal(payments(book, '2024-01').length, 2);
  assert.equal(payments(book, '2025-02')[0].date, '2025-02-28');
  assert.equal(payments(book, '2024-03')[0].date, '2024-03-31');
  const feb = payments(book, '2024-02');
  assert.equal(feb.length, 1);
  assert.equal(feb[0].date, '2024-02-29');
  assert.equal(alerts(book, '2024-02-28').total, 0);
  assert.equal(alerts(book, '2024-02-29').total, 1);
  const next = payBill(book, feb[0]);
  assert.equal(balance(next), 2000);
  assert.equal(balance(book), 6000);
  assert.equal(alerts(next, '2024-02-29').total, 0);
  assert.equal(payBill(next, feb[0]), next);
  assert.equal(payBill(next, payments(next, '2024-03')[0]), next);
  assert.equal(payBill(book, { ...feb[0], date: '2999-02-28' }), book);
});

test('Portfolio values use dated quotes and manual prices in USD cents', () => {
  const rows = valuePositions(
    [
      { symbol: 'BTC', cost: 40000, units: 0.01 },
      { symbol: 'XAU', cost: 2800, units: 0.1 },
      { symbol: 'DEMO', cost: 110, price: 95, units: 2.5 },
    ],
    rates,
  );
  assert.deepEqual(
    rows.map((x) => x.profit),
    [10000, 2000, -3750],
  );
  assert.deepEqual(
    rows.map((x) => x.value),
    [50000, 30000, 23750],
  );
});

test('Local questions in Ukrainian, German and English use supported topics', () => {
  assert.equal(classify('Який у мене баланс?'), 'balance');
  assert.equal(classify('Wie kann ich sparen?'), 'savings');
  assert.equal(classify('What are my total expenses?'), 'spending');
  assert.equal(classify('Що купити?'), null);
  assert.equal(classify('42'), null);
});

test('The trend requires three observed months and forecasts the period after the selection', () => {
  const entries = [
    expense('2020-01-01', 100),
    expense('2020-02-03', 200),
    expense('2020-03-07', 300),
  ];
  assert.equal(forecast(entries, '2020-02'), null);
  assert.deepEqual(forecast(entries, '2020-03'), { period: '2020-04', amount: 400, count: 3 });
});

test('Receipt parsing ignores cash, VAT, dates and change, retaining the final total', () => {
  assert.deepEqual(
    receiptFields('MARKT\n29.02.2024\nGesamt 1.235,45 EUR\nGegeben 1300,00\nRückgeld 64,55'),
    { amount: '1235.45', description: 'MARKT', currency: 'EUR', date: '2024-02-29' },
  );
  assert.equal(receiptFields('Разом 34,50 грн\nПДВ 5,00\nРешта 100,00').amount, '34.50');
  assert.equal(
    receiptFields('2024-03-10\nTotal $17.55\nCash $100.00\nChange $82.45').date,
    '2024-03-10',
  );
  assert.equal(receiptFields('31.02.2024').date, isoDay());
  assert.equal(receiptFields('31.12.2024').amount, '');
});

test('Excel stores numeric amounts and safely escapes descriptions as text', () => {
  const data = unzipSync(workbook([['=1+1 <tag> & опис', -75.5]]));
  const xml = strFromU8(data['xl/worksheets/sheet1.xml']);
  assert.match(xml, /inlineStr/);
  assert.match(xml, /=1\+1 &lt;tag&gt; &amp; опис/);
  assert.match(xml, /<v>-75\.5<\/v>/);
  assert.doesNotMatch(xml, /<f>/);
});

test('The seeded plan and portfolio have no effect on the demo balance', () => {
  const book = demoBook();
  const report = overview(book, thisMonth());
  assert.equal(balance(book), 5500000);
  assert.equal(report.spent, 1800000);
  assert.equal(report.income, 4650000);
  assert.equal(report.groups[0].amount, 500000);
  assert.equal(alerts(book).near[0].left, 100000);
});
