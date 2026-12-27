import { createContext, useContext, useEffect, useState } from 'react';
import { normalizeRates, currencyTools, restore, remember } from './lib/finance';
import { monthName } from './lib/money';
import { words } from './lib/words';
import snapshot from 'virtual:rates';

const UI = createContext(null);
export const useUI = () => useContext(UI);

const defaults = normalizeRates(snapshot);
function cached() {
  const saved = restore('market', null);
  try {
    if (saved?.date >= defaults.date) return normalizeRates(saved);
  } catch {
    return defaults;
  }
  return defaults;
}

export function UIProvider({ children }) {
  const [lang, changeLang] = useState(() => restore('lang', 'uk'));
  const [dark, changeDark] = useState(() => restore('dark', false));
  const [code, changeCode] = useState(() => restore('code', 'UAH'));
  const [rates, setRates] = useState(cached);
  const [status, setStatus] = useState('idle');
  const [install, setInstall] = useState(null);
  const t = (key) => (lang === 'uk' ? key : (words[key]?.[lang === 'de' ? 0 : 1] ?? key));
  const monthText = (key, year = true) =>
    lang === 'uk'
      ? monthName(key, year)
      : new Date(key + '-01T12:00:00').toLocaleDateString(lang, {
          month: 'long',
          year: year ? 'numeric' : undefined,
        });
  const label = (item) =>
    item.id.startsWith('demo-') ? t(item.description) : item.description;
  const change = (name, action) => (value) => {
    remember(name, value);
    action(value);
  };
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = dark ? '#151923' : '#f5f6fb';
    function capture(e) {
      e.preventDefault();
      setInstall(e);
    }
    function done() {
      setInstall(null);
    }
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', capture);
      window.removeEventListener('appinstalled', done);
    };
  }, [lang, dark]);
  async function refresh() {
    if (status === 'loading') return;
    if (navigator.onLine === false) {
      setStatus('offline');
      return;
    }
    setStatus('loading');
    for (const url of [
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
      'https://latest.currency-api.pages.dev/v1/currencies/usd.json',
    ]) {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 6000);
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: 'no-store',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        });
        if (!response.ok) continue;
        const data = await response.json();
        const next = normalizeRates(data);
        if (next.date < rates.date) continue;
        setRates(next);
        remember('market', data);
        setStatus('updated');
        return;
      } catch {
        continue;
      } finally {
        clearTimeout(id);
      }
    }
    setStatus('offline');
  }
  useEffect(() => {
    if (code !== 'UAH' && status === 'idle') refresh();
  }, [code]);
  return (
    <UI.Provider
      value={{
        lang,
        dark,
        t,
        monthText,
        label,
        rates,
        status,
        refresh,
        install,
        clearInstall: () => setInstall(null),
        setLang: change('lang', changeLang),
        setDark: change('dark', changeDark),
        setCode: change('code', changeCode),
        ...currencyTools(code, rates, lang),
      }}
    >
      {children}
    </UI.Provider>
  );
}
