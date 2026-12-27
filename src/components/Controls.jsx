import { useState, useEffect, useRef } from 'react';
import {
  X,
  Settings2,
  Moon,
  Sun,
  Lock,
  LockKeyhole,
  Download,
  RefreshCw,
  Bell,
  ArrowRight,
} from 'lucide-react';
import { useUI } from '../UI';
import { prettyDay } from '../lib/money';
import { alerts } from '../lib/finance';

export function Sheet({ title, children, close }) {
  const ref = useRef();
  const { t } = useUI();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal sheet"
      aria-labelledby="sheetTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheetBody">
        <header>
          <h2 id="sheetTitle">{title}</h2>
          <button className="iconBtn" type="button" onClick={close} aria-label={t('Закрити')}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function MarketInfo() {
  const { t, rates, refresh, status } = useUI();
  return (
    <div className="marketInfo">
      <div>
        <strong>1 USD = {rates.USD.toFixed(2)} UAH</strong>
        <strong>1 EUR = {rates.EUR.toFixed(2)} UAH</strong>
      </div>
      <div>
        <a href="https://github.com/fawazahmed0/exchange-api" target="_blank" rel="noreferrer">
          Currency API
        </a>{' '}
        · {prettyDay(rates.date)}
        <button
          type="button"
          onClick={refresh}
          disabled={status === 'loading'}
          className="plain"
        >
          <RefreshCw size={14} className={status === 'loading' ? 'spin' : ''} />
          {t('Оновити')}
        </button>
      </div>
      <span role="status">
        {status === 'offline'
          ? t('Оновити не вдалося. Показано збережені курси.')
          : status === 'updated'
            ? t('Курси перевірено')
            : t('Довідкові курси за вказану дату')}
      </span>
    </div>
  );
}

async function derivePin(pin, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const value = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, hash: 'SHA-256', iterations: 600000 },
    key,
    256,
  );
  return { salt, hash: btoa(String.fromCharCode(...new Uint8Array(value))) };
}

export function LockScreen({ pin, unlock, exit }) {
  const { t } = useUI();
  const [tries, count] = useState(0);
  const [busy, work] = useState(false);
  const [wait, hold] = useState(false);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => {
      hold(false);
      count(0);
    }, 30000);
    return () => clearTimeout(timer);
  }, [wait]);
  async function check(e) {
    e.preventDefault();
    if (wait || busy) return;
    work(true);
    const el = e.currentTarget;
    const result = await derivePin(el.elements.pin.value, pin.salt);
    el.reset();
    if (result.hash === pin.hash) unlock();
    else {
      count(tries + 1);
      if (tries >= 4) hold(true);
    }
    work(false);
  }
  return (
    <main className="welcome lockPage">
      <form className="panel flow" onSubmit={check}>
        <LockKeyhole size={32} />
        <h1>{t('Екран заблоковано')}</h1>
        <label>
          {t('Введіть PIN')}
          <input
            type="password"
            autoFocus
            autoComplete="off"
            inputMode="numeric"
            name="pin"
            pattern="[0-9]{4,6}"
            maxLength="6"
            required
          />
        </label>
        {tries > 0 && (
          <p role="alert">{t(wait ? 'Зачекайте 30 секунд.' : 'Неправильний PIN')}</p>
        )}
        <button className="button orange" disabled={busy || wait}>
          {t('Розблокувати')}
        </button>
        <button type="button" className="plain" onClick={exit}>
          {t('Вийти')}
        </button>
      </form>
    </main>
  );
}

function PinSet({ pin, setPin, lock }) {
  const { t } = useUI();
  const [error, warn] = useState('');
  const [busy, work] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const digits = data.get('pin');
    if (!pin && digits !== data.get('again')) return warn('Коди не збігаються');
    work(true);
    try {
      const next = await derivePin(
        digits,
        pin?.salt ?? crypto.getRandomValues(new Uint8Array(16)),
      );
      if (pin && next.hash !== pin.hash) return warn('Неправильний PIN');
      setPin(pin ? null : next);
      warn('');
    } catch {
      warn('Не вдалося зберегти PIN');
    } finally {
      work(false);
    }
  }
  return (
    <form className="flow compact" onSubmit={submit} key={!!pin}>
      <h3>{t('Блокування екрана')}</h3>
      <p>
        {t(
          'PIN діє до виходу або перезавантаження. Автоблокування через 5 хвилин бездіяльності.',
        )}
      </p>
      <div className="pair">
        <label>
          {t(pin ? 'Поточний PIN' : 'PIN із 4–6 цифр')}
          <input
            type="password"
            autoComplete="new-password"
            name="pin"
            required
            pattern="[0-9]{4,6}"
            inputMode="numeric"
            maxLength="6"
          />
        </label>
        {!pin && (
          <label>
            {t('Повторіть PIN')}
            <input
              type="password"
              autoComplete="new-password"
              name="again"
              required
              pattern="[0-9]{4,6}"
              inputMode="numeric"
              maxLength="6"
            />
          </label>
        )}
        {pin && (
          <button type="button" className="chip" onClick={lock}>
            <Lock size={16} />
            {t('Заблокувати')}
          </button>
        )}
      </div>
      {error && <p role="alert">{t(error)}</p>}
      <button className="chip" disabled={busy}>
        {t(pin ? 'Вимкнути PIN' : 'Увімкнути PIN')}
      </button>
    </form>
  );
}

