import GoogleSignIn from './GoogleSignIn';
import { useUI } from '../UI';
import { useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import Modal from './Modal';

function Avatar({ session }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <span className="avatar" aria-hidden="true">
      {session.picture && !unavailable ? (
        <img
          src={session.picture}
          referrerPolicy="no-referrer"
          width="48"
          height="48"
          onError={() => setUnavailable(true)}
          alt=""
        />
      ) : (
        Array.from(session.name)[0].toLocaleUpperCase('uk')
      )}
    </span>
  );
}

export default function Account({ session, askLogout, transfer, cancel }) {
  const { t } = useUI();
  const [visible, show] = useState(false);
  const title = t(session.demo ? 'Демонстраційний профіль' : 'Мій профіль');
  function leave() {
    show(false);
    askLogout();
  }
  return (
    <div className="user">
      <button
        type="button"
        className="profile"
        aria-haspopup="dialog"
        onClick={() => show(true)}
      >
        <Avatar session={session} />
        <span className="username">{session.name}</span>
        <span className="visuallyHidden">{title}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <button type="button" aria-label={t('Вийти')} className="logout" onClick={askLogout}>
        <span>{t('Вийти')}</span>
        <LogOut size={20} aria-hidden="true" />
      </button>
      {visible && (
        <Modal
          title={title}
          onClose={() => show(false)}
          onConfirm={() => show(false)}
          yes={t('Гаразд')}
          no={t('Вийти')}
          onSecondary={leave}
          wide
        >
          <div className="profileDetails">
            <Avatar session={session} />
            <strong>{session.name}</strong>
            {session.email && <bdi>{session.email}</bdi>}
            <span>
              {session.demo
                ? t('Тестові дані')
                : session.provider === 'google'
                  ? t('Вхід через Google')
                  : t('Локальний профіль')}
            </span>
          </div>
          <p>
            {session.demo
              ? t('Демо зберігає приклади окремо від ваших записів.')
              : session.provider === 'google'
                ? t('Журнал синхронізується між пристроями через Google-акаунт.')
                : t('Ваші операції зберігаються тільки в цьому браузері.')}
          </p>
          {transfer && <GoogleSignIn transfer={transfer} cancel={cancel} />}
        </Modal>
      )}
    </div>
  );
}
