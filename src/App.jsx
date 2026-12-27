import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import Auth from './components/Auth';
import Workspace from './components/Workspace';
import Modal from './components/Modal';
import { demoBook } from './lib/demo';
import { persist } from './lib/profile';

function sample() {
  let book = null;
  try {
    const saved = JSON.parse(localStorage.getItem('investiq:sample'));
    if (saved && Array.isArray(saved.entries) && Number.isSafeInteger(saved.opening))
      book = saved;
  } catch {
    book = null;
  }
  return { session: { name: 'Демо', demo: true }, book: book ?? demoBook() };
}

export default function App() {
  const [account, setAccount] = useState(() => (location.hash === '#demo' ? sample() : null));
  const [report, setReport] = useState(false);
  const [exit, confirmExit] = useState(false);
  const [fault, setFault] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    function sync() {
      if (location.hash === '#demo' && !account) setAccount(sample());
      setReport(location.hash === '#reports');
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [account]);
  function start(data) {
    setAccount(data);
    setReport(false);
    history.replaceState(null, '', data.session.demo ? '#demo' : '#home');
  }
  async function change(book) {
    if (saving) return false;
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
      setSaving(false);
    }
  }
  function logout() {
    if (saving) return;
    confirmExit(false);
    setAccount(null);
    setReport(false);
    setFault('');
    history.replaceState(null, '', location.pathname);
    window.scrollTo(0, 0);
  }
  const name = account?.session.name;
  return (
    <>
      <header className="top">
        <div className="topInner">
          <a
            className="wordmark"
            aria-label="InvestIQ — головна"
            href={account ? '#home' : '#'}
          >
            InvestIQ
          </a>
          {account && (
            <div className="user">
              <span className="avatar">{name[0].toUpperCase()}</span>
              <span className="username">{name}</span>
              <button aria-label="Вийти" className="logout" onClick={() => confirmExit(true)}>
                <span>Вийти</span>
                <LogOut size={20} />
              </button>
            </div>
          )}
        </div>
      </header>
      {fault && (
        <p className="fault" role="alert">
          {fault}
        </p>
      )}
      {account ? (
        <Workspace report={report} book={account.book} update={change} busy={saving} />
      ) : (
        <Auth onStart={start} onDemo={() => start(sample())} />
      )}
      {exit && (
        <Modal
          title="Ви дійсно хочете вийти?"
          onConfirm={logout}
          onClose={() => confirmExit(false)}
        />
      )}
    </>
  );
}
