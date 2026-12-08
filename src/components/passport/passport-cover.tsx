import { useEffect, useState } from 'react';
import { Icon } from '../ui';

const OPEN_MS = 900;
const DELAY_MS = 250;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * The passport's purple cover, laid over the page and swung open around its left edge like a
 * book each time Passport opens (CSS: .passport-cover). Not shown with "reduce motion".
 * It never blocks clicks.
 */
export function PassportCover() {
  const [open, setOpen] = useState(() => !reducedMotion());
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setOpen(false), DELAY_MS + OPEN_MS + 60);
    return () => window.clearTimeout(timer);
  }, [open]);
  if (!open) return null;
  return (
    <div className="passport-cover-layer" aria-hidden="true">
      <div className="passport-cover">
        <div className="passport-spine" />
        <div className="passport-frame">
          <span className="passport-small">WANDERLY</span>
          <div className="passport-crest"><div><Icon name="public" size={56} /></div></div>
          <span className="passport-title">PASSPORT</span>
          <span className="passport-chip"><i /></span>
        </div>
      </div>
    </div>
  );
}
