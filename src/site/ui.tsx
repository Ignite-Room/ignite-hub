/* Shared pieces of the new Ignite Room site (the design artifact, ported to React).
   Everything renders inside an element with class "ir" so src/site/ir.css applies. */
import { useEffect, useState, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { LOGO_SPRITE } from './logo-sprite';
import './ir.css';

// ── Logo ────────────────────────────────────────────────────────────────────

export function LogoSprite() {
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<defs>${LOGO_SPRITE}</defs>` }} />;
}

export function Logo({ className, label }: { className?: string; label?: string }) {
  return (
    <svg className={className} viewBox="0 0 1263 559" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <use href="#irlogo" />
    </svg>
  );
}

// ── Icons (stroke icons from the design) ────────────────────────────────────

const ic = (d: ReactNode) =>
  function Icon(props: { size?: number }) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" width={props.size} height={props.size} aria-hidden="true">
        {d}
      </svg>
    );
  };

export const I = {
  home: ic(<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />),
  cal: ic(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>),
  task: ic(<><path d="M9 11l3 3 8-8" /><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>),
  form: ic(<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></>),
  people: ic(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.2 2.5 3.6 5.2" /></>),
  trophy: ic(<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8" />),
  user: ic(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4.4 4.3-7 8-7s7 2.6 8 7" /></>),
  grid: ic(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
  inbox: ic(<><path d="M3 13h5l2 3h4l2-3h5" /><path d="M5 5h14l2 8v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z" /></>),
  school: ic(<><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></>),
  pin: ic(<><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
  globe: ic(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></>),
  out: ic(<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3" />),
  bell: ic(<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4" />),
  plus: ic(<path d="M12 5v14M5 12h14" />),
  link: ic(<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />),
  shield: ic(<><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></>),
};

// ── Toast (lives in toast.tsx so the root can mount it without loading ir.css) ──
export { ToastProvider, useToast } from './toast';
import { useToast } from './toast';

// ── Drawer (right-hand panel used by admin) ─────────────────────────────────

export function Drawer({
  open, title, onClose, children, footer,
}: { open: boolean; title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <>
      <div className={`drawer-bg${open ? ' open' : ''}`} onClick={onClose} />
      <aside className={`drawer${open ? ' open' : ''}`} aria-label="Panel" aria-hidden={!open}>
        {open && (
          <>
            <header>
              <h3>{title}</h3>
              <button type="button" className="iconbtn" onClick={onClose} aria-label="Close">✕</button>
            </header>
            <div className="body">{children}</div>
            {footer && <footer>{footer}</footer>}
          </>
        )}
      </aside>
    </>
  );
}

// ── Form field ──────────────────────────────────────────────────────────────

type FieldProps = {
  id: string;
  label: ReactNode;
  full?: boolean;
  error?: string;
  hint?: ReactNode;
  children?: ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'>;

export function Field({ id, label, full, error, hint, children, ...input }: FieldProps) {
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children ?? <input id={id} name={id} aria-invalid={!!error} {...input} />}
      {hint && !error && <small className="muted" style={{ fontSize: 12.5 }}>{hint}</small>}
      {error && <small style={{ fontSize: 12.5, color: '#ff8ea6' }}>{error}</small>}
    </div>
  );
}

export function SelectField({
  id, label, options, value, onChange, full, error,
}: { id: string; label: ReactNode; options: readonly string[]; value: string; onChange: (v: string) => void; full?: boolean; error?: string }) {
  return (
    <Field id={id} label={label} full={full} error={error}>
      <select id={id} name={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}>
        {options.map((o) => <option key={o} value={o}>{o || '—'}</option>)}
      </select>
    </Field>
  );
}

// ── Countdown ───────────────────────────────────────────────────────────────

export function Countdown({ to }: { to: string | Date }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const ms = Math.max(0, target - now);
  const parts: [string, number][] = [['DAYS', Math.floor(ms / 864e5)], ['HRS', Math.floor(ms / 36e5) % 24], ['MIN', Math.floor(ms / 6e4) % 60], ['SEC', Math.floor(ms / 1e3) % 60]];
  return (
    <div className="countdown">
      {ms ? parts.map(([k, v]) => <div key={k}><b>{String(v).padStart(2, '0')}</b><small>{k}</small></div>) : <div><b>Live</b><small>NOW</small></div>}
    </div>
  );
}

// ── Scroll reveal for .lift elements ────────────────────────────────────────

export function useLifts(dep?: unknown) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.ir .lift:not(.in)'));
    if (!('IntersectionObserver' in window)) {
      els.forEach((x) => x.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }),
      { rootMargin: '0px 0px -8% 0px' },
    );
    els.forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, [dep]);
}

// ── Formatting ──────────────────────────────────────────────────────────────

export const fmtD = (d?: string | null) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '·';

/** Copies text and reports it through the toast. */
export function useCopy() {
  const toast = useToast();
  return (text: string) => {
    navigator.clipboard?.writeText(text).then(() => toast('Copied'), () => toast(text));
  };
}

// ── Theme (light / dark) ─────────────────────────────────────────────────────
// Shares the site-wide next-themes setting, so the choice carries across every page.

export function useIrTheme(): 'light' | 'dark' {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === 'light' ? 'light' : 'dark';
}

export function ThemeButton() {
  const { setTheme } = useTheme();
  const t = useIrTheme();
  const next = t === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className="theme-btn" onClick={() => setTheme(next)} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {t === 'dark' ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
      )}
    </button>
  );
}
