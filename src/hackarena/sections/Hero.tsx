import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { track } from '@vercel/analytics';
import { HA, HA_BASE, HAPhase, currentMilestone } from '../config';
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
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] as const },
});

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, '0');
}

/** Inline countdown: 39d 23h 26m 04s. */
function InlineTimer({ target }: { target: Date }) {
  const now = useNow();
  const s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const cells: [string, string][] = [
    [pad(Math.floor(s / 86400)), 'd'],
    [pad(Math.floor((s % 86400) / 3600)), 'h'],
    [pad(Math.floor((s % 3600) / 60)), 'm'],
    [pad(s % 60), 's'],
  ];
  return (
    <div className="flex items-baseline justify-center gap-2.5 sm:justify-start" role="timer" aria-live="off">
      {cells.map(([v, u]) => (
        <span key={u} className="flex items-baseline gap-0.5">
          <span className="font-heading text-[1.65rem] font-extrabold leading-none tabular-nums text-foreground">{v}</span>
          <span className="text-sm font-semibold text-muted-foreground">{u}</span>
        </span>
      ))}
    </div>
  );
}

export default function Hero({ phase, titleSponsor }: { phase: HAPhase; titleSponsor?: Sponsor }) {
  const goTo = useSectionNav();
  const milestone = currentMilestone(phase);
  const applyFirst = phase === 'pre' || phase === 'open';
  const pill = PHASE_PILL[phase];

  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-16 md:pt-40 md:pb-20">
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

        {/* Tagline */}
        <motion.h1
          {...rise(0.08)}
          className="mt-7 font-heading text-[2.9rem] sm:text-7xl lg:text-[5.5rem] font-extrabold leading-[1.02] tracking-[-0.04em] text-foreground"
        >
          <span className="sr-only">{HA.name}: </span>
          Your campus is the{' '}
          <br className="hidden sm:block" />
          <em className="font-serif italic font-normal text-gradient pr-2">starting line.</em>
        </motion.h1>

        <motion.p {...rise(0.18)} className="mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
          HackArena 2027 is Ignite Room&apos;s national campus hackathon. Pitch your idea at your college, build a prototype in
          five days, and compete at a {HA.finaleHours}-hour Grand Finale in {HA.finaleCity}.
        </motion.p>

        {/* CTAs */}
        <motion.div {...rise(0.26)} className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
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

        {/* Key facts bar: prize · finale · countdown */}
        <motion.div {...rise(0.36)} className="mt-14 w-full max-w-3xl">
          <div className="grid divide-y divide-border/80 overflow-hidden rounded-2xl border border-border/80 bg-card/70 text-center shadow-[0_24px_60px_-36px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:grid-cols-[1.05fr_0.95fr_1.3fr] sm:divide-x sm:divide-y-0 sm:text-left">
            <div className="relative px-6 py-5">
              <span aria-hidden className="absolute inset-x-6 top-0 h-[2px] rounded-b bg-gradient-to-r from-primary to-[hsl(15_95%_55%)]" />
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Cash prize pool</div>
              <div className="mt-1.5 font-heading text-[2.1rem] font-extrabold leading-none tracking-tight text-gradient">{HA.prizePool}</div>
            </div>
            <div className="px-6 py-5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Grand Finale</div>
              <div className="mt-1.5 font-heading text-[1.65rem] font-extrabold leading-none text-foreground">{HA.finaleHours} hours</div>
              <div className="mt-1.5 text-xs text-muted-foreground">{HA.finaleCity} · 19–20 June 2027</div>
            </div>
            <div className="px-6 py-5">
              <div className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary sm:justify-start">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                </span>
                {milestone ? milestone.label : 'HackArena 2027'}
              </div>
              <div className="mt-1.5">
                {milestone ? <InlineTimer target={milestone.target} /> : <span className="font-heading text-lg font-bold">{pill.text}</span>}
              </div>
            </div>
          </div>
          <button
            onClick={() => goTo('dates')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            See all key dates <ArrowRight className="h-3.5 w-3.5" />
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
