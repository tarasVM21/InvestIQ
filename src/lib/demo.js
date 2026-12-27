import { isoDay, shiftMonth, thisMonth, setBalance } from './money.js';

export function demoBook() {
  const month = thisMonth();
  const entries = [];
  const day = Number(isoDay().slice(-2));
  function add(kind, description, category, amount, ago = 0, days = 0) {
    const date =
      shiftMonth(month, -ago) +
      '-' +
      String(ago ? 5 : Math.max(day - days, 1)).padStart(2, '0');
    entries.push({
      kind,
      description,
      category,
      amount: amount * 100,
      date,
      id: 'demo-' + entries.length,
    });
  }
  add('expense', 'Метро', 'Транспорт', 30);
  add('expense', 'Банани', 'Продукти', 50);
  const food = [
    ['Свинина', 1200],
    ['Яловичина', 1050],
    ['Курятина', 780],
    ['Риба', 570],
    ['Печиво', 410],
    ['Кава', 350],
    ['Спагеті', 280],
    ['Шоколад', 170],
    ['Маслини', 100],
    ['Зелень', 40],
  ];
  food.forEach(([label, amount], i) => add('expense', label, 'Продукти', amount, 0, i + 1));
  const other = [
    ['Вино', 'Алкоголь', 200],
    ['Кіно', 'Розваги', 800],
    ['Аптека', 'Здоров’я', 900],
    ['Пальне', 'Транспорт', 1970],
    ['Полиця', 'Все для дому', 1500],
    ['Навушники', 'Техніка', 800],
    ['Оренда та зв’язок', 'Комуналка, зв’язок', 2200],
    ['Абонемент', 'Спорт, хобі', 1800],
    ['Курси', 'Навчання', 2400],
    ['Подарунок', 'Інше', 400],
  ];
  other.forEach(([label, category, amount], i) =>
    add('expense', label, category, amount, 0, i + 2),
  );
  add('income', 'Моя', 'Зарплата', 25000);
  add('income', 'Дружини', 'Зарплата', 20000, 0, 1);
  add('income', 'Відсотки за вкладом', 'Додатковий дохід', 1500, 0, 2);
  [30000, 30000, 20000, 15000, 18000].forEach((value, i) => {
    add('expense', 'Покупки', 'Продукти', value, i + 1);
    add('income', 'Моя зарплата', 'Зарплата', [25500, 25500, 20000, 20000, 18000][i], i + 1);
  });
  return setBalance({ entries, opening: 0 }, 5500000);
}
