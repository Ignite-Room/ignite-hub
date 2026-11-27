import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, CalendarRange, ChevronDown, Flag, LayoutGrid, Trophy, Users } from 'lucide-react';
import { track } from '@vercel/analytics';
import igniteLogo from '@/assets/ignite-logo.png';
import { HA, HA_BASE, HA_DATES, HAPhase, currentMilestone, todayIST } from '../config';
import { GhostButton, GridGlow, Marquee, PrimaryButton, SponsorLogo, useNow } from '../components/bits';
import { useSectionNav } from '../components/HALayout';
import type { Sponsor } from '../api';

/** Top pill: a short status tag + the event name and what's happening now. */
const PHASE_PILL: Record<HAPhase, { tag: string; text: string }> = {
  pre: { tag: 'Soon', text: 'HackArena 2027 · Applications open 25 Nov' },
  open: { tag: 'Open', text: 'HackArena 2027 · College applications till 5 Jan' },
  closed: { tag: 'Next', text: 'HackArena 2027 · Campus rounds from 10 Feb' },
  rounds: { tag: 'Live', text: 'HackArena 2027 · Campus rounds are on' },
  finale: { tag: 'Live', text: 'HackArena 2027 · Grand Finale in Bangalore' },
  done: { tag: '2027', text: 'HackArena 2027 · Thank you for a great season' },
};

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] as const },
});

const pad = (n: number) => String(Math.max(0, n)).padStart(2, '0');

// ── Product-style graphic: the "HackArena 2027" control panel ──────────────

function MiniCountdown({ target }: { target: Date }) {
  const now = useNow();
  const s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const cells: [string, string][] = [
    [pad(Math.floor(s / 86400)), 'd'],
    [pad(Math.floor((s % 86400) / 3600)), 'h'],
    [pad(Math.floor((s % 3600) / 60)), 'm'],
    [pad(s % 60), 's'],
  ];
  return (
    <div className="flex items-baseline gap-2" role="timer" aria-live="off">
      {cells.map(([v, u]) => (
        <span key={u} className="flex items-baseline gap-0.5">
          <span className="text-[1.6rem] font-semibold leading-none tabular-nums tracking-tight text-foreground">{v}</span>
          <span className="text-xs text-muted-foreground">{u}</span>
        </span>
      ))}
    </div>
  );
}

/** Season timeline drawn like a Gantt chart, positioned by real dates. */
const RANGE_START = new Date('2026-11-15T00:00:00+05:30').getTime();
const RANGE_END = new Date('2027-06-30T00:00:00+05:30').getTime();
const pct = (d: Date | string) => {
  const t = typeof d === 'string' ? new Date(`${d}T00:00:00+05:30`).getTime() : d.getTime();
  return Math.min(100, Math.max(0, ((t - RANGE_START) / (RANGE_END - RANGE_START)) * 100));
};
const MONTHS = [
  { label: 'Dec', at: '2026-12-01' },
  { label: 'Jan', at: '2027-01-01' },
  { label: 'Feb', at: '2027-02-01' },
  { label: 'Mar', at: '2027-03-01' },
  { label: 'Apr', at: '2027-04-01' },
  { label: 'May', at: '2027-05-01' },
  { label: 'Jun', at: '2027-06-01' },
];
const BARS = [
  { label: 'College applications', sub: '25 Nov – 5 Jan', from: HA_DATES.applicationsOpen, to: HA_DATES.applicationsClose, tone: 'solid' },
  { label: 'Campus rounds', sub: '10 Feb – 25 Apr', from: HA_DATES.roundsStart, to: HA_DATES.roundsEnd, tone: 'solid' },
  { label: 'Prototype round', sub: '5 days after each round', from: new Date('2027-02-11T00:00:00+05:30'), to: new Date('2027-04-30T00:00:00+05:30'), tone: 'soft' },
  { label: 'Grand Finale', sub: '19–20 Jun · Bangalore', from: HA_DATES.finaleStart, to: new Date('2027-06-23T00:00:00+05:30'), tone: 'dot' },
] as const;

