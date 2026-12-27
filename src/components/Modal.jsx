import { useUI } from '../UI';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  title,
  children,
  onClose,
  onConfirm,
  onSecondary = onClose,
  yes = 'Так',
  no = 'Ні',
  wide = false,
}) {
  const { t } = useUI();
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={'modal' + (wide ? ' wide' : '')}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="modal-heading"
    >
      <div className="dialogBody">
        <button type="button" className="close" onClick={onClose} aria-label={t('Закрити')}>
          <X size={21} />
        </button>
        <h2 id="modal-heading">{title}</h2>
        {children}
        <div className="buttonRow">
          <button type="button" className="button orange" onClick={onConfirm}>
            {t(yes)}
          </button>
          <button type="button" className="button outline" onClick={onSecondary}>
            {t(no)}
          </button>
        </div>
      </div>
    </dialog>
  );
}
