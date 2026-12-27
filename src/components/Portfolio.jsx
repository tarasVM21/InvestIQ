import { useState, useEffect } from 'react';
import { Bitcoin, Layers, ChartCandlestick, Pencil, Plus, Trash2 } from 'lucide-react';
import { useUI } from '../UI';
import { money, prettyDay } from '../lib/money';
import { MarketInfo, Sheet } from './Controls';
import { valuePositions } from '../lib/finance';

const colors = ['#ff751d', '#364a77', '#779ca8', '#9d8acd', '#65b491', '#ffbb77'];
function breakdown(rows, total) {
  let offset = 0;
  return total
    ? 'conic-gradient(' +
        rows
          .map((r, i) => {
            const start = offset;
            offset += (100 * r.value) / total;
            return colors[i % colors.length] + ' ' + start + '% ' + offset + '%';
          })
          .join(',') +
        ')'
    : 'var(--smoke)';
}
const usd = (cents) => money(cents) + ' USD';
export default function Portfolio({ book, busy, update }) {
  const { t, rates, refresh, status } = useUI();
  const [editing, set] = useState(null);
  const [type, choose] = useState('BTC');
  const [error, warn] = useState('');
  const positions = book.positions ?? [];
  const rows = valuePositions(positions, rates);
  const total = rows.reduce((s, x) => s + x.value, 0);
  const cost = rows.reduce((s, x) => s + x.costCents, 0);
  const profit = total - cost;
  useEffect(() => {
    if (status === 'idle') refresh();
  }, []);
  function close() {
    warn('');
    set(null);
  }
  function edit(row) {
    choose(['BTC', 'XAU'].includes(row.symbol) ? row.symbol : 'stock');
    set(row);
  }
  async function save(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const val = (k) => Number(data.get(k)?.trim().replace(',', '.'));
    const symbol = type === 'stock' ? data.get('symbol').trim().toUpperCase() : type;
    if (
      type === 'stock' &&
      (!/^[A-Z0-9.-]{1,12}$/.test(symbol) || ['BTC', 'XAU'].includes(symbol))
    )
      return warn('Перевірте тікер акції.');
    const row = {
      id: editing.id ?? crypto.randomUUID(),
      symbol,
      units: val('units'),
      cost: val('cost'),
    };
    if (type === 'stock') row.price = val('price');
    if (
      ![row.units, row.cost, row.price ?? 1].every((v) => v > 0 && v <= 1000000) ||
      row.units * row.cost < 0.005 ||
      row.units * (row.price ?? rates[symbol]) < 0.005
    )
      return warn('Перевірте кількість і ціну.');
    if (
      await update({ ...book, positions: [row, ...positions.filter((p) => p.id !== row.id)] })
    )
      close();
  }
  async function remove() {
    if (await update({ ...book, positions: positions.filter((p) => p.id !== editing.id) }))
      close();
  }
  return (
    <div className="portfolio">
      <section className="panel block overview">
        <div className="donut" style={{ background: breakdown(rows, total) }}>
          <div>
            <strong>{rows.length}</strong>
            <span>{t('Позиції')}</span>
          </div>
        </div>
        <div>
          <h2>{t('Вартість портфеля')}</h2>
          <strong className="bigNumber">{usd(total)}</strong>
          <span className={profit < 0 ? 'negative' : 'positive'}>
            {profit > 0 ? '+' : ''}
            {usd(profit)} · {cost ? ((profit / cost) * 100).toFixed(2) : 0}%
          </span>
          <p className="note">
            {t('Вкладено')} · {usd(cost)}
          </p>
        </div>
        <MarketInfo />
      </section>
      <section className="panel block holdings">
        <header>
          <ChartCandlestick />
          <h2>{t('Мої активи')}</h2>
          <button className="chip tint" onClick={() => edit({ symbol: 'BTC' })}>
            <Plus size={16} />
            {t('Додати актив')}
          </button>
        </header>
        {rows.map((row, i) => {
          const Icon =
            row.symbol === 'BTC' ? Bitcoin : row.symbol === 'XAU' ? Layers : ChartCandlestick;
          return (
            <article className="position" key={row.id}>
              <div>
                <span className="assetIcon" style={{ background: colors[i % colors.length] }}>
                  <Icon size={20} />
                </span>
                <div>
                  <h3>{row.symbol}</h3>
                  <small>
                    {row.symbol === 'BTC'
                      ? 'Bitcoin'
                      : row.symbol === 'XAU'
                        ? t('Золото · тр. унція')
                        : t('Акція · вручну')}
                  </small>
                </div>
              </div>
              <div>
                <small>{t('Кількість')}</small>
                <strong>{row.units}</strong>
              </div>
              <div>
                <small>{t('Ціна')} · USD</small>
                <strong>{money(Math.round(row.current * 100))}</strong>
              </div>
              <div>
                <small>{t('Вартість')} · USD</small>
                <strong>{money(row.value)}</strong>
              </div>
              <div>
                <small>{t('Результат')} · USD</small>
                <strong className={row.profit < 0 ? 'negative' : 'positive'}>
                  {row.profit > 0 ? '+' : ''}
                  {money(row.profit)}
                </strong>
              </div>
              <div className="rowActions">
                <button
                  className="iconBtn"
                  aria-label={t('Змінити') + ' ' + row.symbol}
                  onClick={() => edit(positions[i])}
                >
                  <Pencil size={16} />
                </button>
                <button
                  className="iconBtn"
                  aria-label={t('Видалити') + ' ' + row.symbol}
                  onClick={() => set({ ...row, remove: true })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          );
        })}
        {!rows.length && (
          <p className="emptyCopy">{t('Додайте перший актив, щоб бачити його вартість.')}</p>
        )}
        <p className="note">
          {t(
            'Навчальний портфель у доларах без реальних угод. Ціни акцій ви вводите самі. BTC і золото за датою курсу',
          )}{' '}
          · {prettyDay(rates.date)}.
        </p>
      </section>
      {editing && (
        <Sheet
          title={t(
            editing.remove ? 'Видалити запис?' : editing.id ? 'Змінити актив' : 'Додати актив',
          )}
          close={close}
        >
          {editing.remove ? (
            <div className="flow">
              <p>
                {editing.symbol} · {editing.units}
              </p>
              <button className="button orange wideBtn" disabled={busy} onClick={remove}>
                {t('Видалити')}
              </button>
            </div>
          ) : (
            <form className="flow" onSubmit={save}>
              <label>
                {t('Актив')}
                <select value={type} onChange={(e) => choose(e.target.value)}>
                  <option value="BTC">Bitcoin</option>
                  <option value="XAU">{t('Золото · тр. унція')}</option>
                  <option value="stock">{t('Акція · вручну')}</option>
                </select>
              </label>
              {type === 'stock' && (
                <label>
                  {t('Тікер акції')}
                  <input
                    name="symbol"
                    defaultValue={editing.price ? editing.symbol : ''}
                    required
                    placeholder="AAPL"
                    maxLength="12"
                  />
                </label>
              )}
              <label>
                {t('Кількість')}
                <input
                  inputMode="decimal"
                  name="units"
                  required
                  defaultValue={editing.units}
                  maxLength="17"
                />
              </label>
              <label>
                {t('Ціна купівлі за одиницю')} · USD
                <input
                  inputMode="decimal"
                  name="cost"
                  required
                  defaultValue={editing.cost}
                  maxLength="16"
                />
              </label>
              {type === 'stock' && (
                <label>
                  {t('Поточна ціна')} · USD
                  <input
                    inputMode="decimal"
                    name="price"
                    required
                    defaultValue={editing.price}
                    maxLength="16"
                  />
                </label>
              )}
              {error && <p role="alert">{t(error)}</p>}
              <button type="submit" className="button orange wideBtn" disabled={busy}>
                {t('Зберегти')}
              </button>
            </form>
          )}
        </Sheet>
      )}
    </div>
  );
}
