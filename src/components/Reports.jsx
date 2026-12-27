import { useUI } from '../UI';
import { useState } from 'react';
import {
  ShoppingBasket,
  Martini,
  HandHeart,
  Car,
  Sofa,
  Wrench,
  ReceiptText,
  Dumbbell,
  BookOpen,
  LampCeiling,
  MailOpen,
  Banknote,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { byKind, byMonth, sum, totals } from '../lib/money';

function Kite() {
  return (
    <svg
      viewBox="0 0 56 56"
      width="56"
      height="56"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m20 5 28 3 3 26-30-2zM18 3l35 33M50 6 19 34m2-2c-8 9 10 12 4 17S4 41 3 50c-.1 2 2 3 2 3" />
    </svg>
  );
}
const details = [
  ['Продукти', ShoppingBasket],
  ['Алкоголь', Martini],
  ['Розваги', Kite],
  ['Здоров’я', HandHeart],
  ['Транспорт', Car],
  ['Все для дому', Sofa],
  ['Техніка', Wrench],
  ['Комуналка, зв’язок', ReceiptText],
  ['Спорт, хобі', Dumbbell],
  ['Навчання', BookOpen],
  ['Інше', LampCeiling],
  ['Зарплата', MailOpen, 'ЗП'],
  ['Додатковий дохід', Banknote, 'Дод. дохід'],
];

function Chart({ items, category }) {
  const { t, number, cash, unit } = useUI();
  const top = items[0].amount;
  return (
    <section className="chart panel" aria-label={t('Діаграма за описом') + ' — ' + t(category)}>
      <h2 className="visuallyHidden">{t(category)}</h2>
      <div
        className="chartScroll"
        tabIndex={0}
        role="region"
        aria-label={t('Суми за описом операції')}
      >
        <ul className="bars">
          {items.map((item) => (
            <li key={item.label} title={item.label + ' · ' + cash(item.amount)}>
              <div className="barSpace">
                <span className="barValue">
                  {number(item.amount).replace(/\.00$/, '')} {unit}
                </span>
                <span
                  aria-hidden="true"
                  className="bar"
                  style={{ '--ratio': item.amount / top }}
                />
              </div>
              <span className="barLabel">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Breakdown({ data, kind, toggle }) {
  const { t, number, label: localLabel } = useUI();
  const amounts = new Map(totals(data, 'category').map((row) => [row.label, row.amount]));
  const groups = details.filter(([name]) => amounts.has(name));
  const [active, activate] = useState(null);
  const current = amounts.has(active) ? active : groups[0]?.[0];
  const list = totals(
    data
      .filter((row) => row.category === current)
      .map((row) => ({ ...row, description: localLabel(row) })),
    'description',
  );
  function switchKind() {
    toggle(kind === 'expense' ? 'income' : 'expense');
  }
  return (
    <>
      <section className="breakdown panel" aria-label={t('Розподіл за категоріями')}>
        <div className="switcher">
          <button onClick={switchKind} aria-label={t('Попередній тип звіту')}>
            <ChevronLeft size={18} />
          </button>
          <h2>{t(kind === 'expense' ? 'Витрати' : 'Доходи')}</h2>
          <button onClick={switchKind} aria-label={t('Наступний тип звіту')}>
            <ChevronRight size={18} />
          </button>
        </div>
        {!groups.length ? (
          <p className="noData">
            {t(
              kind === 'expense'
                ? 'За цей місяць ще немає витрат.'
                : 'За цей місяць ще немає доходів.',
            )}
            <a href="#home">{t('Додати операцію')}</a>
          </p>
        ) : (
          <div className="groups">
            {groups.map(([name, Icon, label]) => (
              <button key={name} onClick={() => activate(name)} aria-pressed={current === name}>
                <span>{number(amounts.get(name))}</span>
                <span className="picture">
                  <Icon size={56} strokeWidth={1.05} aria-hidden="true" />
                </span>
                <span>{t(label || name)}</span>
              </button>
            ))}
          </div>
        )}
      </section>
      {list.length > 0 && <Chart items={list} category={current} key={current} />}
    </>
  );
}

export default function Reports({ entries, month, kind, toggle }) {
  const { t, cash } = useUI();
  const data = byMonth(entries, month);
  const expenses = byKind(data, 'expense');
  const income = byKind(data, 'income');
  return (
    <>
      <section className="totals panel" aria-label={t('Підсумок за місяць')}>
        <p>
          {t('Витрати')}: <strong className="negative">− {cash(sum(expenses))}</strong>
        </p>
        <p>
          {t('Доходи')}: <strong className="positive">+ {cash(sum(income))}</strong>
        </p>
      </section>
      <Breakdown
        key={month + kind}
        data={kind === 'expense' ? expenses : income}
        kind={kind}
        toggle={toggle}
      />
    </>
  );
}