function SeasonTimeline() {
  const todayPct = pct(todayIST());
  const showToday = todayPct > 0 && todayPct < 100;
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-foreground">Season timeline</span>
        <span className="text-[11px] text-muted-foreground">Nov 2026 – Jun 2027</span>
      </div>
      <div className="relative mt-4">
        <div className="relative ml-[34%] h-4 border-b border-border/70">
          {MONTHS.map((m) => (
            <span key={m.label} className="absolute -translate-x-1/2 text-[10px] text-muted-foreground" style={{ left: `${pct(m.at)}%` }}>{m.label}</span>
          ))}
        </div>
        <div className="mt-2 space-y-2.5">
          {BARS.map((b, i) => (
            <div key={b.label} className="grid grid-cols-[34%_1fr] items-center">
              <div className="min-w-0 pr-3">
                <div className="truncate text-[12px] font-medium text-foreground">{b.label}</div>
                <div className="truncate text-[10px] text-muted-foreground">{b.sub}</div>
              </div>
              <div className="relative h-6">
                {MONTHS.map((m) => (
                  <span key={m.label} aria-hidden className="absolute inset-y-0 w-px bg-border/50" style={{ left: `${pct(m.at)}%` }} />
                ))}
                <motion.span
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.5 + i * 0.15, ease: 'easeOut' }}
                  className={`absolute top-1/2 h-3 -translate-y-1/2 origin-left rounded-full ${
                    b.tone === 'solid' ? 'bg-primary' : b.tone === 'soft' ? 'bg-primary/25 ring-1 ring-inset ring-primary/40' : 'bg-primary ring-4 ring-primary/20'
                  }`}
                  style={{ left: `${pct(b.from)}%`, width: `${Math.max(1.6, pct(b.to) - pct(b.from))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        {showToday && (
          <div aria-hidden className="pointer-events-none absolute bottom-0 top-0 left-[34%] right-0">
            <div className="absolute inset-y-0 w-px bg-primary/70" style={{ left: `${todayPct}%` }}>
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded bg-primary px-1 py-px text-[9px] font-semibold text-primary-foreground">Today</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Interactive shortlist calculator: 20% of checked-in teams, max 20 (rule book §05). */
function ShortlistCalc() {
  const [teams, setTeams] = useState(50);
  const shortlisted = Math.min(20, Math.round(teams * 0.2));
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-foreground">Shortlist calculator</span>
        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">Valid round</span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <div className="text-[11px] text-muted-foreground">Checked-in teams</div>
          <div className="text-2xl font-semibold tabular-nums text-foreground">{teams}</div>
        </div>
        <ArrowRight className="mb-2 h-4 w-4 text-muted-foreground" />
        <div className="text-right">
          <div className="text-[11px] text-muted-foreground">Shortlisted</div>
          <div className="text-2xl font-semibold tabular-nums text-primary">{shortlisted}</div>
        </div>
      </div>
      <input
        type="range"
        min={20}
        max={150}
        step={5}
        value={teams}
        onChange={(e) => setTeams(Number(e.target.value))}
        aria-label="Checked-in teams"
        className="mt-4 w-full accent-[hsl(var(--primary))]"
      />
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>20 (min.)</span>
        <span>{teams >= 100 ? 'Cap of 20 reached' : '20% of checked-in'}</span>
        <span>150</span>
      </div>
    </div>
  );
}

function ControlPanel({ phase }: { phase: HAPhase }) {
  const milestone = currentMilestone(phase);
  const nav = [
    { icon: LayoutGrid, label: 'Overview', active: true },
    { icon: Users, label: 'Campus rounds' },
    { icon: CalendarRange, label: 'Key dates' },
    { icon: Trophy, label: 'Grand Finale' },
    { icon: BookOpen, label: 'Rule book' },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_40px_120px_-40px_rgba(0,0,0,0.55)] dark:bg-[hsl(0_0%_6%)] dark:shadow-[0_40px_120px_-30px_hsl(var(--primary)/0.35)]">
      {/* Window chrome */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="mx-auto flex max-w-xs flex-1 items-center justify-center rounded-md border border-border bg-background/70 px-3 py-1 text-[11px] text-muted-foreground">
          igniteroom.in/hackarena-2027
        </div>
        <div className="w-12" />
      </div>

      <div className="grid md:grid-cols-[190px_1fr]">
        {/* Sidebar */}
        <aside className="hidden border-r border-border p-4 md:block">
          <div className="flex items-center gap-2">
            <img src={igniteLogo} alt="" className="h-5 w-auto" />
            <span className="text-[13px] font-semibold tracking-tight">HackArena</span>
          </div>
          <nav className="mt-6 space-y-0.5" aria-hidden>
            {nav.map((n) => (
              <div key={n.label} className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] ${n.active ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground'}`}>
                <n.icon className="h-3.5 w-3.5" />
                {n.label}
              </div>
            ))}
          </nav>
          <div className="mt-8 rounded-lg border border-dashed border-border p-3">
            <div className="text-[11px] font-medium text-foreground">Campus Edition</div>
            <div className="mt-1 text-[10px] leading-relaxed text-muted-foreground">Idea pitch → 5-day prototype → 36-hour finale.</div>
          </div>
        </aside>

        {/* Main */}
        <div className="space-y-3 p-3 sm:p-4 text-left">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-background/60 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                </span>
                {milestone ? milestone.label : 'HackArena 2027'}
              </div>
              <div className="mt-2.5">{milestone ? <MiniCountdown target={milestone.target} /> : <span className="text-lg font-semibold">See you next season</span>}</div>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-primary/30 bg-primary/[0.06] p-4">
              <div className="text-[11px] font-medium text-muted-foreground">Cash prize pool</div>
              <div className="mt-2 text-[1.75rem] font-semibold leading-none tracking-tight text-primary">{HA.prizePool}</div>
              <Trophy aria-hidden className="absolute -bottom-3 -right-2 h-16 w-16 text-primary/10" />
            </div>
            <div className="rounded-xl border border-border bg-background/60 p-4">
              <div className="text-[11px] font-medium text-muted-foreground">Grand Finale</div>
              <div className="mt-2 text-[1.35rem] font-semibold leading-none tracking-tight text-foreground">{HA.finaleHours} hours</div>
              <div className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground"><Flag className="h-3 w-3" /> {HA.finaleCity} · 19–20 June</div>
            </div>
          </div>
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
            <SeasonTimeline />
            <ShortlistCalc />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Hero ───────────────────────────────────────────────────────────────────

