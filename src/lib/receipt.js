import { isoDay } from './money.js';

export function receiptFields(text) {
  const lines = text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const candidates = [];
  for (const [i, line] of lines.entries()) {
    if (
      /здач|решта|отримано|change|rückgeld|cash|gegeben|mwst|vat|пдв|subtotal|zwischensumme|знижк|discount/i.test(
        line,
      )
    )
      continue;
    const totals = line
      .replace(/\b(?:[0-3]\d[./-][01]\d[./-]20\d\d|20\d\d[./-][01]\d[./-][0-3]\d)\b/g, '')
      .match(/\d[\d .'’\u00a0]*[.,]\d{2}(?!\d)/g);
    if (!totals) continue;
    const last = totals.at(-1);
    const value = Number(last.slice(0, -3).replace(/\D/g, '') + '.' + last.slice(-2));
    if (value > 0 && value <= 99999999)
      candidates.push({
        i,
        value,
        total: /сума|разом|всього|сплат|усього|итог|total|summe|gesamt|betrag|amount due/i.test(
          line,
        ),
      });
  }
  const best =
    candidates.filter((i) => i.total).at(-1) ?? candidates.sort((a, b) => b.value - a.value)[0];
  const parts = text.match(/\b([0-3]\d)[./-]([01]\d)[./-](20\d\d)\b/);
  const iso = text.match(/\b(20\d\d-[01]\d-[0-3]\d)\b/);
  const date = parts ? [parts[3], parts[2], parts[1]].join('-') : (iso?.[1] ?? '');
  const currency = /€|\bEUR\b/i.test(text)
    ? 'EUR'
    : /\$|\bUSD\b/i.test(text)
      ? 'USD'
      : /₴|\bUAH\b|грн/i.test(text)
        ? 'UAH'
        : null;
  const name = lines.find(
    (l) =>
      /[\p{L}]{3}/u.test(l) && !/сума|разом|total|summe|betrag|чек|receipt|kassenbon/i.test(l),
  );
  return {
    description: name?.slice(0, 70) ?? '',
    amount: best?.value.toFixed(2) ?? '',
    date:
      date &&
      date <= isoDay() &&
      !isNaN(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date
        ? date
        : isoDay(),
    currency,
  };
}

export async function scanReceipt(file, language, progress, signal) {
  if (file.size > 15 * 1024 * 1024) throw new Error('size');
  const { createWorker } = await import('tesseract.js');
  const dir = new URL('./reader/', document.baseURI).href;
  const worker = await createWorker(language, 1, {
    workerPath: dir + 'worker.min.js',
    corePath: dir,
    langPath: dir,
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: (e) => {
      if (e.status === 'recognizing text') progress(Math.floor(100 * e.progress));
    },
    errorHandler: () => progress(-1),
  });
  const stop = () => worker.terminate();
  try {
    if (signal.aborted) return;
    signal.addEventListener('abort', stop);
    const { data } = await worker.recognize(file);
    return receiptFields(data.text);
  } finally {
    signal.removeEventListener('abort', stop);
    stop();
  }
}
