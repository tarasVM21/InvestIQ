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

export default function Account({ session, askLogout }) {
  const [visible, show] = useState(false);
  const title = session.demo ? 'Демонстраційний профіль' : 'Мій профіль';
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
      <button type="button" aria-label="Вийти" className="logout" onClick={askLogout}>
        <span>Вийти</span>
        <LogOut size={20} aria-hidden="true" />
      </button>
      {visible && (
        <Modal
          title={title}
          onClose={() => show(false)}
          onConfirm={() => show(false)}
          yes="Гаразд"
          no="Вийти"
          onSecondary={leave}
          wide
        >
          <div className="profileDetails">
            <Avatar session={session} />
            <strong>{session.name}</strong>
            {session.email && <bdi>{session.email}</bdi>}
            <span>
              {session.demo
                ? 'Тестові дані'
                : session.provider === 'google'
                  ? 'Вхід через Google'
                  : 'Локальний профіль'}
            </span>
          </div>
          <p>
            {session.demo
              ? 'Демо зберігає приклади окремо від ваших записів.'
              : 'Ваші операції зберігаються тільки в цьому браузері.'}
          </p>
        </Modal>
      )}
    </div>
  );
}
