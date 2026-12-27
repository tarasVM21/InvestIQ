import { useRef, useState } from 'react';
import { CalendarDays, Calculator, Trash2 } from 'lucide-react';
import {
  balance,
  byKind,
  byMonth,
  isoDay,
  money,
  monthName,
  monthly,
  parseAmount,
  prettyDay,
  thisMonth,
} from '../lib/money';
import Modal from './Modal';
import Category from './Category';

function EntryForm({ book, kind, update, busy, select, month }) {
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
    const amount = parseAmount(price);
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
    const next = { opening: book.opening ?? 0, entries: [item, ...book.entries] };
    if (await update(next)) {
      clear();
      select(date.slice(0, 7));
    }
  }
  return (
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
        <span>{prettyDay(date) || 'Дата'}</span>
        <input
          ref={dateInput}
          type="date"
          aria-label="Дата операції"
          value={date}
          max={isoDay()}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <div className="entryFields">
        <input
          className="description"
          placeholder={text}
          aria-label={text}
          maxLength={70}
          value={description}
          onChange={(e) => describe(e.target.value)}
        />
        <Category selected={category} kind={kind} onChoose={choose} />
        <div className="amountField">
          <input
            ref={input}
            inputMode="decimal"
            aria-label="Сума"
            placeholder="0,00"
            maxLength={15}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <button type="button" aria-label="Ввести суму" onClick={() => input.current.focus()}>
            <Calculator size={20} />
          </button>
        </div>
      </div>
      <div className="buttonRow">
        <button disabled={busy} className="button orange" type="submit">
          Ввести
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
          Очистити
        </button>
      </div>
      {error && (
        <p className="entryError" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function History({ items, remove, expense, month }) {
  return (
    <div
      className="scrollTable"
      tabIndex={0}
      role="region"
      aria-label={'Операції за ' + monthName(month)}
    >
      <table>
        <caption className="visuallyHidden">
          {expense ? 'Витрати' : 'Дохід'} за {monthName(month)}
        </caption>
        <thead>
          <tr>
            <th>Дата</th>
            <th>Опис</th>
            <th>Категорія</th>
            <th>Сума</th>
            <th>
              <span className="visuallyHidden">Видалити</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="dateCell">{prettyDay(item.date)}</td>
              <td className="descCell" title={item.description}>
                {item.description}
              </td>
              <td className="categoryCell">{item.category}</td>
              <td className={expense ? 'negative' : 'positive'}>
                {expense ? '− ' : ''}
                {money(item.amount)} грн.
              </td>
              <td className="removeCell">
                <button
                  aria-label={'Видалити ' + item.description}
                  title="Видалити"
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
      {!items.length && <p className="emptyMessage">За цей місяць ще немає операцій</p>}
    </div>
  );
}

export default function Ledger({ book, kind, toggle, update, busy, month, select }) {
  const [pending, remove] = useState(null);
  const expense = kind === 'expense';
  const all = byKind(book.entries, kind);
  const items = byMonth(all, month).sort((a, b) => b.date.localeCompare(a.date));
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
      <div className="tabs" role="group" aria-label="Тип операції">
        <button aria-pressed={expense} onClick={() => toggle('expense')}>
          Витрати
        </button>
        <button aria-pressed={!expense} onClick={() => toggle('income')}>
          Дохід
        </button>
      </div>
      <section className="ledger panel" aria-label={expense ? 'Витрати' : 'Дохід'}>
        <EntryForm
          key={kind + month}
          book={book}
          kind={kind}
          update={update}
          busy={busy}
          select={select}
          month={month}
        />
        <div className="tables">
          <History
            key={kind + month + items.length}
            items={items}
            expense={expense}
            remove={remove}
            month={month}
          />
          <aside className="summary">
            <h2>Зведення</h2>
            {monthly(all, anchor).map((row) => (
              <button
                type="button"
                key={row.period}
                title={monthName(row.period)}
                aria-pressed={row.period === month}
                onClick={() => select(row.period)}
              >
                <span>{monthName(row.period, false)}</span>
                <span>{money(row.amount)}</span>
              </button>
            ))}
            {month !== thisMonth() && (
              <button className="today" onClick={() => select(thisMonth())}>
                Поточний місяць
              </button>
            )}
          </aside>
        </div>
      </section>
      {pending && (
        <Modal
          title={canDelete ? 'Ви впевнені?' : 'Операцію неможливо видалити'}
          onConfirm={confirm}
          onClose={() => remove(null)}
          yes={canDelete ? 'Так' : 'Гаразд'}
          no={canDelete ? 'Ні' : 'Назад'}
        >
          {!canDelete && (
            <p>
              Після видалення доходу баланс стане від’ємним. Спершу скоригуйте баланс або
              витрати.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