function Notice({ book, close }) {
  const { t, cash } = useUI();
  const { near, due, total } = alerts(book);
  return (
    <Sheet title={t('Сповіщення')} close={close}>
      <div className="flow">
        {!total && <p>{t('Немає термінових нагадувань.')}</p>}
        {near.map((row) => (
          <div key={row.category} className="notice">
            <strong>
              {t(row.category)} · {Math.floor(row.ratio * 100)}%
            </strong>
            <span>
              {t(row.left < 0 ? 'Понад ліміт' : 'Залишок')} · {cash(Math.abs(row.left))}
            </span>
          </div>
        ))}
        {due.map((b) => (
          <div key={b.id} className="notice">
            <strong>
              {b.demo ? t(b.name) : b.name} · {cash(b.amount)}
            </strong>
            <span>
              {t('До сплати')} · {prettyDay(b.date)}
            </span>
          </div>
        ))}
        <a href="#plan" className="chip" onClick={close}>
          {t('Відкрити план')} <ArrowRight size={16} />
        </a>
      </div>
    </Sheet>
  );
}

export function Controls({ book, pin, setPin, lock }) {
  const { t, lang, setLang, dark, setDark, code, setCode, install, clearInstall } = useUI();
  const [sheet, show] = useState('');
  const count = book ? alerts(book).total : 0;
  const [help, guidance] = useState(false);
  async function add() {
    if (!install) {
      guidance(true);
      return;
    }
    await install.prompt();
    clearInstall();
  }
  return (
    <div className="controls">
      {book && (
        <button
          className="iconBtn bell"
          aria-label={t('Сповіщення') + ' ' + count}
          title={t('Сповіщення')}
          onClick={() => show('alerts')}
        >
          <Bell size={18} />
          {count > 0 && <b>{count}</b>}
        </button>
      )}
      {book && pin && (
        <button
          className="iconBtn"
          title={t('Заблокувати')}
          aria-label={t('Заблокувати')}
          onClick={lock}
        >
          <Lock size={17} />
        </button>
      )}
      <button
        className="iconBtn theme"
        onClick={() => setDark(!dark)}
        title={t(dark ? 'Світла тема' : 'Темна тема')}
        aria-label={t(dark ? 'Світла тема' : 'Темна тема')}
      >
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button
        className="chip prefs"
        onClick={() => show('settings')}
        title={t('Налаштування')}
        aria-label={
          t('Налаштування') + ' ' + (lang === 'uk' ? 'UA' : lang.toUpperCase()) + ' · ' + code
        }
      >
        <Settings2 size={17} />
        <span>
          {lang === 'uk' ? 'UA' : lang.toUpperCase()} · {code}
        </span>
      </button>
      {sheet === 'alerts' && book && <Notice book={book} close={() => show('')} />}
      {sheet === 'settings' && (
        <Sheet title={t('Налаштування')} close={() => show('')}>
          <div className="flow">
            <div className="pair">
              <label>
                {t('Мова')}
                <select value={lang} onChange={(e) => setLang(e.target.value)}>
                  <option value="uk">Українська</option>
                  <option value="de">Deutsch</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label>
                {t('Валюта')}
                <select value={code} onChange={(e) => setCode(e.target.value)}>
                  {['UAH', 'EUR', 'USD'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <MarketInfo />
            <p>
              {t(
                'Облік ведеться в гривнях. Суми в інших валютах перераховуються за показаним курсом.',
              )}
            </p>
            <div className="pair">
              <button className="chip" onClick={() => setDark(!dark)}>
                {dark ? <Sun size={17} /> : <Moon size={17} />}
                {t(dark ? 'Світла тема' : 'Темна тема')}
              </button>
              <button className="chip" onClick={add}>
                <Download size={17} />
                {t('Встановити')}
              </button>
            </div>
            {help && (
              <p>
                {t(
                  'На iPhone виберіть «Поділитися» → «На початковий екран». У Chrome відкрийте меню й виберіть встановлення застосунку, якщо воно доступне.',
                )}
              </p>
            )}
            {book && <PinSet pin={pin} setPin={setPin} lock={lock} />}
            <button className="button orange wideBtn" onClick={() => show('')}>
              {t('Готово')}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
