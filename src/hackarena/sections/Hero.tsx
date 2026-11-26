import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Trophy } from 'lucide-react';
import { track } from '@vercel/analytics';
import { HA, HA_BASE, HAPhase, currentMilestone } from '../config';
import { GhostButton, GridGlow, Marquee, PrimaryButton, SponsorLogo, useNow } from '../components/bits';
import { useSectionNav } from '../components/HALayout';
import type { Sponsor } from '../api';

/** Top pill: a short status tag + one line of context (like the main Ignite Room hero). */
const PHASE_PILL: Record<HAPhase, { tag: string; text: string }> = {
  pre: { tag: 'Soon', text: 'College applications open 25 Nov 2026' },
  open: { tag: 'Open', text: 'College applications · 25 Nov – 5 Jan' },
  closed: { tag: 'Next', text: 'Campus rounds start 10 Feb 2027' },
  rounds: { tag: 'Live', text: 'Campus rounds across India · 10 Feb – 25 Apr' },
  finale: { tag: 'Live', text: 'Grand Finale · 19–20 June · Bangalore' },
  done: { tag: 'Done', text: 'Thank you for a great season' },
};

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] as const },
});

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, '0');
}

/** Compact, centred countdown: one card, four segments. */
function CompactTimer({ target, label }: { target: Date; label: string }) {
  const now = useNow();
  const s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const cells: [string, string][] = [
    [pad(Math.floor(s / 86400)), 'days'],
    [pad(Math.floor((s % 86400) / 3600)), 'hrs'],
    [pad(Math.floor((s % 3600) / 60)), 'min'],
    [pad(s % 60), 'sec'],
  ];
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-2xl border border-primary/30 bg-card/70 px-5 py-4 backdrop-blur-xl shadow-[0_20px_60px_-30px_hsl(var(--primary)/0.6)]">
      <div className="flex items-center justify-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-primary">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
        </span>
        {label}
      </div>
      <div className="mt-3 flex items-start justify-center gap-1.5 sm:gap-2.5" role="timer" aria-live="off">
        {cells.map(([v, l], i) => (
          <div key={l} className="flex items-start gap-1.5 sm:gap-2.5">
            <div className="w-14 sm:w-16 text-center">
              <div className="rounded-xl border border-primary/25 bg-primary/[0.08] py-1.5 font-heading text-2xl sm:text-3xl font-extrabold tabular-nums text-gradient">{v}</div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{l}</div>
            </div>
            {i < cells.length - 1 && <span className="pt-2 font-heading text-xl font-bold text-primary/50">:</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Hero({ phase, titleSponsor }: { phase: HAPhase; titleSponsor?: Sponsor }) {
  const goTo = useSectionNav();
  const milestone = currentMilestone(phase);
  const applyFirst = phase === 'pre' || phase === 'open';
  const pill = PHASE_PILL[phase];

  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-14 md:pt-32 md:pb-16">
      <GridGlow />
      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        {/* Pill line */}
        <motion.div
          {...rise(0)}
          className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-border bg-card/60 py-1 pl-1 pr-4 text-xs sm:text-sm text-muted-foreground backdrop-blur"
        >
          <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-primary-foreground">{pill.tag}</span>
          <span className="truncate">{pill.text}</span>
        </motion.div>

        {/* Title */}
        <motion.h1 {...rise(0.08)} className="mt-6 font-heading font-extrabold leading-[0.9] tracking-[-0.045em]">
          <span className="sr-only">{HA.name} · {HA.edition}</span>
          <span aria-hidden className="block text-[3.6rem] sm:text-8xl lg:text-[7.25rem] text-foreground">HackArena</span>
          <span aria-hidden className="mt-1 block text-[2.4rem] sm:text-6xl lg:text-[4.5rem]">
            <span className="text-foreground">2027</span> <span className="text-gradient">Edition</span>
          </span>
        </motion.h1>

        <motion.p {...rise(0.16)} className="mt-4 font-mono text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
          Campus Edition · by Ignite Room
        </motion.p>

        <motion.p {...rise(0.22)} className="mt-5 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
          A national hackathon that starts on your campus. Colleges across India host an idea-pitching round, shortlisted teams
          build a prototype, and the best meet for {HA.finaleHours} hours in {HA.finaleCity}.
        </motion.p>

        {/* CTAs */}
        <motion.div {...rise(0.3)} className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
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

        {/* Prize highlight */}
        <motion.div {...rise(0.4)} className="relative mt-10 w-full max-w-[540px]">
          <div aria-hidden className="absolute inset-x-10 -inset-y-3 rounded-full bg-primary/25 blur-3xl" />
          <div className="relative flex flex-col items-center gap-4 rounded-3xl border border-primary/40 bg-card/80 px-6 py-4 backdrop-blur-xl shadow-[0_24px_70px_-28px_hsl(var(--primary)/0.7)] sm:flex-row sm:gap-6 sm:px-7">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-[hsl(15_95%_55%)] text-primary-foreground shadow-[0_10px_30px_-10px_hsl(var(--primary)/0.9)]">
              <Trophy className="h-7 w-7" />
            </span>
            <div className="text-center sm:text-left">
              <div className="whitespace-nowrap font-heading text-[2.6rem] sm:text-5xl font-extrabold leading-none tracking-tight text-gradient">₹1.5 Lakh</div>
              <div className="mt-1.5 text-sm font-semibold text-foreground">Cash prize pool</div>
            </div>
            <div className="hidden h-14 w-px bg-border sm:block" />
            <div className="text-center sm:ml-auto sm:text-left">
              <div className="font-heading text-2xl font-extrabold text-foreground">{HA.finaleHours}H</div>
              <div className="whitespace-nowrap text-xs text-muted-foreground">Grand Finale · {HA.finaleCity}</div>
              <div className="whitespace-nowrap text-xs text-muted-foreground">19–20 June 2027</div>
            </div>
          </div>
        </motion.div>

        {/* Compact timer */}
        <motion.div {...rise(0.5)} className="mt-5 w-full">
          {milestone ? (
            <CompactTimer target={milestone.target} label={milestone.label} />
          ) : (
            <p className="font-heading text-lg font-bold">{pill.text}</p>
          )}
          <button
            onClick={() => goTo('dates')}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            All key dates <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </motion.div>

        {titleSponsor && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Presented by</span>
            {titleSponsor.logoUrl ? (
              <SponsorLogo src={titleSponsor.logoUrl} alt={titleSponsor.name} className="h-9 w-auto max-w-[180px]" />
            ) : (
              <span className="font-heading font-bold text-foreground">{titleSponsor.name}</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** Two crossing marquee bands under the hero. */
export function HypeBand() {
  const a = ['idea → prototype → bangalore', '36 hours', '₹1.5 lakh cash', 'open innovation', '50 campuses', 'teams of 2–5', 'no prototype needed (yet)'];
  const b = ['campus edition', 'apply 25 nov – 5 jan', 'rounds 10 feb – 25 apr', 'finale 19–20 june', 'hackarena 2027'];
  return (
    <section aria-hidden className="relative h-[140px] sm:h-[160px] overflow-hidden">
      <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 rotate-[2.5deg] bg-foreground py-2.5">
        <Marquee reverse items={b} itemClassName="font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-background" />
      </div>
      <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 -rotate-[2.5deg] bg-primary py-3 shadow-[0_20px_50px_-20px_hsl(var(--primary)/0.8)]">
        <Marquee items={a} itemClassName="font-heading text-lg sm:text-2xl font-extrabold lowercase tracking-tight text-primary-foreground" />
      </div>
    </section>
  );
}
