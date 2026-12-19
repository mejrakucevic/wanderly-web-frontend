import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './ui';

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean; icon?: string };

/** A "⋯" button with a small list of actions; closes on a click outside or Escape. */
export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  if (!items.length) return null;
  return (
    <div className="dots-menu" ref={box}>
      <button type="button" className="icon-btn sm" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        <Icon name="more_horiz" size={18} />
      </button>
      {open ? (
        <div className="dots-menu-list" role="menu" id={id}>
          {items.map((item) => (
            <button key={item.label} type="button" role="menuitem" className={`dots-menu-item${item.danger ? ' danger' : ''}`}
              onClick={() => { setOpen(false); item.onSelect(); }}>
              {item.icon ? <Icon name={item.icon} size={18} /> : null}{item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
