import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { track } from '@vercel/analytics';
import { INDIA } from '@/site/geo';
import { HA, HA_BASE, HAPhase, currentMilestone } from '../config';
import { Countdown, GhostButton, GridGlow, Marquee, PrimaryButton, SponsorLogo } from '../components/bits';
import { useSectionNav } from '../components/HALayout';
import type { Sponsor } from '../api';

/** Top pill: a short status tag + the event name and what's happening now. */
const PHASE_PILL: Record<HAPhase, { tag: string; text: string }> = {
  pre: { tag: 'Soon', text: 'HackArena 2027 · Applications open 25 Nov' },
  open: { tag: 'Open', text: 'HackArena 2027 · Campus round applications till 5 Jan' },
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

// Banner typography: a wide heavy sans for the wordmark and labels, the site's
// Fraunces serif for "2027" and "Pick your stack."
const WIDE = { fontFamily: '"Archivo", "Geist", system-ui, sans-serif', fontStretch: '125%' } as const;
const SERIF = { fontFamily: '"Fraunces", Georgia, serif' } as const;

function IndiaOutline({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${INDIA.w} ${INDIA.h}`} className={className} aria-hidden>
      <path d={INDIA.outline} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeWidth={1.2} strokeLinejoin="round" />
    </svg>
  );
}

/** The HackArena 2027 banner, built in code so it stays sharp and works in both themes. */
function Banner() {
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <p style={WIDE} className="text-[13px] font-extrabold uppercase tracking-[0.04em] text-foreground sm:text-lg">
        The <span className="text-primary">National Arena</span> is back
      </p>

      <div className="relative mt-5 border border-primary/45 px-4 pb-7 pt-6 sm:mt-7 sm:px-10 sm:pb-9 sm:pt-8">
        {/* corner ticks + terminal tag, as on the banner */}
        <span aria-hidden className="absolute -left-px -top-px h-3 w-3 border-l-2 border-t-2 border-primary" />
        <span aria-hidden className="absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-primary" />
        <span aria-hidden className="absolute right-3 top-2 hidden font-mono text-[11px] text-muted-foreground sm:block">
          <span className="text-emerald-600 dark:text-emerald-400">$</span> ./hackarena <span className="text-primary">--2027</span>
        </span>

        <div className="text-left">
          <span style={WIDE} className="text-base font-black uppercase text-primary sm:text-2xl">Build.</span>
        </div>
        <h1 className="relative">
          <span className="sr-only">{HA.name}</span>
          <span
            aria-hidden
            style={{ ...WIDE, textShadow: '0.05em 0.05em 0 hsl(var(--primary) / 0.35)' }}
            className="block whitespace-nowrap text-center text-[clamp(2rem,9.2vw,7rem)] font-black uppercase leading-[0.9] tracking-[-0.02em] text-foreground"
          >
            HackArena
          </span>
          <span
            aria-hidden
            style={SERIF}
            className="absolute -bottom-[0.62em] right-[-0.02em] text-[clamp(1.7rem,6.2vw,5rem)] font-light leading-none text-primary"
          >
            2027
          </span>
        </h1>
        <div className="mt-9 flex items-center justify-end gap-3 sm:mt-14">
          <span style={SERIF} className="text-sm uppercase tracking-[0.18em] text-foreground sm:text-2xl">
            Pick your <span className="text-primary">stack.</span>
          </span>
          <span aria-hidden className="flex gap-1.5">
            <i className="h-2 w-2 rounded-full bg-[#ff5f57] sm:h-2.5 sm:w-2.5" />
            <i className="h-2 w-2 rounded-full bg-[#febc2e] sm:h-2.5 sm:w-2.5" />
            <i className="h-2 w-2 rounded-full bg-[#28c840] sm:h-2.5 sm:w-2.5" />
          </span>
        </div>
      </div>

      <p style={WIDE} className="mt-7 text-[12px] font-extrabold uppercase tracking-[0.04em] text-foreground sm:text-base">
        Three stages, from your campus to <span className="text-primary">Bangalore</span>
      </p>

      <div className="mx-auto mt-5 grid max-w-xl grid-cols-2 border border-primary/40 bg-background/40 backdrop-blur">
        <div className="px-3 py-4 sm:py-5">
          <div style={WIDE} className="text-xl font-black leading-none text-foreground sm:text-3xl">19–20 June</div>
          <div className="mt-2 text-xs font-semibold text-muted-foreground sm:text-sm">Bangalore 2027</div>
        </div>
        <div className="border-l-2 border-primary/70 px-3 py-4 sm:py-5">
          <div style={WIDE} className="text-xl font-black leading-none text-foreground sm:text-3xl">{HA.prizePool}</div>
          <div className="mt-2 text-xs font-semibold text-muted-foreground sm:text-sm">Cash Prize Pool</div>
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
  const milestone = currentMilestone(phase);

  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-6 md:pt-36">
      <GridGlow />
      <IndiaOutline className="pointer-events-none absolute -right-24 top-24 hidden h-[640px] w-auto text-primary/25 dark:text-primary/30 lg:block" />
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

        <motion.div {...rise(0.08)} className="mt-9 w-full">
          <Banner />
        </motion.div>

        <motion.p {...rise(0.16)} className="mt-9 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Ignite Room&apos;s national campus hackathon. Pitch your idea at your college, build a prototype in five days, and compete at a{' '}
          {HA.finaleHours}-hour Grand Finale in {HA.finaleCity}.
        </motion.p>

        {milestone && (
          <motion.div {...rise(0.22)} className="mt-8 w-full max-w-md text-left">
            <Countdown target={milestone.target} label={milestone.label} />
          </motion.div>
        )}

        <motion.div {...rise(0.28)} className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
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
