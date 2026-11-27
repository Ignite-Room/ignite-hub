import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import RevealOnScroll from '@/components/design-system/RevealOnScroll';
import { HA_BASE } from '../config';
import { Campus, CampusStatus, STATUS_META, formatDate } from '../api';

// ── Layout ─────────────────────────────────────────────────────────────────

export function Section({
  id,
  children,
  className = '',
  band = false,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  /** Slightly lifted background band, used to alternate sections. */
  band?: boolean;
}) {
  return (
    <section id={id} className={`relative scroll-mt-24 ${band ? 'bg-secondary/50 dark:bg-white/[0.015] border-y border-border/60' : ''} ${className}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">{children}</div>
    </section>
  );
}

/** SaaS-style section tag: a small pill with a red dot. */
export function Eyebrow({ children }: { n?: string; children: ReactNode }) {
  return (
    <span className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary">
      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
      {children}
    </span>
  );
}

export function SectionHeading({
  n,
  eyebrow,
  title,
  lead,
  align = 'left',
  children,
}: {
  n?: string;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: 'left' | 'center';
  children?: ReactNode;
}) {
  return (
    <RevealOnScroll className={`mb-12 md:mb-16 ${align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl'}`}>
      <Eyebrow n={n}>{eyebrow}</Eyebrow>
      <h2 className="font-heading text-[2rem] sm:text-[2.6rem] md:text-5xl font-semibold leading-[1.06] text-foreground">{title}</h2>
      {lead && <p className="mt-5 text-base md:text-[17px] text-muted-foreground leading-relaxed">{lead}</p>}
      {children}
    </RevealOnScroll>
  );
}

export function PrimaryButton({ children, onClick, href, to, className = '' }: { children: ReactNode; onClick?: () => void; href?: string; to?: string; className?: string }) {
  const cls = `group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25),0_10px_30px_-12px_hsl(var(--primary)/0.8)] transition-all hover:-translate-y-0.5 hover:bg-primary/90 ${className}`;
  const inner = (
    <>
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </>
  );
  if (to) return <Link to={to} onClick={onClick} className={cls}>{inner}</Link>;
  if (href) return <a href={href} onClick={onClick} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
  return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

export function GhostButton({ children, onClick, to, href, className = '' }: { children: ReactNode; onClick?: () => void; to?: string; href?: string; className?: string }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card/60 px-6 py-3 text-sm font-semibold text-foreground backdrop-blur transition-all hover:-translate-y-0.5 hover:border-foreground/25 ${className}`;
  if (to) return <Link to={to} onClick={onClick} className={cls}>{children}</Link>;
  if (href) return <a href={href} onClick={onClick} className={cls}>{children}</a>;
  return <button type="button" onClick={onClick} className={cls}>{children}</button>;
}

// ── Background ─────────────────────────────────────────────────────────────

/** Fine grid + single Ignite-red spotlight. `soft` drops the grid (form pages). */
export function GridGlow({ className = '', soft = false }: { className?: string; soft?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {!soft && (
        <div
          className="ha-grid absolute inset-0"
          style={{
            maskImage: 'radial-gradient(ellipse 70% 55% at 50% 0%, black 30%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 0%, black 30%, transparent 80%)',
          }}
        />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_50%_-5%,hsl(var(--primary)/0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_60%_45%_at_50%_-5%,hsl(var(--primary)/0.28),transparent_70%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />
    </div>
  );
}

// ── Status badge ───────────────────────────────────────────────────────────

const TONE: Record<string, string> = {
  muted: 'bg-muted/60 text-muted-foreground border-border',
  live: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  closed: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 border-zinc-500/30',
  hot: 'bg-primary/10 text-primary border-primary/40',
  info: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/35',
  done: 'bg-transparent text-muted-foreground border-border',
};

export function StatusBadge({ status }: { status: CampusStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META['coming-soon'];
  const pulse = meta.tone === 'live' || meta.tone === 'hot';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${TONE[meta.tone]}`}>
      {pulse && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {meta.label}
    </span>
  );
}

// ── Countdown ──────────────────────────────────────────────────────────────

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function Countdown({ target, label }: { target: Date; label: string }) {
  const now = useNow();
  const p = parts(target.getTime() - now.getTime());
  const cells: [number, string][] = [
    [p.d, 'Days'],
    [p.h, 'Hours'],
    [p.m, 'Min'],
    [p.s, 'Sec'],
  ];
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-xs font-medium text-primary">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
        </span>
        {label}
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-live="off">
        {cells.map(([v, l]) => (
          <div key={l} className="rounded-xl border border-border bg-background px-2 py-3 text-center">
            <div className="font-heading text-2xl sm:text-3xl font-semibold tabular-nums text-foreground">{String(v).padStart(2, '0')}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Logos ──────────────────────────────────────────────────────────────────

/** College / sponsor logo with an initials fallback when there's no image (or it fails to load). */
export function LogoTile({ src, name, size = 'md' }: { src?: string; name: string; size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'h-20 w-20 text-xl' : size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !['of', 'and', 'the', 'for'].includes(w.toLowerCase()))
    .slice(0, 3)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  if (src && !failed) {
    return (
      <span className={`${dim} shrink-0 rounded-xl border border-border bg-white p-1.5 flex items-center justify-center overflow-hidden`}>
        <img src={src} alt={`${name} logo`} loading="lazy" className="max-h-full max-w-full object-contain" onError={() => setFailed(true)} />
      </span>
    );
  }
  return (
    <span className={`${dim} shrink-0 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-heading font-semibold text-primary`}>
      {initials || '?'}
    </span>
  );
}

/**
 * Sponsor logos arrive in every colour (white-on-transparent, black, full colour).
 * Transparent PNG/SVG/WebP logos are shown as a uniform mark (black on light,
 * white on dark). JPEGs and Drive thumbnails sit on a white plate instead.
 */
export function isMonoLogo(src: string) {
  return !/\.jpe?g(\?|$)/i.test(src) && !/drive\.google\.com/i.test(src);
}

export function SponsorLogo({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const mono = isMonoLogo(src);
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`object-contain ${mono ? 'brightness-0 dark:invert opacity-70' : 'rounded-md bg-white p-1'} ${className}`}
    />
  );
}

// ── Campus card ────────────────────────────────────────────────────────────

export function CampusCard({ campus }: { campus: Campus }) {
  const showRegion = campus.region && !campus.region.toLowerCase().includes(campus.city.toLowerCase());
  const location = [campus.city, showRegion ? campus.region : null].filter(Boolean).join(' · ');
  return (
    <Link
      to={`${HA_BASE}/campus/${campus.slug}`}
      className="ha-card group relative flex h-full flex-col rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40"
    >
      {campus.status === 'round-today' && (
        <span aria-hidden className="absolute inset-0 rounded-2xl ring-1 ring-primary/50 shadow-[0_0_40px_-12px_hsl(var(--primary)/0.8)] pointer-events-none" />
      )}
      <div className="flex items-start justify-between gap-3">
        <LogoTile src={campus.logoUrl} name={campus.college} />
        <StatusBadge status={campus.status} />
      </div>
      <h3 className="mt-4 font-heading text-[17px] font-semibold leading-snug tracking-tight text-foreground">{campus.college}</h3>
      <div className="mt-3 mb-5 space-y-1.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0" />{formatDate(campus.roundDate)}</div>
        <div className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{location || 'Location TBA'}</span></div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-4 text-xs text-muted-foreground">
        <span>Teams of 2–5 · this college only</span>
        {campus.sponsorLogoUrl ? (
          <SponsorLogo src={campus.sponsorLogoUrl} alt={campus.sponsorName || 'College sponsor'} className="h-5 w-auto max-w-[72px]" />
        ) : (
          <ArrowUpRight className="h-4 w-4 transition-all group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        )}
      </div>
    </Link>
  );
}

// ── Marquee ────────────────────────────────────────────────────────────────

export function Marquee({ items, reverse = false, className = '', itemClassName = '' }: { items: string[]; reverse?: boolean; className?: string; itemClassName?: string }) {
  const row = [...items, ...items];
  return (
    <div className={`overflow-hidden ${className}`} aria-hidden>
      <div className={`flex w-max ${reverse ? 'ha-marquee-rev' : 'ha-marquee'}`}>
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {row.map((t, i) => (
              <span key={`${k}-${i}`} className={`flex items-center gap-6 px-3 ${itemClassName}`}>
                {t}
                <span className="opacity-60">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Campus row (list layout) ───────────────────────────────────────────────

export function CampusRow({ campus }: { campus: Campus }) {
  const showRegion = campus.region && !campus.region.toLowerCase().includes(campus.city.toLowerCase());
  const location = [campus.city, showRegion ? campus.region : null].filter(Boolean).join(' · ') || 'Location TBA';
  return (
    <Link
      to={`${HA_BASE}/campus/${campus.slug}`}
      className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 py-4 transition-colors md:grid-cols-[36px_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_170px_16px] md:gap-6"
    >
      <LogoTile src={campus.logoUrl} name={campus.college} size="sm" />
      <div className="min-w-0">
        <div className="truncate font-medium text-foreground transition-colors group-hover:text-primary">{campus.college}</div>
        <div className="truncate text-sm text-muted-foreground md:hidden">{formatDate(campus.roundDate)} · {location}</div>
      </div>
      <div className="hidden text-sm text-muted-foreground md:block">{formatDate(campus.roundDate)}</div>
      <div className="hidden truncate text-sm text-muted-foreground md:block">{location}</div>
      <div className="hidden md:block"><StatusBadge status={campus.status} /></div>
      <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
    </Link>
  );
}
