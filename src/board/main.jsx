import boardMark from '../images/board.svg';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowUpRight,
  Plus,
  Search,
  X,
  Download,
  Upload,
  CircleCheck,
  Folder,
  Link,
  CalendarDays,
  Trash2,
  ExternalLink,
  CircleDashed,
  Clock3,
  Eye,
  MonitorPlay,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import 'modern-normalize/modern-normalize.css';
import '@fontsource-variable/manrope';
import './board.css';
import { stages, validateCard, readBoard, progress } from './tasks';
import { initialCards, projectName, slides } from './data';

const storage = 'team-project-react:board:v1';
const icons = [Folder, CircleDashed, Clock3, Eye, CircleCheck];
function boot() {
  try {
    const saved = localStorage.getItem(storage);
    if (saved) return readBoard(saved);
  } catch {
    return initialCards;
  }
  return initialCards;
}

function Dialog({ children, close, title, big = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={big ? 'large' : ''}
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialogBody">
        <button className="close icon" aria-label="Закрити" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  );
}

function EditCard({ card, cards, close, save, remove }) {
  const [draft, setDraft] = useState(card);
  const [warning, setWarning] = useState('');
  const [deleting, setDeleting] = useState(false);
  const bind = (key) => ({
    value: draft[key],
    onChange: (e) => {
      setDraft({ ...draft, [key]: key === 'week' ? Number(e.target.value) : e.target.value });
      setWarning('');
    },
  });
  const title = card.id ? 'Картка' : 'Нова картка';
  function submit(e) {
    e.preventDefault();
    const message = validateCard(draft, cards);
    if (message) return setWarning(message);
    const link = draft.link.trim();
    if (link && !/^https:\/\//.test(link))
      return setWarning('Встав посилання, яке починається з https://');
    save({
      ...draft,
      id: card.id || crypto.randomUUID(),
      title: draft.title.trim(),
      person: draft.person.trim(),
      link,
      revision: draft.stage === 'In progress' && draft.revision,
    });
    close();
  }
  return (
    <Dialog title={title} close={close}>
      <h2>{title}</h2>
      <form onSubmit={submit}>
        <label>
          Назва
          <input required maxLength={105} {...bind('title')} />
        </label>
        <div className="pair">
          <label>
            Колонка
            <select {...bind('stage')}>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            План
            <select {...bind('week')}>
              <option value="0">Без терміну</option>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <option key={i} value={i}>
                  Тиждень {i}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Опис і критерії готовності
          <textarea rows="5" maxLength="3000" {...bind('text')} />
        </label>
        <div className="pair">
          <label>
            Виконавець
            <input {...bind('person')} maxLength={36} placeholder="Ім’я або роль" />
          </label>
          <label>
            Мітка
            <input {...bind('label')} maxLength={24} placeholder="Наприклад, UI" />
          </label>
        </div>
        <label>
          Посилання
          <input type="url" maxLength={500} placeholder="https://" {...bind('link')} />
        </label>
        {card.link && (
          <a className="ext" href={card.link} target="_blank" rel="noreferrer">
            Відкрити матеріал <ExternalLink size={16} />
          </a>
        )}
        {draft.stage === 'In progress' && (
          <label className="check">
            <input
              type="checkbox"
              checked={draft.revision}
              onChange={(e) => {
                setDraft({ ...draft, revision: e.target.checked });
                setWarning('');
              }}
            />
            Повернуто на правки викладачем
          </label>
        )}
        {warning && <p role="alert">{warning}</p>}
        <div className="actions">
          {card.id && (
            <button
              className="remove"
              type="button"
              onClick={() => (deleting ? remove(card.id) : setDeleting(true))}
            >
              <Trash2 size={17} />
              {deleting ? 'Так, видалити' : 'Видалити'}
            </button>
          )}
          <button className="primary" type="submit">
            Зберегти
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Show({ close }) {
  const [page, setPage] = useState(0);
  const [heading, body, points] = slides[page];
  function go(delta) {
    setPage((i) => Math.max(0, Math.min(slides.length - 1, i + delta)));
  }
  useEffect(() => {
    function key(e) {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <Dialog title="Презентація проєкту" close={close} big>
      <div className="slide" aria-live="polite">
        <span>
          {projectName} &nbsp; / &nbsp; {String(page + 1).padStart(2, '0')}
        </span>
        <h2>{heading}</h2>
        <p>{body}</p>
        <ul>
          {points.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="slideNav">
        <button onClick={() => go(-1)} disabled={!page} aria-label="Попередній слайд">
          <ChevronLeft />
        </button>
        <span>
          {page + 1} / {slides.length}
        </span>
        {page < slides.length - 1 ? (
          <button className="primary" onClick={() => go(1)} aria-label="Наступний слайд">
            <ChevronRight />
          </button>
        ) : (
          <a className="primary" href="./index.html">
            До сайту <ArrowUpRight size={18} />
          </a>
        )}
      </div>
    </Dialog>
  );
}

function Board() {
  const [cards, setCards] = useState(boot);
  const [editing, edit] = useState(null);
  const [query, search] = useState('');
  const [week, choose] = useState(0);
  const [target, hover] = useState('');
  const [message, tell] = useState('');
  const [show, present] = useState(false);
  const picker = useRef(null);
  const summary = progress(cards);
  const visible = cards.filter(
    (c) =>
      (!week || c.week === week) &&
      [c.title, c.label, c.text, c.person]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function apply(next) {
    setCards(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      tell('Зміни збережено в цьому браузері.');
    } catch {
      tell('Браузер заборонив збереження. Експортуй дошку перед виходом.');
    }
  }
  function save(draft) {
    apply(
      cards.some((c) => c.id === draft.id)
        ? cards.map((c) => (c.id === draft.id ? draft : c))
        : [draft, ...cards],
    );
  }
  function drop(e, stage) {
    e.preventDefault();
    hover('');
    const task = cards.find((c) => c.id === e.dataTransfer.getData('text/plain'));
    if (!task || task.stage === stage) return;
    const draft = { ...task, stage, revision: false };
    if (validateCard(draft, cards)) {
      edit(draft);
      return;
    }
    save(draft);
  }
  function add(stage = 'To do') {
    edit({
      id: '',
      title: '',
      stage,
      text: '',
      person: '',
      link: '',
      label: '',
      week,
      revision: false,
    });
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' }),
    );
    a.download = 'team-board.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 3000000) throw new Error();
      const next = readBoard(await file.text());
      if (window.confirm('Замінити локальну дошку картками з файлу (' + next.length + ')?'))
        apply(next);
    } catch {
      tell('Перевір файл. Потрібен JSON, експортований з цієї дошки.');
    }
  }

  return (
    <>
      <header>
        <a className="brand" href="./board.html">
          <img src={boardMark} alt="" width="34" height="34" />
          {projectName}
        </a>
        <nav aria-label="Проєкт">
          <button onClick={() => present(true)}>
            <MonitorPlay size={18} />
            Презентація
          </button>
          <a className="site" href="./index.html">
            Сайт <ArrowUpRight size={18} />
          </a>
        </nav>
      </header>
      <main>
        <section className="intro" aria-label="Статус">
          <div>
            <p className="eyebrow">КОМАНДНИЙ ПРОЄКТ &nbsp; / &nbsp; 6 ТИЖНІВ</p>
            <h1>Дошка команди</h1>
          </div>
          <div className="progress">
            <div>
              <strong>
                Виконано {summary.done} з {summary.count}
              </strong>
              <b>{summary.percent}%</b>
            </div>
            <progress value={summary.percent} max="100" aria-label="Прогрес проєкту" />
          </div>
        </section>
        <div className="tools">
          <label className="search">
            <Search size={18} />
            <input
              aria-label="Пошук"
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Пошук карток або людей"
            />
          </label>
          <select
            aria-label="Фільтр за тижнем"
            value={week}
            onChange={(e) => choose(Number(e.target.value))}
          >
            <option value="0">Усі тижні</option>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                Тиждень {n}
              </option>
            ))}
          </select>
          <div className="io">
            <button
              title="Імпортувати дошку"
              aria-label="Імпортувати дошку"
              className="icon"
              onClick={() => picker.current.click()}
            >
              <Upload size={18} />
            </button>
            <input
              type="file"
              hidden
              ref={picker}
              accept="application/json,.json"
              onChange={upload}
            />
            <button
              title="Експортувати дошку"
              aria-label="Експортувати дошку"
              className="icon"
              onClick={download}
            >
              <Download size={18} />
            </button>
          </div>
          <button className="primary" onClick={() => add()}>
            <Plus size={19} />
            Додати картку
          </button>
        </div>
        <p className="notice" role="status">
          {message ||
            'Перетягни картку або відкрий її, щоб змінити колонку. Зміни зберігаються у твоєму браузері.'}
        </p>
        <div className="lanes">
          {stages.map((stage, i) => {
            const list = visible.filter((c) => c.stage === stage);
            const Icon = icons[i];
            return (
              <section
                aria-label={stage}
                key={stage}
                className={'lane lane' + i + (target === stage ? ' over' : '')}
                onDragOver={(e) => {
                  e.preventDefault();
                  hover(stage);
                }}
                onDrop={(e) => drop(e, stage)}
              >
                <div className="laneTitle">
                  <Icon size={18} />
                  <h2>{stage}</h2>
                  <span>{list.length}</span>
                  <button aria-label={'Додати в ' + stage} onClick={() => add(stage)}>
                    <Plus size={17} />
                  </button>
                </div>
                {list.map((card) => (
                  <button
                    type="button"
                    key={card.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', card.id)}
                    onDragEnd={() => hover('')}
                    onClick={() => edit(card)}
                    className="card"
                  >
                    <span className="meta">
                      <span className="tag">{card.label || 'Завдання'}</span>
                      {card.link && <Link size={14} />}
                    </span>
                    <strong>{card.title}</strong>
                    <span className="excerpt">{card.text}</span>
                    {(card.week > 0 || card.person) && (
                      <span className="by">
                        <span>
                          {card.week > 0 && (
                            <>
                              <CalendarDays size={14} />
                              Тиж. {card.week}
                            </>
                          )}
                        </span>
                        <span>{card.person}</span>
                      </span>
                    )}
                    {card.revision && <span className="rev">Правки викладача</span>}
                  </button>
                ))}
                {!list.length && (
                  <button className="empty" onClick={() => add(stage)}>
                    <Plus size={18} />
                    {query || week ? 'Немає збігів' : 'Додати картку'}
                  </button>
                )}
              </section>
            );
          })}
        </div>
      </main>
      {editing && (
        <EditCard
          card={editing}
          cards={cards}
          close={() => edit(null)}
          save={save}
          remove={(id) => {
            apply(cards.filter((c) => c.id !== id));
            edit(null);
          }}
        />
      )}
      {show && <Show close={() => present(false)} />}
    </>
  );
}
createRoot(document.getElementById('board')).render(<Board />);
