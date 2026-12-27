import { useState } from 'react';
import { useUI } from '../UI';
import { enabled, login } from '../lib/cloud';
import google from '../images/google.svg';

export default function GoogleSignIn({ busy, working, transfer, cancel }) {
  const { t } = useUI();
  const [error, warn] = useState('');
  const [pending, set] = useState(false);
  if (!enabled)
    return (
      <a
        className="google syncLogin"
        href="https://tarasvm21.github.io/InvestIQ/"
        rel="noopener noreferrer"
        target="_blank"
      >
        {t('Вхід через Google')} ↗
      </a>
    );
  async function enter() {
    warn('');
    working?.(true);
    set(true);
    try {
      transfer?.();
      await login();
    } catch (e) {
      cancel?.();
      warn(
        e.code === 'auth/popup-blocked'
          ? 'Дозвольте спливні вікна для InvestIQ.'
          : e.code === 'auth/popup-closed-by-user'
            ? 'Вікно входу закрито.'
            : 'Не вдалося увійти. Перевірте інтернет і спробуйте ще раз.',
      );
    } finally {
      set(false);
      working?.(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="google syncLogin"
        disabled={busy || pending}
        onClick={enter}
      >
        <img src={google} alt="" width="20" height="20" />
        {t(
          pending
            ? 'Завантаження Google…'
            : transfer
              ? 'Перенести до Google'
              : 'Вхід через Google',
        )}
      </button>
      {error && (
        <p role="alert" className="formError">
          {t(error)}
        </p>
      )}
    </>
  );
}
