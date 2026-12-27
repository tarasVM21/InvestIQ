import { Receipt } from './Tools';
import { Search } from 'lucide-react';
import { budgetRows } from '../lib/finance';
import { useUI } from '../UI';
import { useRef, useState } from 'react';
import { CalendarDays, Calculator, Trash2 } from 'lucide-react';
import { balance, byKind, byMonth, isoDay, monthly, prettyDay, thisMonth } from '../lib/money';
import Modal from './Modal';
import Category from './Category';

function EntryForm({ book, kind, update, busy, select, month }) {
  const { t, read, code, rates } = useUI();
  const expense = kind === 'expense';
  const text = expense ? 'Опис товару' : 'Опис прибутку';
  const [date, setDate] = useState(() => (month === thisMonth() ? isoDay() : month + '-01'));
  const [description, describe] = useState('');
  const [category, choose] = useState('');
  const [price, setPrice] = useState('');
  const [error, warn] = useState('');
  const input = useRef(null);
  const dateInput = useRef(null);
  function clear() {
    describe('');
    choose('');
    setPrice('');
    warn('');
  }
  async function submit(e) {
    e.preventDefault();
    if (!date || date > isoDay()) return warn('Оберіть дату не пізніше сьогоднішньої.');
    if (!description.trim()) return warn('Додайте опис операції.');
    if (!category) return warn('Оберіть категорію.');
    const amount = read(price);
    if (!amount) return warn('Введіть додатну суму, наприклад 125,50.');
    if (expense && amount > balance(book))
      return warn('На балансі недостатньо коштів. Перевірте суму або додайте дохід.');
    const item = {
      id: crypto.randomUUID(),
      date,
      description: description.trim(),
      amount,
      kind,
      category,
    };
    const next = { ...book, opening: book.opening ?? 0, entries: [item, ...book.entries] };
    if (await update(next)) {
      clear();
      select(date.slice(0, 7));
    }
  }
  return (
    <>
      <form className="entry" onSubmit={submit} noValidate>
        <label
          className="calendar"
          onClick={(e) => {
            if (e.target !== dateInput.current && dateInput.current.showPicker) {
              e.preventDefault();
              dateInput.current.showPicker();
            }
          }}
        >
          <CalendarDays size={21} />
          <span>{prettyDay(date) || t('Дата')}</span>
          <input
            ref={dateInput}
            type="date"
            aria-label={t('Дата операції')}
            value={date}
            max={isoDay()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <div className="entryFields">
          <input
            className="description"
            placeholder={t(text)}
            aria-label={t(text)}
            maxLength={70}
            value={description}
            onChange={(e) => describe(e.target.value)}
          />
          <Category selected={category} kind={kind} onChoose={choose} />
          <div className="amountField">
            <input
              ref={input}
              inputMode="decimal"
              aria-label={t('Сума')}
              placeholder={'0,00 ' + code}
              maxLength={15}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            <button
              type="button"
              aria-label={t('Ввести суму')}
              onClick={() => input.current.focus()}
            >
              <Calculator size={20} />
            </button>
          </div>
        </div>
        <div className="buttonRow">
          <button disabled={busy} className="button orange" type="submit">
            {t('Ввести')}
          </button>
          <button
            className="button outline"
            type="button"
            onClick={() => {
              clear();
              select(thisMonth());
              setDate(isoDay());
            }}
          >
            {t('Очистити')}
          </button>
        </div>
        {error && (
          <p className="entryError" role="alert">
            {t(error)}
          </p>
        )}
      </form>
      {expense && (
        <Receipt
          accept={(r) => {
            setDate(r.date);
            describe(r.description);
            choose('');
            warn('');
            setPrice(
              r.amount
                ? r.currency && r.currency !== code
                  ? ((Number(r.amount) * rates[r.currency]) / rates[code]).toFixed(2)
                  : r.amount
                : '',
            );
            input.current?.focus();
          }}
        />
      )}
    </>
  );
}

function History({ items, remove, expense, month, filtered }) {
  const { t, cash, monthText, label } = useUI();
  return (
    <div
      className="scrollTable"
      tabIndex={0}
      role="region"
      aria-label={t('Операції') + ' · ' + monthText(month)}
    >
      <table>
        <caption className="visuallyHidden">
          {t(expense ? 'Витрати' : 'Дохід')} · {monthText(month)}
        </caption>
        <thead>
          <tr>
            <th>{t('Дата')}</th>
            <th>{t('Опис')}</th>
            <th>{t('Категорія')}</th>
            <th>{t('Сума')}</th>
            <th>
              <span className="visuallyHidden">{t('Видалити')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="dateCell">{prettyDay(item.date)}</td>
              <td className="descCell" title={label(item)}>
                {label(item)}
              </td>
              <td className="categoryCell">{t(item.category)}</td>
              <td className={expense ? 'negative' : 'positive'}>
                {expense ? '− ' : ''}
                {cash(item.amount)}
              </td>
              <td className="removeCell">
                <button
                  aria-label={t('Видалити') + ' ' + label(item)}
                  title={t('Видалити')}
                  onClick={() => remove(item)}
                >
                  <Trash2 size={17} />
                </button>
              </td>
            </tr>
          ))}
          {Array.from({ length: Math.max(0, 9 - items.length) }, (_, i) => (
            <tr className="blank" key={i} aria-hidden="true">
              <td colSpan="5" />
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && (
        <p className="emptyMessage">
          {t(filtered ? 'Нічого не знайдено' : 'За цей місяць ще немає операцій')}
        </p>
      )}
    </div>
  );
}

export default function Ledger({ book, kind, toggle, update, busy, month, select }) {
  const { t, number, monthText, label, cash } = useUI();
  const [pending, remove] = useState(null);
  const expense = kind === 'expense';
  const [query, search] = useState('');
  const all = byKind(book.entries, kind);
  const notice = expense ? budgetRows(book, month).find((r) => r.ratio >= 0.8) : null;
  const items = byMonth(all, month)
    .filter((x) =>
      [label(x), t(x.category), x.date, prettyDay(x.date), number(x.amount)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const anchor =
    month < monthly([], thisMonth())[5].period || month > thisMonth() ? month : thisMonth();
  const canDelete = pending?.kind !== 'income' || pending.amount <= balance(book);
  async function confirm() {
    if (!canDelete) {
      remove(null);
      return;
    }
    if (
      await update({ ...book, entries: book.entries.filter((item) => item.id !== pending.id) })
    )
      remove(null);
  }
  return (
    <>
      <div className="tabs" role="group" aria-label={t('Тип операції')}>
        <button
          aria-pressed={expense}
          onClick={() => {
            toggle('expense');
            search('');
          }}
        >
          {t('Витрати')}
        </button>
        <button
          aria-pressed={!expense}
          onClick={() => {
            toggle('income');
            search('');
          }}
        >
          {t('Дохід')}
        </button>
      </div>
      <section className="ledger panel" aria-label={t(expense ? 'Витрати' : 'Дохід')}>
        <EntryForm
          key={kind + month}
          book={book}
          kind={kind}
          update={update}
          busy={busy}
          select={select}
          month={month}
        />
        <div className={'ledgerTools ' + (expense ? '' : 'incomeTools')}>
          <label className="find">
            <Search size={16} />
            <input
              aria-label={t('Пошук операцій')}
              placeholder={t('Пошук операцій')}
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {notice && (
            <a href="#plan" className={'limitBadge ' + (notice.ratio >= 1 ? 'danger' : '')}>
              {t(notice.category)} · {Math.floor(notice.ratio * 100)}% {t('ліміту')}
            </a>
          )}
        </div>
        <div className="tables">
          <History
            filtered={!!query}
            key={kind + month + items.length}
            items={items}
            expense={expense}
            remove={remove}
            month={month}
          />
          <aside className="summary">
            <h2>{t('Зведення')}</h2>
            {monthly(all, anchor).map((row) => (
              <button
                type="button"
                key={row.period}
                title={monthText(row.period)}
                aria-pressed={row.period === month}
                onClick={() => select(row.period)}
              >
                <span>{monthText(row.period, false)}</span>
                <span>{number(row.amount)}</span>
              </button>
            ))}
            {month !== thisMonth() && (
              <button className="today" onClick={() => select(thisMonth())}>
                {t('Поточний місяць')}
              </button>
            )}
          </aside>
        </div>
      </section>
      {pending && (
        <Modal
          title={t(canDelete ? 'Ви впевнені?' : 'Операцію неможливо видалити')}
          onConfirm={confirm}
          onClose={() => remove(null)}
          yes={t(canDelete ? 'Так' : 'Гаразд')}
          no={t(canDelete ? 'Ні' : 'Назад')}
        >
          {!canDelete && (
            <p>
              {t(
                'Після видалення доходу баланс стане від’ємним. Спершу скоригуйте баланс або витрати.',
              )}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
