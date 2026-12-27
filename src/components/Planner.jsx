import { useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Target,
  CalendarDays,
  ChartPie,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { isoDay, prettyDay, categories, balance } from '../lib/money';
import { budgetRows, daysInMonth, payments, payBill } from '../lib/finance';
import { Sheet } from './Controls';
import { useUI } from '../UI';

export function Meter({ ratio }) {
  return (
    <span className="meter" aria-hidden="true">
      <span style={{ width: Math.min(100, ratio * 100) + '%' }} />
    </span>
  );
}

function EditPlan({ type, row, book, month, close, update, busy }) {
  const { t, number, read, code } = useUI();
  const [error, warn] = useState('');
  const goal = type === 'goals',
    budget = type === 'limits';
  const available = categories.expense.filter(
    (cat) => !budget || row?.category === cat || !book.limits?.[month]?.[cat],
  );
  const label = goal ? 'Ціль' : budget ? 'Місячний ліміт' : 'Платіж';
  async function save(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const fromField = (field) => {
      const input = data.get(field);
      return row && input === number(row[field]) ? row[field] : read(input || '0');
    };
    const amount = fromField('amount');
    const name = data.get('name')?.trim();
    const category = data.get('category');
    if (!amount || (!budget && !name)) return warn('Заповніть поля й укажіть додатну суму.');
    const next = { ...book };
    if (budget) {
      const limits = { ...book.limits?.[month] };
      if (row) delete limits[row.category];
      limits[category] = amount;
      next.limits = { ...book.limits, [month]: limits };
    } else {
      const item = { id: row?.id ?? crypto.randomUUID(), name, amount };
      if (goal) {
        item.saved = fromField('saved');
        if (item.saved === null || item.saved > amount)
          return warn('Перевірте суму накопичень.');
      } else {
        item.category = category;
        item.date = data.get('date');
        item.repeat = data.get('repeat') === 'on';
      }
      next[type] = [item, ...(book[type] ?? []).filter((i) => i.id !== item.id)];
    }
    if (await update(next)) close();
  }
  return (
    <Sheet title={t(label)} close={close}>
      <form className="flow" onSubmit={save}>
        {!budget && (
          <label>
            {t('Назва')}
            <input
              name="name"
              maxLength="56"
              required
              defaultValue={row?.demo ? t(row.name) : row?.name}
            />
          </label>
        )}
        {!goal && (
          <label>
            {t('Категорія')}
            <select name="category" defaultValue={row?.category}>
              {available.map((c) => (
                <option key={c} value={c}>
                  {t(c)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {t(goal ? 'Потрібно' : 'Сума')} · {code}
          <input
            name="amount"
            inputMode="decimal"
            maxLength="16"
            required
            defaultValue={row ? number(row.amount) : ''}
          />
        </label>
        {goal && (
          <label>
            {t('Накопичено')} · {code}
            <input
              name="saved"
              inputMode="decimal"
              maxLength="16"
              defaultValue={row ? number(row.saved) : '0'}
            />
          </label>
        )}
        {type === 'bills' && (
          <>
            <label>
              {t('Перша дата')}
              <input
                type="date"
                name="date"
                required
                min="1900-01-01"
                max="2099-12-31"
                defaultValue={
                  row?.date ?? (isoDay().startsWith(month) ? isoDay() : month + '-01')
                }
              />
            </label>
            <label className="check">
              <input type="checkbox" name="repeat" defaultChecked={row?.repeat ?? true} />
              {t('Щомісяця')}
            </label>
          </>
        )}
        {error && <p role="alert">{t(error)}</p>}
        <button type="submit" className="button orange wideBtn" disabled={busy}>
          {t('Зберегти')}
        </button>
      </form>
    </Sheet>
  );
}

export default function Planner({ book, month, busy, update }) {
  const { t, cash, lang, monthText } = useUI();
  const [action, edit] = useState(null);
  const close = () => {
    if (action?.type === 'bills') pick(null);
    edit(null);
  };
  const rows = budgetRows(book, month);
  const bills = payments(book, month);
  const goals = book.goals ?? [];
  const start = (new Date(month + '-01T12:00:00').getDay() + 6) % 7;
  const [day, pick] = useState(null);
  function plus(type) {
    return (
      <button
        className="iconBtn add"
        aria-label={t(
          { goals: 'Додати ціль', limits: 'Додати ліміт', bills: 'Додати платіж' }[type],
        )}
        onClick={() => edit({ type })}
      >
        <Plus size={19} />
      </button>
    );
  }
  function actions(type, row) {
    const original = type === 'bills' ? book.bills.find((i) => i.id === row.id) : row;
    return (
      <div className="rowActions">
        <button
          className="iconBtn"
          aria-label={t('Змінити') + ' ' + t(row.category ?? row.name)}
          onClick={() => edit({ type, row: original })}
        >
          <Pencil size={15} />
        </button>
        <button
          className="iconBtn"
          aria-label={t('Видалити') + ' ' + t(row.name ?? row.category)}
          onClick={() => edit({ type, row: original, remove: true })}
        >
          <Trash2 size={15} />
        </button>
      </div>
    );
  }
  async function remove() {
    const { row, type } = action;
    const next = { ...book };
    if (type === 'limits') {
      const list = { ...book.limits[month] };
      delete list[row.category];
      next.limits = { ...book.limits, [month]: list };
    } else next[type] = book[type].filter((x) => x.id !== row.id);
    if (await update(next)) close();
  }
  async function pay() {
    const next = payBill(book, action.pay);
    if (next !== book && (await update(next))) close();
  }
  return (
    <div className="planGrid">
      <section className="panel block">
        <header>
          <ChartPie />
          <h2>{t('Ліміти на місяць')}</h2>
          {rows.length < categories.expense.length && plus('limits')}
        </header>
        {rows.map((r) => (
          <div
            key={r.category}
            className={'planRow ' + (r.ratio >= 1 ? 'danger' : r.ratio >= 0.8 ? 'caution' : '')}
          >
            <div>
              <h3>{t(r.category)}</h3>
              <b>{Math.floor(r.ratio * 100)}%</b>
              {actions('limits', r)}
            </div>
            <Meter ratio={r.ratio} />
            <div className="rowMeta">
              <span>
                {cash(r.used)} / {cash(r.amount)}
              </span>
              <strong>
                {t(r.left < 0 ? 'Понад ліміт' : 'Залишок')} · {cash(Math.abs(r.left))}
              </strong>
            </div>
          </div>
        ))}
        {!rows.length && (
          <p className="emptyCopy">{t('Додайте ліміт для категорії, щоб бачити залишок.')}</p>
        )}
        <p className="note">{t('Нагадування з’являється після використання 80% ліміту.')}</p>
      </section>
      <section className="panel block">
        <header>
          <Target />
          <h2>{t('Мої цілі')}</h2>
          {plus('goals')}
        </header>
        {goals.map((g) => (
          <div className="planRow goalRow" key={g.id}>
            <div>
              <h3>{g.demo ? t(g.name) : g.name}</h3>
              <b>{Math.floor((100 * g.saved) / g.amount)}%</b>
              {actions('goals', g)}
            </div>
            <Meter ratio={g.saved / g.amount} />
            <div className="rowMeta">
              <span>
                {cash(g.saved)} / {cash(g.amount)}
              </span>
              <strong>
                {g.amount === g.saved
                  ? t('Досягнуто')
                  : t('Ще потрібно') + ' · ' + cash(g.amount - g.saved)}
              </strong>
            </div>
          </div>
        ))}
        {!goals.length && (
          <p className="emptyCopy">{t('Виберіть, на що хочете накопичити гроші.')}</p>
        )}
        <p className="note">
          {t('Оновлюйте накопичення олівцем. Баланс при цьому залишається без змін.')}
        </p>
      </section>
      <section className="panel block billBlock">
        <header>
          <CalendarDays />
          <h2>{t('Календар платежів')}</h2>
          {plus('bills')}
        </header>
        <div className="billLayout">
          <div className="dates">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i}>
                {new Date(2024, 0, i + 1).toLocaleDateString(lang, { weekday: 'short' })}
              </span>
            ))}
            {Array.from({ length: start }, (_, i) => (
              <i key={i} />
            ))}
            {Array.from({ length: daysInMonth(month) }, (_, i) => {
              const date = month + '-' + String(i + 1).padStart(2, '0');
              const events = bills.filter((b) => b.date === date);
              return (
                <button
                  key={date}
                  disabled={!events.length}
                  aria-pressed={day === date}
                  aria-label={String(i + 1) + ' ' + monthText(month) + ' · ' + events.length}
                  className={
                    (date === isoDay() ? 'today ' : '') + (events.length ? 'marked' : '')
                  }
                  onClick={() => pick(day === date ? null : date)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="bills">
            {day && (
              <button className="plain" onClick={() => pick(null)}>
                {t('Усі платежі')}
              </button>
            )}
            {bills
              .filter((b) => !day || day === b.date)
              .map((b) => (
                <div className="bill" key={b.id}>
                  <div>
                    <h3>{b.demo ? t(b.name) : b.name}</h3>
                    <span>
                      {prettyDay(b.date)} {b.repeat ? '· ' + t('Щомісяця') : ''}
                    </span>
                  </div>
                  <div>
                    <strong>{cash(b.amount)}</strong>
                    {b.paid ? (
                      <span className="positive">
                        <Check size={14} />
                        {t('Сплачено')}
                      </span>
                    ) : b.date > isoDay() ? (
                      <span>{t('Заплановано')}</span>
                    ) : (
                      <button className="plain" onClick={() => edit({ pay: b })}>
                        {t('Записати витрату')}
                        <ArrowUpRight size={14} />
                      </button>
                    )}
                  </div>
                  {actions('bills', b)}
                </div>
              ))}
            {!bills.length && (
              <p className="emptyCopy">{t('Додайте разовий або щомісячний платіж.')}</p>
            )}
            <p className="note">{t('Витрати записуються лише після вашого підтвердження.')}</p>
          </div>
        </div>
      </section>
      {action &&
        (action.remove ? (
          <Sheet title={t('Видалити запис?')} close={close}>
            <div className="flow">
              <p>
                {action.row.demo
                  ? t(action.row.name)
                  : action.row.name || t(action.row.category)}
              </p>
              {action.type === 'bills' && (
                <p>{t('Нагадування зникне з календаря. Проведені операції збережуться.')}</p>
              )}
              <button className="button orange wideBtn" disabled={busy} onClick={remove}>
                {t('Видалити')}
              </button>
            </div>
          </Sheet>
        ) : action.pay ? (
          <Sheet title={t('Записати витрату')} close={close}>
            <div className="flow">
              <h3>
                {action.pay.demo ? t(action.pay.name) : action.pay.name} ·{' '}
                {cash(action.pay.amount)}
              </h3>
              {action.pay.amount > balance(book) ? (
                <p role="alert">{t('Недостатньо коштів')}</p>
              ) : (
                <button disabled={busy} className="button orange wideBtn" onClick={pay}>
                  {t('Підтвердити')}
                </button>
              )}
            </div>
          </Sheet>
        ) : (
          <EditPlan
            {...action}
            book={book}
            month={month}
            busy={busy}
            update={update}
            close={close}
          />
        ))}
    </div>
  );
}
