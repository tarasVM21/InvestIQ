import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, ArrowUpRight, TrendingUp, Wallet } from 'lucide-react';
import { useUI } from '../UI';
import { classify, overview, forecast } from '../lib/insights';
import { balance, thisMonth } from '../lib/money';

const questions = [
  ['leader', 'На що йде найбільше грошей?'],
  ['savings', 'Як заощадити?'],
  ['trend', 'Що змінилося за місяць?'],
  ['forecast', 'Прогноз витрат'],
  ['income', 'Скільки я заробив?'],
];
function Curve({ rows }) {
  const { monthText, cash } = useUI();
  const max = Math.max(1, ...rows.map((row) => row.amount));
  const points = rows.map((row, i) => [8 + i * 56, 90 - (row.amount / max) * 78]);
  return (
    <div className="curve">
      <svg
        viewBox="0 0 296 102"
        role="img"
        aria-label={rows.map((r) => monthText(r.period) + ' ' + cash(r.amount)).join(', ')}
      >
        <defs>
          <linearGradient id="tangerine" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#ff8d43" stopOpacity=".4" />
            <stop offset="1" stopColor="#ff8d43" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[12, 51, 90].map((y) => (
          <path key={y} d={'M8 ' + y + 'h280'} stroke="#ffffff30" strokeDasharray="3 4" />
        ))}
        <polygon points={'8,100 ' + points.join(' ') + ' 288,100'} fill="url(#tangerine)" />
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="#ff914e"
          strokeLinejoin="round"
          strokeWidth="3"
        />
        {points.map(([x, y], i) => (
          <circle
            cx={x}
            cy={y}
            r={i === 5 ? 5 : 3.5}
            key={x}
            fill="#ff914e"
            stroke="#292f43"
            strokeWidth="2"
          >
            <title>
              {monthText(rows[i].period)} · {cash(rows[i].amount)}
            </title>
          </circle>
        ))}
      </svg>
      <div>
        {rows.map((row) => (
          <span key={row.period}>{monthText(row.period, false).slice(0, 3)}</span>
        ))}
      </div>
    </div>
  );
}

export default function Assistant({ book, month }) {
  const { t, cash, monthText } = useUI();
  const { groups, income, previous, spent, series } = overview(book, month);
  const top = groups[0];
  const [messages, append] = useState([]);
  const box = useRef();
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [messages]);
  function answer(key) {
    const empty = t('За цей місяць ще немає витрат.');
    switch (key) {
      case 'balance':
        return t('Поточний баланс') + ' · ' + cash(balance(book));
      case 'income':
        return t('Дохід') + ' · ' + cash(income);
      case 'spending':
        return t('Витрати') + ' · ' + cash(spent);
      case 'leader':
        return top
          ? t(top.label) +
              ' · ' +
              cash(top.amount) +
              ' (' +
              Math.round((top.amount / spent) * 100) +
              '% ' +
              t('усіх витрат') +
              ').'
          : empty;
      case 'savings':
        return top
          ? t(top.label) +
              ' — ' +
              t('якщо скоротити ці витрати на 10%, можна зберегти') +
              ' ' +
              cash(Math.round(top.amount / 10)) +
              '.'
          : empty;
      case 'trend':
        return previous
          ? t('Зміна витрат до попереднього місяця') +
              ' · ' +
              (spent > previous ? '+' : '') +
              cash(spent - previous) +
              ' (' +
              Math.round(((spent - previous) / previous) * 100) +
              '%). ' +
              (month === thisMonth() ? t('Поточний місяць ще триває.') : '')
          : t('Немає даних за попередній місяць.');
      case 'forecast': {
        const data = forecast(book.entries, month);
        return data
          ? t('Орієнтовні витрати') +
              ' · ' +
              monthText(data.period) +
              ' — ' +
              cash(data.amount) +
              '. ' +
              t(
                'Лінійний тренд за завершені місяці. Місяці без записів враховано як нульові. Оцінка може змінитися.',
              )
          : t('Для прогнозу потрібні витрати щонайменше за три завершені місяці.');
      }
      default:
        return t('Спробуйте запитати про баланс, доходи, витрати або прогноз.');
    }
  }
  function ask(text, key) {
    const value = text.trim();
    if (!value) return;
    append((old) => [
      ...old.slice(-15),
      { text: value, reply: answer(key ?? classify(value)) },
    ]);
  }
  return (
    <div className="insights">
      <aside>
        <div className="darkCard">
          <div>
            <TrendingUp size={19} />
            {t('Витрати за пів року')}
          </div>
          <strong className="bigNumber">{cash(spent)}</strong>
          <small>{monthText(month)}</small>
          <Curve rows={series} />
        </div>
        <div className="block panel insightNote">
          <Wallet size={19} />
          <h2>{t('Доходи мінус витрати')}</h2>
          <b className={income < spent ? 'negative' : 'positive'}>{cash(income - spent)}</b>
          <a href="#plan" className="plain">
            {t('Відкрити план')} <ArrowUpRight size={16} />
          </a>
        </div>
      </aside>
      <section className="panel block chat">
        <header>
          <Sparkles />
          <h2>{t('Мій помічник')}</h2>
        </header>
        <p className="note">
          {t('Локальна модель розпізнає тему запитання. Розрахунки виконуються у браузері.')}
        </p>
        <div className="history" ref={box} role="log" aria-live="polite">
          <div className="bubble">
            {t('Найбільша категорія')}
            <br />
            <strong>{answer('leader')}</strong>
          </div>
          {messages.map((x, i) => (
            <div key={i}>
              <p className="bubble mine">{x.text}</p>
              <p className="bubble">{x.reply}</p>
            </div>
          ))}
        </div>
        <div className="prompts">
          {questions.map(([key, title]) => (
            <button key={key} className="chip" onClick={() => ask(t(title), key)}>
              {t(title)}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(e.currentTarget.elements.query.value);
            e.currentTarget.reset();
          }}
        >
          <input
            name="query"
            maxLength="160"
            placeholder={t('Запитайте про свої витрати')}
            aria-label={t('Запитання')}
            required
          />
          <button aria-label={t('Надіслати')}>
            <Send size={17} />
          </button>
        </form>
      </section>
    </div>
  );
}
