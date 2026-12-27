import { useState } from 'react';
import { ArrowLeft, ChartNoAxesColumn, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  balance,
  money,
  monthName,
  parseAmount,
  setBalance,
  shiftMonth,
  thisMonth,
} from '../lib/money';
import Ledger from './Ledger';
import Reports from './Reports';

function Balance({ book, update, busy }) {
  const total = balance(book);
  const [value, setValue] = useState(null);
  const [error, warn] = useState('');
  const [showHint, hint] = useState(book.opening === null);
  async function confirm(e) {
    e.preventDefault();
    const amount = parseAmount(value ?? money(total));
    if (amount === null) return warn('Введіть суму від 0 з точністю до копійок.');
    if (await update(setBalance(book, amount))) {
      setValue(null);
      hint(false);
      warn('');
    }
  }
  return (
    <form className="balance" onSubmit={confirm}>
      <label htmlFor="balance">Баланс:</label>
      <div className="balanceInput">
        <input
          id="balance"
          className="total"
          value={value ?? money(total) + ' UAH'}
          placeholder={money(total)}
          inputMode="decimal"
          maxLength="16"
          autoComplete="off"
          onFocus={() => {
            setValue(value ?? '');
            hint(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setValue(null);
              warn('');
              e.target.blur();
            }
          }}
          onChange={(e) => {
            warn('');
            setValue(e.target.value);
          }}
          onBlur={() => {
            if (!value?.trim() || value === money(total)) setValue(null);
          }}
        />
        {showHint && book.opening === null && (
          <button className="hint" type="button" onClick={() => hint(false)}>
            <strong>Привіт! Для початку роботи внесіть свій поточний баланс рахунку!</strong>
            <span>Ви не можете витрачати гроші, поки їх у Вас немає :)</span>
          </button>
        )}
      </div>
      <button type="submit" className="button confirm" disabled={busy}>
        Підтвердити
      </button>
      {error && (
        <p className="balanceError" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function Period({ month, select }) {
  return (
    <div className="period">
      <span>Поточний період</span>
      <div className="switcher">
        <button onClick={() => select(shiftMonth(month, -1))} aria-label="Попередній місяць">
          <ChevronLeft size={18} />
        </button>
        <strong aria-live="polite">
          {monthName(month, false)} <span>{month.slice(0, 4)}</span>
        </strong>
        <button onClick={() => select(shiftMonth(month, 1))} aria-label="Наступний місяць">
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default function Workspace({ book, report, update, busy }) {
  const [month, select] = useState(thisMonth);
  const [kind, toggle] = useState('expense');
  return (
    <main className={'workspace ' + (report ? 'reportsPage' : 'ledgerPage')}>
      <div className="container">
        <h1 className="visuallyHidden">{report ? 'Звіти за місяць' : 'Доходи та витрати'}</h1>
        <div className="toolbar">
          {report && (
            <a aria-label="Повернутись на головну" className="back" href="#home">
              <ArrowLeft size={21} />
              <span>Повернутись на головну</span>
            </a>
          )}
          <Balance key={balance(book)} book={book} update={update} busy={busy} />
          {report ? (
            <Period month={month} select={select} />
          ) : (
            <a className="reportsLink" href="#reports">
              Перейти до розрахунків
              <ChartNoAxesColumn size={21} strokeWidth={3.5} />
            </a>
          )}
        </div>
        {report ? (
          <Reports entries={book.entries} month={month} kind={kind} toggle={toggle} />
        ) : (
          <Ledger
            book={book}
            busy={busy}
            update={update}
            month={month}
            select={select}
            kind={kind}
            toggle={toggle}
          />
        )}
      </div>
    </main>
  );
}
