# InvestIQ

[GitHub Pages](https://tarasvm21.github.io/InvestIQ/) · [GitHub](https://github.com/tarasVM21/InvestIQ)

React, Vite, modern-normalize. Вихідні файли розташовані у src, зображення — у src/images, HTML-фрагменти — у src/partials.

## Запуск

Встанови Node.js 24 LTS і Git. Перевір версії командами `node -v` та `npm -v`. На Mac відкрий термінал у VS Code або Terminal.

```bash
git clone https://github.com/tarasVM21/InvestIQ.git
cd InvestIQ
npm ci
npm start
```

Перейди за адресою Local з термінала. Зупини сервер комбінацією Ctrl+C.

| Команда | Що відбувається |
| --- | --- |
| `npm run format` | Відформатувати код |
| `npm test` | Запустити тести логіки |
| `npm run check` | Перевірити формат, тести та збірку |
| `npm run build` | Створити готові файли у dist |
| `npm run preview` | Відкрити локальну копію збірки |

## Одна гілка на завдання

У GitHub Desktop виконай Fetch origin → Pull origin у main. Обери New branch, назви гілку feature/header або bugfix/menu. Після роботи зроби Commit, Push origin і Create Pull Request у main.

Ті самі кроки в терміналі для прикладу з шапкою сайту можна виконати так.

```bash
git switch main
git pull --ff-only
git switch -c feature/header
npm run check
git status
git add src
git commit -m "Header"
git push -u origin feature/header
```

Відкрий Pull Request, додай посилання на картку та перевірені розміри екрана. Рецензент перевіряє Files changed, залишає коментарі або обирає Approve. Правки надішли в ту саму гілку. Після узгодження Team Lead зливає зміни. GitHub автоматично видаляє віддалену робочу гілку.

У разі конфлікту у своїй робочій гілці виконай `git fetch origin`, потім `git merge origin/main`. У VS Code узгодь обидві зміни й прибери маркери конфлікту. Перевір проєкт, виконай `git add` для виправлених файлів, потім `git commit` і `git push`.

Після злиття онови main та видали локальну гілку.

```bash
git switch main
git pull --ff-only
git fetch --prune
git branch -d feature/header
```

## Публікація

GitHub Actions перевіряє Pull Request. Після змін у main збирає та публікує сайт на GitHub Pages і зберігає копію зібраних файлів у gh-pages.
