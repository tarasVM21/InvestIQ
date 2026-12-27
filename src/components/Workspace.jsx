import Planner from './Planner';
import Portfolio from './Portfolio';
import Assistant from './Assistant';
import { Export } from './Tools';
import { useUI } from '../UI';
import { useState } from 'react';
import { ArrowLeft, ChartNoAxesColumn, ChevronLeft, ChevronRight } from 'lucide-react';
import { balance, setBalance, shiftMonth, thisMonth } from '../lib/money';
import Ledger from './Ledger';
import Reports from './Reports';

function Balance({ book, update, busy }) {
  const { t, number, read, code } = useUI();
  const total = balance(book);
  const [value, setValue] = useState(null);
  const [error, warn] = useState('');
  const [showHint, hint] = useState(book.opening === null);
  async function confirm(e) {
    e.preventDefault();
    const amount = value === null ? total : read(value);
    if (amount === null) return warn('Введіть суму від 0 з точністю до копійок.');
    if (await update(setBalance(book, amount))) {
      setValue(null);
      hint(false);
      warn('');
    }
  }
  return (
    <form className="balance" onSubmit={confirm}>
      <label htmlFor="balance">{t('Баланс')}:</label>
      <div className="balanceInput">
        <input
          id="balance"
          className="total"
          value={value ?? number(total) + ' ' + code}
          placeholder={number(total)}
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
            if (!value?.trim() || value === number(total)) setValue(null);
          }}
        />
        {showHint && book.opening === null && (
          <button className="hint" type="button" onClick={() => hint(false)}>
            <strong>
              {t('Привіт! Для початку роботи внесіть свій поточний баланс рахунку!')}
            </strong>
            <span>{t('Ви не можете витрачати гроші, поки їх у Вас немає :)')}</span>
          </button>
        )}
      </div>
      <button type="submit" className="button confirm" disabled={busy}>
        {t('Підтвердити')}
      </button>
      {error && (
        <p className="balanceError" role="alert">
          {t(error)}
        </p>
      )}
    </form>
  );
}

function Period({ month, select }) {
  const { t, monthText } = useUI();
  return (
    <div className="period">
      <span>{t('Поточний період')}</span>
      <div className="switcher">
        <button
          onClick={() => select(shiftMonth(month, -1))}
          aria-label={t('Попередній місяць')}
        >
          <ChevronLeft size={18} />
        </button>
        <strong aria-live="polite">
          {monthText(month, false)} <span>{month.slice(0, 4)}</span>
        </strong>
        <button onClick={() => select(shiftMonth(month, 1))} aria-label={t('Наступний місяць')}>
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default function Workspace({ book, page, update, busy, external = 0 }) {
  const { t, code, lang, monthText } = useUI();
  const [month, select] = useState(thisMonth);
  const [kind, toggle] = useState('expense');
  const report = page === 'reports';
  const title = {
    home: 'Доходи та витрати',
    reports: 'Звіти за місяць',
    plan: 'Мій план',
    portfolio: 'Портфель',
    assistant: 'Аналіз бюджету',
  }[page];
  const shared = { month, book, update, busy };
  return (
    <main
      className={
        'workspace ' + (report ? 'reportsPage' : page === 'home' ? 'ledgerPage' : 'extraPage')
      }
    >
      <div className="container">
        {report || page === 'home' ? (
          <>
            <h1 className="visuallyHidden">{t(title)}</h1>
            <div className="toolbar">
              {report ? (
                <a aria-label={t('Повернутись на головну')} className="back" href="#home">
                  <ArrowLeft size={21} />
                  <span>{t('Повернутись на головну')}</span>
                </a>
              ) : (
                <div className="monthTools">
                  <Export book={book} month={month} />
                  <span>{monthText(month)}</span>
                </div>
              )}
              <Balance key={balance(book) + code} book={book} update={update} busy={busy} />
              {report ? (
                <Period month={month} select={select} />
              ) : (
                <a className="reportsLink" href="#reports">
                  {t('Перейти до розрахунків')}
                  <ChartNoAxesColumn size={21} strokeWidth={3.5} />
                </a>
              )}
            </div>
            {report ? (
              <>
                <Reports entries={book.entries} month={month} kind={kind} toggle={toggle} />
                <div className="bottomExport">
                  <Export book={book} month={month} />
                </div>
              </>
            ) : (
              <Ledger key={code} {...shared} select={select} kind={kind} toggle={toggle} />
            )}
          </>
        ) : (
          <>
            <div className="extraHeader">
              <h1>{t(title)}</h1>
              {page !== 'portfolio' && <Period month={month} select={select} />}
            </div>
            {page === 'plan' && <Planner key={month + code + external} {...shared} />}
            {page === 'portfolio' && <Portfolio key={external} {...shared} />}
            {page === 'assistant' && <Assistant key={month + lang + code} {...shared} />}
          </>
        )}
      </div>
    </main>
  );
}
