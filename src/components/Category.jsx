import { useUI } from '../UI';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { categories } from '../lib/money';

export default function Category({ kind, selected, onChoose }) {
  const { t } = useUI();
  const choices = categories[kind];
  const title = kind === 'expense' ? 'Категорія товару' : 'Категорія прибутку';
  const [expanded, open] = useState(false);
  const [position, setPosition] = useState(0);
  const box = useRef(null);
  useEffect(() => {
    if (!expanded) return;
    function outside(e) {
      if (!box.current.contains(e.target)) open(false);
    }
    window.addEventListener('pointerdown', outside);
    return () => window.removeEventListener('pointerdown', outside);
  }, [expanded]);
  function accept(val) {
    onChoose(val);
    open(false);
  }
  function key(e) {
    if (e.key === 'Escape') {
      open(false);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setPosition((i) =>
        expanded
          ? (i + step + choices.length) % choices.length
          : Math.max(0, choices.indexOf(selected)),
      );
      open(true);
    }
    if (expanded && ['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      accept(choices[position]);
    }
  }
  useEffect(() => {
    if (expanded) box.current.querySelector('.highlight')?.scrollIntoView({ block: 'nearest' });
  }, [expanded, position]);
  return (
    <div
      ref={box}
      className="categorySelect"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) open(false);
      }}
    >
      <button
        type="button"
        className={selected ? 'chosen' : ''}
        role="combobox"
        aria-controls="list"
        aria-label={t(title)}
        aria-expanded={expanded}
        aria-activedescendant={expanded ? 'option-' + position : undefined}
        onKeyDown={key}
        onClick={() => {
          setPosition(Math.max(0, choices.indexOf(selected)));
          open(!expanded);
        }}
      >
        <span>{t(selected || title)}</span>
        <ChevronDown size={17} />
      </button>
      <ul id="list" hidden={!expanded} role="listbox" aria-label={t(title)}>
        {choices.map((option, i) => (
          <li
            id={'option-' + i}
            key={t(option)}
            role="option"
            aria-selected={selected === option}
            className={i === position ? 'highlight' : ''}
            onPointerMove={() => setPosition(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => accept(option)}
          >
            {t(option)}
          </li>
        ))}
      </ul>
    </div>
  );
}
