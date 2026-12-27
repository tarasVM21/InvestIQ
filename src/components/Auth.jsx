import { useState } from 'react';
import { openProfile } from '../lib/profile';
import google from '../images/google.svg';
import Modal from './Modal';

export default function Auth({ onStart, onDemo }) {
  const [errors, setErrors] = useState({});
  const [busy, working] = useState(false);
  const [googleInfo, setInfo] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const register = event.nativeEvent.submitter?.value === 'register';
    const form = new FormData(event.currentTarget);
    const email = form.get('email').trim();
    const password = form.get('password');
    const required = 'Це обов’язкове поле';
    const next = {};
    if (!email) next.email = required;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Вкажи коректну адресу';
    if (!password) next.password = required;
    else if (password.length < 8) next.password = 'Щонайменше 8 символів';
    setErrors(next);
    if (Object.keys(next).length || busy) return;
    working(true);
    try {
      onStart(await openProfile(email, password, register));
    } catch (e) {
      setErrors({
        form:
          e.name === 'Error'
            ? e.message
            : 'Не вдалося відкрити сховище браузера. Спробуй демо.',
      });
      working(false);
    }
  }
  return (
    <main className="welcome">
      <div className="welcomeInner">
        <div className="titleBlock">
          <h1>InvestIQ</h1>
          <p>Smart Finance</p>
        </div>
        <form className="authCard" noValidate onSubmit={submit} aria-label="Вхід і реєстрація">
          <p>Вхід через Google у навчальній версії поки недоступний</p>
          <button className="google" type="button" onClick={() => setInfo(true)}>
            <img alt="" width="20" height="20" src={google} />
            Google
          </button>
          <p>Увійдіть за допомогою електронної пошти й пароля або зареєструйтеся</p>
          <label className="loginField">
            <span>{errors.email && <b>*</b>}Електронна пошта:</span>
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
            <small id="email-message">{errors.email}</small>
          </label>
          <label className="loginField">
            <span>{errors.password && <b>*</b>}Пароль:</span>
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
            <small id="password-message">{errors.password}</small>
          </label>
          {errors.form && (
            <p className="formError" role="alert">
              {errors.form}
            </p>
          )}
          <div className="buttonRow">
            <button type="submit" className="button orange" disabled={busy} value="login">
              Увійти
            </button>
            <button type="submit" className="button soft" disabled={busy} value="register">
              Реєстрація
            </button>
          </div>
          <button type="button" className="demoLink" disabled={busy} onClick={onDemo}>
            Демо без реєстрації
          </button>
          <p className="profileNote">
            Навчальний профіль лише в цьому браузері. Використовуйте тестовий пароль.
          </p>
        </form>
      </div>
      {googleInfo && (
        <Modal
          title="Вхід через Google"
          yes="Відкрити демо"
          no="Назад"
          onConfirm={onDemo}
          onClose={() => setInfo(false)}
          wide
        >
          <p>
            Google не підключено до навчальної версії. Можна відкрити демо з прикладами або
            створити локальний профіль.
          </p>
        </Modal>
      )}
    </main>
  );
}
