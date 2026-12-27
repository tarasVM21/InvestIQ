import { useEffect, useState, useRef } from 'react';
import { Wallet, ChartNoAxesColumn, CalendarRange, ChartPie, Sparkles } from 'lucide-react';
import Cloud from './components/Cloud';
import { enabled, watchAuth, leave } from './lib/cloud';
import Account from './components/Account';
import Auth from './components/Auth';
import Workspace from './components/Workspace';
import Modal from './components/Modal';
import { Controls, LockScreen } from './components/Controls';
import { demoBook, demoExtras } from './lib/demo';
import { persist } from './lib/profile';
import { useUI } from './UI';

const pages = [
  ['home', 'Операції', Wallet],
  ['reports', 'Звіти', ChartNoAxesColumn],
  ['plan', 'План', CalendarRange],
  ['portfolio', 'Портфель', ChartPie],
  ['assistant', 'Помічник', Sparkles],
];
function sample() {
  let book = null;
  try {
    const saved = JSON.parse(localStorage.getItem('investiq:sample'));
    if (saved && Array.isArray(saved.entries) && Number.isSafeInteger(saved.opening))
      book = { ...demoExtras(), ...saved };
  } catch {
    book = null;
  }
  return { session: { name: 'Демо', demo: true }, book: book ?? demoBook() };
}

export default function App() {
  const { t } = useUI();
  const [google, identify] = useState(enabled ? undefined : null);
  const [transfer, stage] = useState(null);
  useEffect(
    () =>
      watchAuth((user) => {
        if (
          user &&
          (location.hash === '#demo' || sessionStorage.getItem('investiq:pin-active'))
        ) {
          sessionStorage.removeItem('investiq:pin-active');
          leave();
          return;
        }
        if (!user) {
          stage(null);
          try {
            sessionStorage.removeItem('investiq:pin-active');
          } catch {}
        }
        identify(user);
      }),
    [],
  );
  if (google === undefined) return <div className="syncWait">{t('Завантажую журнал…')}</div>;
  if (google)
    return (
      <Cloud key={google.id} session={google} transfer={transfer} clear={() => stage(null)}>
        {(cloud) => <Shell cloud={cloud} />}
      </Cloud>
    );
  return <Shell stage={stage} />;
}
function Shell({ cloud, stage }) {
  const { t } = useUI();
  const [local, setAccount] = useState(() =>
    !cloud && location.hash === '#demo' ? sample() : null,
  );
  const account = cloud || local;
  const [page, setPage] = useState(
    () => pages.find(([key]) => location.hash === '#' + key)?.[0] || 'home',
  );
  const [exit, confirmExit] = useState(false);
  const [fault, setFault] = useState('');
  const [localSaving, setSaving] = useState(false);
  const saving = cloud ? cloud.disabled : localSaving;
  const [pin, setPinValue] = useState(null);
  function setPin(value) {
    if (cloud) {
      if (value) sessionStorage.setItem('investiq:pin-active', '1');
      else sessionStorage.removeItem('investiq:pin-active');
    }
    setPinValue(value);
  }
  const [locked, lock] = useState(false);
  const writing = useRef(false);
  useEffect(() => {
    function sync() {
      if (location.hash === '#demo' && !account) setAccount(sample());
      const route = location.hash.slice(1);
      setPage(pages.some((x) => x[0] === route) ? route : 'home');
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [!!account]);
  useEffect(() => {
    if (!pin || locked) return;
    let timer,
      last = Date.now();
    function screen() {
      confirmExit(false);
      lock(true);
    }
    function reset() {
      if (Date.now() - last >= 300000) {
        screen();
        return;
      }
      last = Date.now();
      clearTimeout(timer);
      timer = setTimeout(screen, 300000);
    }
    const events = ['pointerdown', 'keydown', 'pointermove', 'scroll', 'visibilitychange'];
    reset();
    events.forEach((name) => document.addEventListener(name, reset));
    return () => {
      clearTimeout(timer);
      events.forEach((name) => document.removeEventListener(name, reset));
    };
  }, [pin, locked]);
  function start(data) {
    setAccount(data);
    setPage('home');
    history.replaceState(null, '', data.session.demo ? '#demo' : '#home');
  }
  async function change(book) {
    if (cloud) return cloud.change(book);
    if (writing.current) return false;
    writing.current = true;
    setSaving(true);
    try {
      await persist(account.session, book);
      setAccount({ ...account, book });
      setFault('');
      return true;
    } catch {
      setFault('Не вдалося зберегти зміни. Перевірте доступ до сховища браузера.');
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }
  function logout() {
    if (writing.current) return;
    if (cloud) return cloud.logout();
    confirmExit(false);
    setPin(null);
    lock(false);
    setAccount(null);
    setPage('home');
    setFault('');
    history.replaceState(null, '', location.pathname);
    window.scrollTo(0, 0);
  }
  if (locked && pin) return <LockScreen pin={pin} unlock={() => lock(false)} exit={logout} />;
  return (
    <>
      <header className="top">
        <div className="topInner">
          <a
            className="wordmark"
            aria-label={'InvestIQ — ' + t('Головна')}
            href={account ? '#home' : '#'}
          >
            InvestIQ
          </a>
          {account && (
            <nav className="mainNav" aria-label={t('Розділи')}>
              {pages.map(([key, title, Icon]) => (
                <a key={key} href={'#' + key} aria-current={page === key ? 'page' : undefined}>
                  <Icon size={18} />
                  {t(title)}
                </a>
              ))}
            </nav>
          )}
          <Controls book={account?.book} pin={pin} setPin={setPin} lock={() => lock(true)} />
          {account && (
            <Account
              session={
                account.session.demo ? { ...account.session, name: t('Демо') } : account.session
              }
              askLogout={() => confirmExit(true)}
              transfer={
                enabled && account.session.provider === 'local'
                  ? () => stage(account.book)
                  : null
              }
              cancel={() => stage(null)}
            />
          )}
        </div>
      </header>
      {cloud?.status}
      {fault && (
        <p className="fault" role="alert">
          {t(fault)}
        </p>
      )}
      {account ? (
        <Workspace
          external={cloud?.external}
          page={page}
          book={account.book}
          update={change}
          busy={saving}
        />
      ) : (
        <Auth onStart={start} onDemo={() => start(sample())} />
      )}
      {exit && (
        <Modal
          title={t('Ви дійсно хочете вийти?')}
          onConfirm={logout}
          onClose={() => confirmExit(false)}
        />
      )}
    </>
  );
}
