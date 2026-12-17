import { dismissToast, useToasts } from '../lib/toast';
import { Icon } from './ui';

/** Where toasts appear, above the bottom bar on phones. */
export function Toaster() {
  const toasts = useToasts();
  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast fade-in-up${toast.error ? ' error' : ''}`} role={toast.error ? 'alert' : 'status'}>
          <span className="flex">{toast.text}</span>
          <button type="button" className="icon-btn sm" aria-label="Dismiss" onClick={() => dismissToast(toast.id)}><Icon name="close" size={16} /></button>
        </div>
      ))}
    </div>
  );
}
