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
import { byKind, byMonth, money, sum, totals } from '../lib/money';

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
  const top = items[0].amount;
  return (
    <section className="chart panel" aria-label={'Діаграма за описом — ' + category}>
      <h2 className="visuallyHidden">{category}</h2>
      <div
        className="chartScroll"
        tabIndex={0}
        role="region"
        aria-label="Суми за описом операції"
      >
        <ul className="bars">
          {items.map((item) => (
            <li key={item.label} title={item.label + ' · ' + money(item.amount) + ' грн'}>
              <div className="barSpace">
                <span className="barValue">{money(item.amount).replace(/\.00$/, '')} грн</span>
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
  const amounts = new Map(totals(data, 'category').map((row) => [row.label, row.amount]));
  const groups = details.filter(([name]) => amounts.has(name));
  const [active, activate] = useState(null);
  const current = amounts.has(active) ? active : groups[0]?.[0];
  const list = totals(
    data.filter((row) => row.category === current),
    'description',
  );
  function switchKind() {
    toggle(kind === 'expense' ? 'income' : 'expense');
  }
  return (
    <>
      <section className="breakdown panel" aria-label="Розподіл за категоріями">
        <div className="switcher">
          <button onClick={switchKind} aria-label="Попередній тип звіту">
            <ChevronLeft size={18} />
          </button>
          <h2>{kind === 'expense' ? 'Витрати' : 'Доходи'}</h2>
          <button onClick={switchKind} aria-label="Наступний тип звіту">
            <ChevronRight size={18} />
          </button>
        </div>
        {!groups.length ? (
          <p className="noData">
            За обраний місяць немає {kind === 'expense' ? 'витрат' : 'доходів'}.{' '}
            <a href="#home">Додати операцію</a>
          </p>
        ) : (
          <div className="groups">
            {groups.map(([name, Icon, label]) => (
              <button key={name} onClick={() => activate(name)} aria-pressed={current === name}>
                <span>{money(amounts.get(name))}</span>
                <span className="picture">
                  <Icon size={56} strokeWidth={1.05} aria-hidden="true" />
                </span>
                <span>{label || name}</span>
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
  const data = byMonth(entries, month);
  const expenses = byKind(data, 'expense');
  const income = byKind(data, 'income');
  return (
    <>
      <section className="totals panel" aria-label="Підсумок за місяць">
        <p>
          Витрати: <strong className="negative">− {money(sum(expenses))} грн.</strong>
        </p>
        <p>
          Доходи: <strong className="positive">+ {money(sum(income))} грн.</strong>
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
