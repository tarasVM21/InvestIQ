import { useUI } from '../UI';
import { useRef, useState } from 'react';
import { openProfile } from '../lib/profile';
import GoogleSignIn from './GoogleSignIn';

export default function Auth({ onStart, onDemo }) {
  const { t } = useUI();
  const [errors, setErrors] = useState({});
  const [busy, working] = useState(false);
  const pending = useRef(false);
  async function login(open) {
    if (pending.current) return;
    pending.current = true;
    working(true);
    setErrors({});
    try {
      onStart(await open());
    } catch (e) {
      setErrors({
        form: e.name === 'Error' ? e.message : 'Не вдалося відкрити профіль. Спробуйте демо.',
      });
      pending.current = false;
      working(false);
    }
  }
  function submit(event) {
    event.preventDefault();
    const register = event.nativeEvent.submitter?.value === 'register';
    const form = new FormData(event.currentTarget);
    const email = form.get('email').trim();
    const password = form.get('password');
    const required = 'Це обов’язкове поле';
    const next = {};
    if (!email) next.email = required;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Вкажіть коректну адресу';
    if (!password) next.password = required;
    else if (password.length < 8) next.password = 'Щонайменше 8 символів';
    setErrors(next);
    if (Object.keys(next).length || busy) return;
    login(() => openProfile(email, password, register));
  }
  return (
    <main className="welcome">
      <div className="welcomeInner">
        <div className="titleBlock">
          <h1>InvestIQ</h1>
          <p>Smart Finance</p>
        </div>
        <form
          className="authCard"
          noValidate
          onSubmit={submit}
          aria-label={t('Вхід і реєстрація')}
        >
          <p className="syncHint">{t('Один журнал на телефоні та ноутбуці')}</p>
          <GoogleSignIn working={working} busy={busy} />
          <p>{t('Локальний профіль з електронною поштою та окремим паролем')}</p>
          <label className="loginField">
            <span>
              {errors.email && <b>*</b>}
              {t('Електронна пошта')}:
            </span>
            <input
              name="email"
              placeholder="your@email.com"
              type="email"
              autoComplete="email"
              required
              maxLength={120}
              aria-invalid={Boolean(errors.email)}
              aria-describedby="email-message"
              onInput={() => setErrors({ ...errors, email: '', form: '' })}
            />
            <small id="email-message">{t(errors.email)}</small>
          </label>
          <label className="loginField">
            <span>
              {errors.password && <b>*</b>}
              {t('Пароль')}:
            </span>
            <input
              name="password"
              placeholder="••••••••"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby="password-message"
              onInput={() => setErrors({ ...errors, password: '', form: '' })}
            />
            <small id="password-message">{t(errors.password)}</small>
          </label>
          {errors.form && (
            <p className="formError" role="alert">
              {t(errors.form)}
            </p>
          )}
          <div className="buttonRow">
            <button type="submit" className="button orange" disabled={busy} value="login">
              {t('Увійти')}
            </button>
            <button type="submit" className="button soft" disabled={busy} value="register">
              {t('Реєстрація')}
            </button>
          </div>
          <button type="button" className="demoLink" disabled={busy} onClick={onDemo}>
            {t('Демо без реєстрації')}
          </button>
          <p className="profileNote">
            {t(
              'Локальний профіль зберігає записи в цьому браузері. Не вводьте пароль від пошти.',
            )}
          </p>
        </form>
      </div>
    </main>
  );
}
