import { hasRecords } from '../lib/sync';
import { useEffect, useRef, useState } from 'react';
import { CloudCheck, CloudOff, LoaderCircle } from 'lucide-react';
import { useUI } from '../UI';
import { saveBook, watchBook, leave } from '../lib/cloud';
import Modal from './Modal';

export default function Cloud({ session, transfer, clear, children }) {
  const { t } = useUI();
  const [data, set] = useState(null);
  const [connected, online] = useState(false);
  const [saving, busy] = useState(false);
  const [fault, warn] = useState('');
  const [failed, fail] = useState(false);
  const pending = useRef(false),
    current = useRef(null);
  const [external, refresh] = useState(0);
  useEffect(() => {
    const stop = watchBook(
      session.id,
      (value) => {
        const previous = current.current;
        if (previous && previous.version >= value.version) return;
        current.current = value;
        if (previous && !pending.current) refresh((x) => x + 1);
        set(value);
      },
      online,
      () => fail(true),
    );
    function unload(e) {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener('beforeunload', unload);
    return () => {
      stop();
      window.removeEventListener('beforeunload', unload);
    };
  }, [session.id]);
  async function change(book) {
    if (pending.current || !connected || failed || !data) return false;
    pending.current = true;
    busy(true);
    warn('');
    try {
      const confirmed = await saveBook(session.id, data.version, book);
      if (current.current.version < confirmed.version) {
        current.current = confirmed;
        set(confirmed);
      }
      return true;
    } catch (e) {
      if (e.message === 'conflict') refresh((x) => x + 1);
      warn(
        e.message === 'conflict'
          ? 'Журнал змінився на іншому пристрої. Перевірте дані та повторіть дію.'
          : e.message === 'size'
            ? 'Журнал досяг ліміту. Зміни не збережено.'
            : 'Зміни не збережено. Перевірте з’єднання і повторіть дію.',
      );
      return false;
    } finally {
      pending.current = false;
      busy(false);
    }
  }
  async function logout() {
    if (pending.current) return;
    try {
      await leave();
      clear();
      history.replaceState(null, '', location.pathname);
    } catch {
      fail(true);
    }
  }
  if (failed || !data)
    return (
      <main className="syncWait">
        <h2>
          {t(failed ? 'Не вдалося завантажити журнал. Увійдіть знову.' : 'Завантажую журнал…')}
        </h2>
        <button className="button soft" onClick={() => location.reload()}>
          {t('Оновити')}
        </button>
        <button className="button orange" onClick={logout}>
          {t('Вийти')}
        </button>
      </main>
    );
  const occupied = hasRecords(data.book);
  const Icon = !connected ? CloudOff : saving ? LoaderCircle : CloudCheck;
  const status = (
    <>
      <div
        role="status"
        className="cloudStatus"
        data-state={!connected ? 'offline' : saving ? 'saving' : 'ok'}
      >
        <Icon size={16} />
        {t(
          !connected
            ? 'Немає зв’язку. Дочекайтеся підключення.'
            : saving
              ? 'Зберігаю у хмарі…'
              : 'Синхронізовано',
        )}
      </div>
      {fault && (
        <p className="fault" role="alert">
          {t(fault)}
        </p>
      )}
      {transfer && !saving && connected && (
        <Modal
          wide
          title={t(occupied ? 'У хмарі вже є журнал' : 'Перенести журнал до Google?')}
          yes={occupied ? 'Гаразд' : 'Перенести'}
          no="Вийти"
          onClose={clear}
          onSecondary={logout}
          onConfirm={async () => {
            if (occupied || (await change(transfer))) clear();
          }}
        >
          <p>
            <bdi>{session.email}</bdi>
          </p>
          <p>
            {t(
              occupied
                ? 'Щоб уникнути дублювання, перенесення доступне лише до порожнього журналу. Обидві копії збережено.'
                : 'Скопіювати баланс, операції, план і портфель до цього акаунта? Локальна копія залишиться на пристрої.',
            )}
          </p>
          {fault && <p role="alert">{t(fault)}</p>}
        </Modal>
      )}
    </>
  );
  return children({
    session,
    book: data.book,
    change,
    logout,
    status,
    external,
    saving,
    disabled: saving || !connected || !!transfer,
  });
}