export default function Hero({ phase, titleSponsor }: { phase: HAPhase; titleSponsor?: Sponsor }) {
  const goTo = useSectionNav();
  const applyFirst = phase === 'pre' || phase === 'open';
  const pill = PHASE_PILL[phase];

  return (
    <section id="top" className="relative overflow-hidden pt-32 md:pt-40">
      <GridGlow />
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <motion.button
          {...rise(0)}
          onClick={() => goTo('dates')}
          className="group inline-flex max-w-full items-center gap-2.5 rounded-full border border-border bg-card/70 py-1 pl-1 pr-3 text-xs sm:text-sm text-muted-foreground backdrop-blur transition-colors hover:border-foreground/20"
        >
          <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">{pill.tag}</span>
          <span className="truncate">{pill.text}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </motion.button>

        <motion.h1 {...rise(0.08)} className="mt-7 max-w-4xl font-heading text-[2.75rem] sm:text-6xl lg:text-[5rem] font-semibold leading-[1.02] text-foreground">
          <span className="sr-only">{HA.name}: </span>
          Your campus is the <span className="text-primary">starting line.</span>
        </motion.h1>

        <motion.p {...rise(0.16)} className="mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
          HackArena 2027 is Ignite Room&apos;s national campus hackathon. Pitch your idea at your college, build a prototype in five
          days, and compete for {HA.prizePool} at a {HA.finaleHours}-hour Grand Finale in {HA.finaleCity}.
        </motion.p>

        <motion.div {...rise(0.24)} className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          {applyFirst ? (
            <>
              <PrimaryButton to={`${HA_BASE}/apply`} onClick={() => track('ha_apply_click', { where: 'hero' })}>Apply as a college</PrimaryButton>
              <GhostButton onClick={() => goTo('campuses')}>Find your campus <ChevronDown className="h-4 w-4" /></GhostButton>
            </>
          ) : (
            <>
              <PrimaryButton onClick={() => goTo('campuses')}>Find your campus</PrimaryButton>
              <GhostButton onClick={() => goTo('how-it-works')}>How it works <ChevronDown className="h-4 w-4" /></GhostButton>
            </>
          )}
        </motion.div>

        {titleSponsor && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <span className="text-xs text-muted-foreground">Presented by</span>
            {titleSponsor.logoUrl ? (
              <SponsorLogo src={titleSponsor.logoUrl} alt={titleSponsor.name} className="h-8 w-auto max-w-[160px]" />
            ) : (
              <span className="font-semibold text-foreground">{titleSponsor.name}</span>
            )}
          </div>
        )}

        {/* Product-style graphic */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
          className="relative mt-16 w-full max-w-5xl"
        >
          <div aria-hidden className="absolute -inset-x-10 -top-10 bottom-1/3 rounded-[48px] bg-primary/15 blur-3xl dark:bg-primary/20" />
          <div className="relative">
            <ControlPanel phase={phase} />
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background" />
        </motion.div>
      </div>
    </section>
  );
}

