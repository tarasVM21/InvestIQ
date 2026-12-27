import { useUI } from '../UI';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import google from '../images/google.svg';
import Modal from './Modal';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const enabled = Boolean(clientId);
let loading;

function identityServices() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(fail, 12000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      loading = undefined;
      reject(new Error('Google Identity Services unavailable.'));
    }
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.onload = () => {
      clearTimeout(timeout);
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else fail();
    };
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

export default function GoogleSignIn({ onLogin, onDemo, busy }) {
  const { t, lang } = useUI();
  const button = useRef(null);
  const [info, setInfo] = useState(false);
  const [state, setState] = useState('loading');
  const [attempt, retry] = useState(0);
  const accept = useEffectEvent((response, nonce) => {
    onLogin(async () => {
      const { verifyGoogle, openGoogleProfile } = await import('../lib/google');
      const identity = await verifyGoogle(response.credential, clientId, nonce).catch(() => {
        throw new Error('Не вдалося підтвердити вхід через Google. Спробуйте ще раз.');
      });
      return openGoogleProfile(identity).catch(() => {
        throw new Error('Не вдалося відкрити записи. Перевірте доступ до сховища браузера.');
      });
    });
  });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const target = button.current;
    identityServices()
      .then((id) => {
        if (!active) return;
        const nonce = crypto.randomUUID();
        id.initialize({
          client_id: clientId,
          nonce,
          auto_select: false,
          ux_mode: 'popup',
          callback: (response) => {
            if (active) accept(response, nonce);
          },
        });
        id.renderButton(target, {
          type: 'standard',
          text: 'signin_with',
          shape: 'pill',
          theme: 'outline',
          size: 'large',
          locale: lang,
          width: Math.min(230, target.clientWidth),
        });
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
      target.replaceChildren();
    };
  }, [attempt, lang]);
  if (!enabled)
    return (
      <>
        <p>{t('Вхід через Google ще не налаштовано')}</p>
        <button
          className="google"
          type="button"
          disabled={busy}
          onClick={() => setInfo(true)}
          aria-haspopup="dialog"
        >
          <img alt="" width="20" height="20" src={google} />
          Google
        </button>
        {info && (
          <Modal
            title={t('Вхід через Google')}
            yes={t('Відкрити демо')}
            no={t('Назад')}
            onConfirm={onDemo}
            onClose={() => setInfo(false)}
            wide
          >
            <p>{t('Спробуйте демо або створіть локальний профіль з окремим паролем.')}</p>
          </Modal>
        )}
      </>
    );
  return (
    <>
      <p>{t('Увійдіть за допомогою акаунта Google')}</p>
      <div className="googleArea" inert={busy}>
        <div ref={button} className="googleTarget" />
        {state === 'loading' && <span role="status">{t('Завантаження Google…')}</span>}
        {state === 'error' && (
          <div role="alert">
            {t('Не вдалося завантажити Google.')}
            <button
              type="button"
              onClick={() => {
                setState('loading');
                retry((value) => value + 1);
              }}
            >
              {t('Спробувати ще раз')}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
