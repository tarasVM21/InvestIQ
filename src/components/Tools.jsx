import { useEffect, useRef, useState } from 'react';
import { ScanLine, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { Sheet } from './Controls';
import { useUI } from '../UI';
import { byMonth } from '../lib/money';
import { scanReceipt } from '../lib/receipt';

export function Export({ book, month }) {
  const ui = useUI();
  const { t, monthText, code } = ui;
  const [visible, show] = useState(false);
  const [busy, set] = useState('');
  const [error, warn] = useState(false);
  const entries = byMonth(book.entries, month).sort((a, b) => a.date.localeCompare(b.date));
  async function save(type) {
    set(type);
    warn(false);
    try {
      const { exportMonth } = await import('../lib/export');
      await exportMonth(type, entries, month, ui);
      show(false);
    } catch {
      warn(true);
    } finally {
      set('');
    }
  }
  return (
    <>
      <button className="chip export" onClick={() => show(true)}>
        <Download size={16} />
        {t('Експорт')}
      </button>
      {visible && (
        <Sheet title={t('Звіт за місяць')} close={() => show(false)}>
          <div className="flow">
            <h3>
              {monthText(month)} · {code}
            </h3>
            <p>
              {t('Усі доходи та витрати за вибраний місяць. Файл містить особисті записи.')}
            </p>
            <div className="pair">
              {['pdf', 'xlsx'].map((type) => (
                <button
                  key={type}
                  className="chip tint"
                  disabled={!!busy}
                  onClick={() => save(type)}
                >
                  {type === 'pdf' ? <FileText size={17} /> : <FileSpreadsheet size={17} />}
                  {busy === type ? '…' : type === 'pdf' ? 'PDF' : 'Excel (.xlsx)'}
                </button>
              ))}
            </div>
            {error && <p role="alert">{t('Не вдалося створити файл. Перевірте з’єднання.')}</p>}
          </div>
        </Sheet>
      )}
    </>
  );
}

export function Receipt({ accept }) {
  const { lang, t, code } = useUI();
  const [language, pick] = useState({ uk: 'ukr', de: 'deu', en: 'eng' }[lang]);
  const [visible, show] = useState(false);
  const [state, set] = useState(null);
  const [result, display] = useState(null);
  const scanner = useRef();
  function close() {
    scanner.current?.abort();
    set(null);
    display(null);
    show(false);
  }
  useEffect(() => () => scanner.current?.abort(), []);
  async function scan(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    const active = new AbortController();
    scanner.current = active;
    set(0);
    display(null);
    try {
      const output = await scanReceipt(
        file,
        language,
        (n) => {
          if (!active.signal.aborted) set(n);
        },
        active.signal,
      );
      if (active.signal.aborted) return;
      set(null);
      display(output);
    } catch {
      if (!active.signal.aborted) set(-1);
    }
  }
  return (
    <>
      <button type="button" className="chip" onClick={() => show(true)}>
        <ScanLine size={16} />
        {t('Сканувати чек')}
      </button>
      {visible && (
        <Sheet title={t('Сканувати чек')} close={close}>
          <div className="flow">
            <p>
              {t(
                'Фото обробляється у браузері. Виберіть мову чека й чітке зображення до 15 МБ.',
              )}
            </p>
            <label>
              {t('Мова чека')}
              <select value={language} onChange={(e) => pick(e.target.value)}>
                <option value="ukr">Українська</option>
                <option value="deu">Deutsch</option>
                <option value="eng">English</option>
              </select>
            </label>
            <label>
              {t('Фото чека')}
              <input
                type="file"
                accept="image/*"
                disabled={state !== null && state >= 0}
                onChange={scan}
              />
            </label>
            {state !== null &&
              (state === -1 ? (
                <p role="alert">{t('Не вдалося прочитати фото. Спробуйте JPG або PNG.')}</p>
              ) : (
                <p role="status">
                  {t('Розпізнавання')} · {state}%
                </p>
              ))}
            {result && (
              <>
                <h3>
                  {result.description} · {result.amount || t('Суму не знайдено')}{' '}
                  {result.currency || code}
                </h3>
                <p>{t('Перевірте дані у формі, виберіть категорію і підтвердьте витрату.')}</p>
                <button
                  type="button"
                  className="button orange wideBtn"
                  onClick={() => {
                    accept(result);
                    close();
                  }}
                >
                  {t('Перенести у форму')}
                </button>
              </>
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}
