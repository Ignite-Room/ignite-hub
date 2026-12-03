import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import SiteLayout from '../SiteLayout';
import { Drawer, Field, useToast } from '../ui';
import { INDIA } from '../geo';
import { HAError } from '../hackarena/api';
import {
  CHAPTERS, CITY, SITE_CTA, SITE_MOBILE_EXTRA, SITE_NAV, cityLabel, dateText, day, eventStatus, mon, sendEnquiry,
  type EnquiryKind, type SiteEvent,
} from '../data';

export const Arrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const ic = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
export const ICON = {
  flag: ic(<path d="M5 21V4M5 4h11l-2 4 2 4H5" />),
  pin: ic(<><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>),
  code: ic(<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />),
  cal: ic(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>),
  people: ic(<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5" /><circle cx="17" cy="9" r="2.6" /><path d="M16.5 14.6c2.4.3 4 2.1 4.5 5.4" /></>),
  mic: ic(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
  star: ic(<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />),
  tag: ic(<><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" /></>),
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 12.5l4.5 4.5L19 7" /></svg>,
};

/** Public page frame with the site navigation. */
export function Page({ children, topbar, tag, nav, cta, mobileExtra, coSwitch }: {
  children: ReactNode; topbar?: ReactNode; tag?: string;
  nav?: { label: string; to: string }[]; cta?: { label: string; to: string }; mobileExtra?: { label: string; to: string }[]; coSwitch?: { label: string; to: string };
}) {
  return (
    <SiteLayout topbar={topbar} tag={tag} nav={nav ?? SITE_NAV} cta={cta ?? SITE_CTA} mobileExtra={mobileExtra ?? SITE_MOBILE_EXTRA} coSwitch={coSwitch}>
      {children}
    </SiteLayout>
  );
}

export function PageHero({ eyebrow, title, lede, children }: { eyebrow: string; title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <section className="page-hero">
      <div className="grid-bg" /><div className="glow" />
      <div className="wrap" style={{ display: 'grid', gap: 22, position: 'relative', zIndex: 1 }}>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}

// ── Events ──────────────────────────────────────────────────────────────────

const ART: Record<string, [string, string]> = {
  'Fireside chat': ['talk', 'Fireside'], 'Tech talk': ['talk', 'Talk'], Webinar: ['talk', 'Live'],
  'City series': ['city', 'City'], Workshop: ['work', 'Labs'], Onboarding: ['onb', 'Day one'], Meetup: ['city', 'Meetup'],
};
export function Cover({ e }: { e: SiteEvent }) {
  if (e.coverUrl) return <img src={e.coverUrl} alt="" loading="lazy" />;
  const [cls, word] = ART[e.format] || ['hack', /hack/i.test(e.format) ? 'Build' : 'Ignite'];
  return <div className={`art ${cls}`}><span>{cls === 'city' ? e.title.replace(/^Ignite with /, '') : word}</span></div>;
}

export function StatusPill({ e }: { e: SiteEvent }) {
  const s = eventStatus(e);
  return s === 'upcoming' ? <span className="pill up">Upcoming</span> : s === 'live' ? <span className="pill live">Happening now</span> : <span className="pill past">Past</span>;
}

export function EventCard({ e }: { e: SiteEvent }) {
  const navigate = useNavigate();
  const n = e.numbers[0];
  return (
    <button className="card ecard" onClick={() => navigate(`/events/${e.slug}`)}>
      <div className="ecover">
        <Cover e={e} />
        <div className="tl-chips"><StatusPill e={e} /><span className="pill">{e.format}</span></div>
        <div className="datechip"><small>{mon(e.startAt)}</small><b>{day(e.startAt)}</b></div>
      </div>
      <div className="ebody">
        <span className="ed">{dateText(e)} · {cityLabel(e)}</span>
        <h3>{e.title}</h3>
        <p>{[e.venue, e.place && e.place !== e.venue ? e.place : null].filter(Boolean).join(', ') || e.summary.slice(0, 90)}</p>
        <div className="efoot">
          {n ? <span><b style={{ color: 'var(--fg)' }}>{n.value}</b> {n.label}</span> : <span>{e.registerUrl && eventStatus(e) !== 'past' ? 'Registrations open' : e.format}</span>}
          <span style={{ color: 'var(--accent)' }}>View event →</span>
        </div>
      </div>
    </button>
  );
}

// ── India map ───────────────────────────────────────────────────────────────

export function IndiaMap({ mode, active, counts, onPick }: {
  mode: 'chapters' | 'events'; active?: string | null; counts?: Record<string, number>; onPick?: (city: string) => void;
}) {
  const navigate = useNavigate();
  const P = INDIA.pts as unknown as Record<string, [number, number]>;
  const d = P.delhi;
  const arc = (a: [number, number], b: [number, number], bend: number) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    return `M${a[0]},${a[1]} Q${(mx - (dy / L) * bend).toFixed(1)},${(my + (dx / L) * bend).toFixed(1)} ${b[0]},${b[1]}`;
  };
  const label = { paintOrder: 'stroke', stroke: 'var(--bg2)', strokeWidth: 3, strokeLinejoin: 'round' } as const;
  const pick = (c: (typeof CHAPTERS)[number]) => (mode === 'events' ? onPick?.(c.city) : navigate(`/chapters/${c.k}`));
  return (
    <svg viewBox="-10 -6 445 500" role="img" aria-label="Map of India with Ignite Room's six chapters">
      <path d={INDIA.outline} style={{ fill: 'var(--surface)', stroke: 'var(--line2)' }} strokeWidth={1} strokeLinejoin="round" />
      {CHAPTERS.filter((c) => c.g !== 'delhi').map((c, i) => (
        <path key={c.k} className="dash" d={arc(d, P[c.g], i % 2 ? 28 : -28)} fill="none" style={{ stroke: 'var(--accent-line)' }} strokeWidth={1.2} strokeDasharray="3 5" />
      ))}
      {CHAPTERS.map((c) => {
        const [x, y] = P[c.g];
        const on = active === c.city;
        const left = c.g === 'chandigarh';
        const tx = left ? x - 12 : x + 12;
        const n = counts?.[c.city] ?? 0;
        return (
          <g key={c.k} className="chm" role="button" tabIndex={0} aria-label={c.name} aria-pressed={on} onClick={() => pick(c)} onKeyDown={(e) => e.key === 'Enter' && pick(c)}>
            <circle cx={x} cy={y} r={on ? 16 : 11} style={{ fill: 'var(--accent-soft)' }}><animate attributeName="r" values={on ? '12;20;12' : '8;13;8'} dur="3s" repeatCount="indefinite" /></circle>
            <circle cx={x} cy={y} r={on ? 6 : 4.5} style={{ fill: on ? 'var(--fg)' : 'var(--accent)', stroke: 'var(--accent)' }} strokeWidth={on ? 3 : 0} />
            <text x={tx} y={y + 1} textAnchor={left ? 'end' : 'start'} fontFamily="Inter,system-ui,sans-serif" fontSize={13} fontWeight={on ? 700 : 600} style={{ ...label, fill: 'var(--fg)' }}>{c.name}</text>
            <text x={tx} y={y + 14} textAnchor={left ? 'end' : 'start'} fontFamily="JetBrains Mono,ui-monospace,monospace" fontSize={8.5} style={{ ...label, fill: mode === 'events' ? 'var(--pink)' : 'var(--dim)' }}>
              {mode === 'events' ? `${n} event${n === 1 ? '' : 's'}` : `${c.lat.toFixed(2)}°N ${c.lon.toFixed(2)}°E`}
            </text>
          </g>
        );
      })}
      <text x={0} y={488} fontFamily="JetBrains Mono,ui-monospace,monospace" fontSize={9.5} letterSpacing={1.2} style={{ fill: 'var(--dim)' }}>
        {mode === 'events' ? 'TAP A CITY TO FILTER' : '6 CHAPTERS · TAP A CITY'}
      </text>
    </svg>
  );
}

// ── Enquiry form (drawer) ───────────────────────────────────────────────────

export interface EnquiryConfig {
  kind: EnquiryKind;
  title: string;
  intro?: ReactNode;
  company?: 'required' | 'optional' | false;
  role?: boolean;
  phone?: boolean;
  /** Multi-choice "interested in" chips */
  choices?: { label: string; options: string[]; required?: boolean };
  /** One extra free-text field, saved under its label (e.g. the city for a new chapter). */
  text?: { label: string; placeholder?: string; required?: boolean };
  messageLabel?: string;
  messagePlaceholder?: string;
  details?: Record<string, string>;
  submitLabel?: string;
  done?: string;
}

export function EnquiryDrawer({ cfg, open, onClose }: { cfg: EnquiryConfig; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', phone: '', company: '', role: '', message: '', website: '' });
  const [extra, setExtra] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [err, setErr] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  const close = () => {
    onClose();
    if (state === 'done') setTimeout(() => { setState('idle'); setF((p) => ({ ...p, message: '' })); setPicked([]); }, 300);
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email';
    if (cfg.company === 'required' && !f.company.trim()) e.company = 'Required';
    if (cfg.choices?.required && picked.length === 0) e.choices = 'Pick at least one';
    if (cfg.text?.required && !extra.trim()) e.extra = 'Required';
    setErr(e);
    if (Object.keys(e).length) return;
    setState('sending');
    try {
      await sendEnquiry({
        kind: cfg.kind,
        name: f.name.trim(),
        email: f.email.trim(),
        phone: f.phone.trim() || undefined,
        company: f.company.trim() || undefined,
        role: f.role.trim() || undefined,
        message: f.message.trim() || undefined,
        details: { ...(cfg.details || {}), ...(cfg.choices && picked.length ? { [cfg.choices.label]: picked } : {}), ...(cfg.text && extra.trim() ? { [cfg.text.label]: extra.trim() } : {}) },
        website: f.website,
      });
      setState('done');
    } catch (x) {
      setState('idle');
      const h = x as HAError & { field?: string };
      toast(h.message || 'Could not send. Please try again.');
    }
  };

  return (
    <Drawer
      open={open}
      title={cfg.title}
      onClose={close}
      footer={state === 'done' ? <button className="btn btn-primary btn-sm" onClick={close}>Close</button> : (
        <>
          <button className="btn btn-ghost btn-sm" type="button" onClick={close}>Cancel</button>
          <button className="btn btn-accent btn-sm" type="submit" form={`enq-${cfg.kind}`} disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : cfg.submitLabel || 'Send'}</button>
        </>
      )}
    >
      {state === 'done' ? (
        <div style={{ display: 'grid', gap: 12, paddingTop: 8 }}>
          <span className="eyebrow">Sent</span>
          <h3 style={{ fontSize: 24, fontWeight: 600 }}>Thanks, {f.name.split(' ')[0]}.</h3>
          <p className="muted">{cfg.done || `We'll reply to ${f.email} within two working days.`}</p>
        </div>
      ) : (
        <form id={`enq-${cfg.kind}`} onSubmit={submit} noValidate style={{ display: 'grid', gap: 16 }}>
          {cfg.intro && <p className="muted" style={{ fontSize: 14.5 }}>{cfg.intro}</p>}
          <div className="fgrid">
            <Field id="enq-name" label="Your name" value={f.name} onChange={set('name')} error={err.name} autoComplete="name" maxLength={100} />
            <Field id="enq-email" label="Email" type="email" value={f.email} onChange={set('email')} error={err.email} autoComplete="email" maxLength={150} />
            {cfg.company !== false && cfg.company && (
              <Field id="enq-company" label={cfg.company === 'required' ? 'Company' : 'Company (optional)'} value={f.company} onChange={set('company')} error={err.company} autoComplete="organization" maxLength={120} />
            )}
            {cfg.role && <Field id="enq-role" label="Your role (optional)" value={f.role} onChange={set('role')} maxLength={100} />}
            {cfg.phone !== false && <Field id="enq-phone" label="Phone (optional)" type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" maxLength={20} />}
          </div>
          {cfg.text && (
            <Field id="enq-extra" label={cfg.text.label} full value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={cfg.text.placeholder} error={err.extra} maxLength={120} />
          )}
          {cfg.choices && (
            <div className="field full">
              <label>{cfg.choices.label}</label>
              <div className="chips">
                {cfg.choices.options.map((o) => (
                  <button key={o} type="button" aria-pressed={picked.includes(o)} onClick={() => setPicked((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o]))}>{o}</button>
                ))}
              </div>
              {err.choices && <small style={{ fontSize: 12.5, color: 'var(--red-soft)' }}>{err.choices}</small>}
            </div>
          )}
          <Field id="enq-message" label={cfg.messageLabel || 'Message'} full>
            <textarea id="enq-message" rows={5} value={f.message} onChange={set('message')} maxLength={2000} placeholder={cfg.messagePlaceholder} />
          </Field>
          <input type="text" name="website" value={f.website} onChange={set('website')} tabIndex={-1} autoComplete="off" aria-hidden style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
        </form>
      )}
    </Drawer>
  );
}

export const CITY_OPTIONS = (Object.keys(CITY) as (keyof typeof CITY)[]);

/** "Lead a city chapter" form, used on the home and programs pages. */
export const CHAPTER_LEAD: EnquiryConfig = {
  kind: 'chapter',
  title: 'Lead a city chapter',
  intro: "Tell us which city you'd like to lead and a little about the events you've run. We reply within two working days.",
  phone: true,
  company: 'optional',
  choices: { label: 'City', options: CHAPTERS.map((c) => c.name), required: true },
  messageLabel: 'About you',
  messagePlaceholder: 'Communities or events you have run, and what you would do first in your city',
  details: { Program: 'City Chapter Lead' },
  submitLabel: 'Send application',
};

