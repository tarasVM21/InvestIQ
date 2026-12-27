export const stages = ['Materials', 'To do', 'In progress', 'Code review', 'Done'];

export function validateCard(card, all) {
  if (!card.title.trim()) return 'Додай назву картки.';
  if (card.stage !== 'In progress') return '';
  const person = card.person.trim().toLowerCase();
  if (!person) return 'Для початку роботи вкажи виконавця.';
  const active = all.filter(
    (t) =>
      t.id !== card.id && t.stage === card.stage && t.person.trim().toLowerCase() === person,
  );
  if (active.length > 1 || (active.length && !card.revision && !active[0].revision)) {
    return 'У виконавця вже є завдання. Друге можна взяти лише для правок від викладача.';
  }
  return '';
}

export function progress(cards) {
  const count = cards.filter((t) => t.stage !== 'Materials').length;
  const done = cards.filter((t) => t.stage === 'Done').length;
  return { count, done, percent: count === 0 ? 0 : Math.round((100 * done) / count) };
}

export function readBoard(json) {
  const data = JSON.parse(json);
  if (!Array.isArray(data) || data.length > 500) throw new Error();
  const ids = new Set();
  for (const card of data) {
    if (
      !card ||
      !['id', 'title', 'person', 'text', 'stage', 'label', 'link'].every(
        (k) => typeof card[k] === 'string',
      ) ||
      typeof card.revision !== 'boolean' ||
      ids.has(card.id) ||
      !stages.includes(card.stage) ||
      !Number.isInteger(card.week) ||
      card.week < 0 ||
      card.week > 6 ||
      (card.link && !/^https:\/\//.test(card.link)) ||
      validateCard(card, data)
    )
      throw new Error();
    ids.add(card.id);
  }
  return data;
}