// ── Partner logo strip ─────────────────────────────────────────────────────

const PARTNERS = [
  { name: 'GitHub', logo: 'github.png' },
  { name: 'Google Developer Groups', logo: 'gdg.png' },
  { name: 'GeeksforGeeks', logo: 'gfg.png' },
  { name: 'MLH', logo: 'mlh.png' },
  { name: 'Devfolio', logo: 'dev.png' },
  { name: 'Daytona', logo: 'daytona.png' },
  { name: 'v0 by Vercel', logo: 'v0vercel.png' },
  { name: 'Physics Wallah', logo: 'pw.png' },
  { name: 'Trae AI', logo: 'traeai.png' },
  { name: "Master's Union", logo: 'mastersunion.png' },
];

/** Logo marquee of partners Ignite Room already lists on the main site. */
export function LogoStrip() {
  const row = [...PARTNERS, ...PARTNERS];
  return (
    <section aria-label="Ignite Room partners" className="relative py-12">
      <p className="text-center text-sm text-muted-foreground">Ignite Room events have been backed by teams like</p>
      <div
        className="relative mt-8 overflow-hidden"
        style={{ maskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)' }}
      >
        <div className="ha-marquee-slow flex w-max items-center">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-14 pr-14">
              {row.map((p, i) => (
                <img
                  key={`${k}-${i}`}
                  src={`/partners/${p.logo}`}
                  alt={k === 0 && i < PARTNERS.length ? p.name : ''}
                  loading="lazy"
                  className="h-8 w-auto max-w-[120px] object-contain brightness-0 opacity-50 transition-opacity hover:opacity-90 dark:invert"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Two crossing marquee bands. */
export function HypeBand() {
  const a = ['idea → prototype → bangalore', '36 hours', '₹1.5 lakh cash', 'open innovation', '50 campuses', 'teams of 2–5', 'no prototype needed (yet)'];
  const b = ['campus edition', 'apply 25 nov – 5 jan', 'rounds 10 feb – 25 apr', 'finale 19–20 june', 'hackarena 2027'];
  return (
    <section aria-hidden className="relative h-[130px] sm:h-[150px] overflow-hidden">
      <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 rotate-[2deg] bg-foreground py-2.5">
        <Marquee reverse items={b} itemClassName="font-mono text-xs sm:text-sm font-medium uppercase tracking-[0.14em] text-background" />
      </div>
      <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 -rotate-[2deg] bg-primary py-3">
        <Marquee items={a} itemClassName="font-heading text-lg sm:text-2xl font-semibold lowercase tracking-tight text-primary-foreground" />
      </div>
    </section>
  );
}
