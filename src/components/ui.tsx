import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link, useNavigate } from 'react-router-dom';

/** Material Symbols icon (the same names the app uses on web). */
export function Icon({ name, size = 24, className = '' }: { name: string; size?: number; className?: string }) {
  return <span aria-hidden="true" className={`icon ${className}`} style={{ fontSize: size }}>{name}</span>;
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: 'primary' | 'secondary' | 'danger'; small?: boolean; icon?: string };

export function Button({ loading = false, variant = 'primary', small = false, icon, children, disabled, className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button {...rest} type={type} disabled={disabled || loading} aria-busy={loading}
      className={`btn ${variant === 'primary' ? '' : variant} ${small ? 'small' : ''} ${className}`}>
      {loading ? <Spinner /> : icon ? <Icon name={icon} size={20} /> : null}
      {children}
    </button>
  );
}

type IconButtonProps = {
  icon: string; label: string; onClick?: () => void; to?: string; variant?: 'plain' | 'primary' | 'danger'; small?: boolean;
  /** Submits the surrounding form, e.g. the + next to an "add item" field. */
  submit?: boolean;
};

/** Round icon-only button; `label` is read by screen readers and shown as a tooltip. */
export function IconButton({ icon, label, onClick, to, variant = 'plain', small = false, submit = false }: IconButtonProps) {
  const className = `icon-btn ${variant === 'plain' ? '' : variant} ${small ? 'sm' : ''}`;
  const glyph = <Icon name={icon} size={small ? 18 : 22} />;
  if (to) return <Link to={to} className={className} aria-label={label} title={label}>{glyph}</Link>;
  return <button type={submit ? 'submit' : 'button'} className={className} aria-label={label} title={label} onClick={onClick}>{glyph}</button>;
}

export function BackButton({ fallback }: { fallback: string }) {
  const navigate = useNavigate();
  return (
    <div className="row">
      <IconButton icon="arrow_back" label="Go back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback))} />
    </div>
  );
}

type ScreenProps = { title: string; eyebrow?: string; description?: string; back?: string; action?: ReactNode; children: ReactNode };

/** A page with the app's header: optional back button, eyebrow, big title and an action on the right. */
export function Screen({ title, eyebrow, description, back, action, children }: ScreenProps) {
  useEffect(() => { document.title = `${title} · Wanderly`; }, [title]);
  return (
    <main className="screen">
      <div className="content">
        {back ? <BackButton fallback={back} /> : null}
        <header className="screen-header">
          <div className="title-row">
            <div className="title-text">
              {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
              <h1 className="title">{title}</h1>
            </div>
            {action}
          </div>
          {description ? <p className="muted">{description}</p> : null}
        </header>
        {children}
      </div>
    </main>
  );
}

export function SectionHeader({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="section-header">
      <div className="flex">
        <h2>{title}</h2>
        {detail ? <p className="small muted">{detail}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, description, children }: { icon: string; title: string; description: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={36} /></div>
      <h2>{title}</h2>
      <p className="muted">{description}</p>
      {children}
    </div>
  );
}

/** Loading spinner or an error with a retry button. */
export function DataStatus({ loading, error, onRetry }: { loading: boolean; error: Error | null; onRetry?: () => void }) {
  if (error) {
    return (
      <div className="alert error stack-sm" role="alert">
        <span>{error.message}</span>
        {onRetry ? <button type="button" className="text-btn" onClick={onRetry}>Try again</button> : null}
      </div>
    );
  }
  return loading ? <div className="loading" role="status" aria-label="Loading"><Spinner /></div> : null;
}

export function Alert({ children, error = false }: { children: ReactNode; error?: boolean }) {
  if (!children) return null;
  return <div className={`alert ${error ? 'error' : ''}`} role="alert">{children}</div>;
}

export function ChipGroup<T extends string>({ options, value, onChange, label, wrap = false }: {
  options: readonly { value: T; label: string; icon?: string }[]; value: T; onChange: (value: T) => void; label: string; wrap?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`chips ${wrap ? 'wrap' : ''}`}>
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={option.value === value} className="chip" onClick={() => onChange(option.value)}>
          {option.icon ? <Icon name={option.icon} size={18} /> : null}{option.label}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ segments, value, onChange, variant = 'pill' }: {
  segments: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void;
  /** "underline": tabs with a sliding line, without a box (the trip page). */
  variant?: 'pill' | 'underline';
}) {
  return (
    <div role="tablist" className={`segmented${variant === 'underline' ? ' underline' : ''}`}
      style={{ '--count': segments.length, '--index': Math.max(0, segments.findIndex((s) => s.value === value)) } as React.CSSProperties}>
      {/* The highlight slides to the chosen segment (instantly with "reduce motion"). */}
      <span className="segment-thumb" aria-hidden="true" />
      {segments.map((segment) => (
        <button key={segment.value} type="button" role="tab" aria-selected={segment.value === value} className="segment" onClick={() => onChange(segment.value)}>
          {segment.label}
        </button>
      ))}
    </div>
  );
}

type FieldProps = { label: string; hint?: string; error?: string | null };

export function TextField({ label, hint, error, ...input }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} className={`input ${error ? 'invalid' : ''}`} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} {...input} />
      <Note id={`${id}-note`} hint={hint} error={error} />
    </label>
  );
}

export function TextArea({ label, hint, error, ...input }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <textarea id={id} className={`input ${error ? 'invalid' : ''}`} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} {...input} />
      <Note id={`${id}-note`} hint={hint} error={error} />
    </label>
  );
}

export function Select({ label, hint, error, children, ...input }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} className="input" aria-describedby={`${id}-note`} {...input}>{children}</select>
      <Note id={`${id}-note`} hint={hint} error={error} />
    </label>
  );
}

function Note({ id, hint, error }: { id: string; hint?: string; error?: string | null }) {
  if (error) return <span id={id} className="small danger-text">{error}</span>;
  return hint ? <span id={id} className="small muted">{hint}</span> : null;
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const width = `${Math.round(Math.min(Math.max(value, 0), 1) * 100)}%`;
  return (
    <div className={`progress ${value > 1 ? 'over' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <div style={{ width }} />
    </div>
  );
}

/** A modal form panel (bottom sheet on phones, centered dialog on wide screens). Esc or the backdrop closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input, textarea, select, button:not([aria-label="Close"])')?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={ref} className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}
