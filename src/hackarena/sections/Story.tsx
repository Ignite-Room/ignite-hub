import { Feather, Handshake, Lock, MapPinned, Trophy } from 'lucide-react';
import { track } from '@vercel/analytics';
import RevealOnScroll from '@/components/design-system/RevealOnScroll';
import indiaMapDark from '@/assets/figma/india-map-dark.png';
import indiaMapLight from '@/assets/figma/india-map-light.png';
import { HA, HA_BASE, HAPhase } from '../config';
import { COLLEGE_DUTIES, KEY_DATES, STAGES, WHY_HOST } from '../content';
import { GhostButton, PrimaryButton, Section, SectionHeading, SponsorLogo } from '../components/bits';
import type { Sponsor } from '../api';

// ── How it works ───────────────────────────────────────────────────────────

export function HowItWorks() {
  return (
    <Section id="how-it-works">
      <SectionHeading
        eyebrow="How it works"
        title={<>Three stages, from your campus <span className="text-primary">to Bangalore.</span></>}
        lead="Every team starts at their own college. The best ideas get built, and the best builds go to the Grand Finale."
      />
      <div className="grid gap-12 md:grid-cols-3 md:gap-10">
        {STAGES.map((s, i) => (
          <RevealOnScroll key={s.n} delay={i * 0.1}>
            <div className="group relative border-t border-border pt-8">
              <span aria-hidden className="absolute -top-px left-0 h-[2px] w-12 bg-primary transition-all duration-500 group-hover:w-24" />
              <div className="font-mono text-sm text-muted-foreground">{s.n}</div>
              <h3 className="mt-4 font-heading text-2xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-1.5 text-sm font-medium text-primary">{s.when}</p>
              <p className="mt-4 text-[15px] text-muted-foreground leading-relaxed">{s.body}</p>
              <p className="mt-4 text-[15px] text-foreground/85 leading-relaxed">{s.detail}</p>
            </div>
          </RevealOnScroll>
        ))}
      </div>
    </Section>
  );
}

// ── Key dates ──────────────────────────────────────────────────────────────

export function KeyDates() {
  return (
    <Section id="dates" band>
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-28 h-fit">
          <SectionHeading
            eyebrow="Key dates"
            title={<>Mark the <span className="text-primary">calendar.</span></>}
            lead="All dates are in IST. Each college picks its own campus round date between 10 February and 25 April 2027."
          />
        </div>
        <ol className="divide-y divide-border border-y border-border">
          {KEY_DATES.map((d, i) => (
            <RevealOnScroll key={d.title} delay={i * 0.05}>
              <li className="group grid gap-1 py-6 sm:grid-cols-[200px_1fr] sm:gap-8">
                <div className="text-sm font-medium text-primary">{d.date}</div>
                <div>
                  <div className="font-heading text-lg font-semibold text-foreground transition-colors">{d.title}</div>
                  <div className="mt-1 text-[15px] text-muted-foreground">{d.body}</div>
                </div>
              </li>
            </RevealOnScroll>
          ))}
        </ol>
      </div>
    </Section>
  );
}

// ── Theme ──────────────────────────────────────────────────────────────────

const TOPICS = ['HealthTech', 'Climate', 'EdTech', 'FinTech', 'Campus life', 'Accessibility', 'AgriTech', 'Mobility', 'Civic tech'];

export function Theme({ trackSponsors }: { trackSponsors: Sponsor[] }) {
  return (
    <Section id="theme">
      <div className="grid gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div>
          <SectionHeading eyebrow="Theme" title={<>Open <span className="text-primary">Innovation.</span></>} lead="Pitch an idea on any problem you care about. If it matters to you and you can explain why, it fits. There are no fixed problem statements at the campus round." />
          <RevealOnScroll>
            <div className="flex flex-wrap gap-x-2 gap-y-2.5">
              {TOPICS.map((t) => (
                <span key={t} className="rounded-full bg-secondary px-3.5 py-1.5 text-sm text-foreground/80 dark:bg-white/[0.06]">{t}</span>
              ))}
              <span className="rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground">Your idea</span>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Examples only. Any domain is welcome.</p>
          </RevealOnScroll>
        </div>

        <RevealOnScroll className="lg:pt-10">
          <h3 className="font-heading text-lg font-semibold">Sponsored tracks</h3>
          <p className="mt-1 text-sm text-muted-foreground">Focused challenges on top of the main theme.</p>
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {trackSponsors.length > 0
              ? trackSponsors.map((s, i) => (
                  <li key={s.name} className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                      <span className="font-medium">{s.trackName || 'Track'}</span>
                    </div>
                    {s.logoUrl ? <SponsorLogo src={s.logoUrl} alt={s.name} className="h-5 w-auto max-w-[110px]" /> : <span className="text-sm text-muted-foreground">{s.name}</span>}
                  </li>
                ))
              : [1, 2, 3, 4].map((i) => (
                  <li key={i} className="flex items-center justify-between gap-4 py-4 text-muted-foreground">
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs">{String(i).padStart(2, '0')}</span>
                      <span>Announcing soon</span>
                    </div>
                    <Lock className="h-4 w-4" />
                  </li>
                ))}
          </ul>
        </RevealOnScroll>
      </div>
    </Section>
  );
}

// ── For colleges ───────────────────────────────────────────────────────────

const HOST_ICONS = [Trophy, Feather, MapPinned, Handshake];

export function ForColleges({ phase }: { phase: HAPhase }) {
  const canApply = phase === 'pre' || phase === 'open';
  return (
    <Section id="colleges" band>
      <SectionHeading
        eyebrow="For colleges"
        title={<>Host a campus round at <span className="text-primary">your college.</span></>}
        lead="For Deans, HODs and faculty coordinators. A Faculty SPOC applies together with a Student Coordinator."
      />

      {/* Why host: open feature columns */}
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {WHY_HOST.map((w, i) => {
          const Icon = HOST_ICONS[i] ?? Trophy;
          return (
            <RevealOnScroll key={w.title} delay={i * 0.06}>
              <div className="group">
                <Icon className="h-6 w-6 text-primary transition-transform duration-300 group-hover:-translate-y-1" strokeWidth={1.75} />
                <h3 className="mt-5 font-heading text-[17px] font-semibold leading-snug">{w.title}</h3>
                <p className="mt-2 text-[15px] text-muted-foreground leading-relaxed">{w.body}</p>
              </div>
            </RevealOnScroll>
          );
        })}
      </div>

      {/* What the college does + CTA */}
      <div className="mt-20 grid gap-12 border-t border-border pt-14 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <RevealOnScroll>
          <h3 className="font-heading text-2xl font-semibold tracking-tight">What your college does</h3>
          <ol className="mt-6 divide-y divide-border border-y border-border">
            {COLLEGE_DUTIES.map((d, i) => (
              <li key={d} className="flex gap-5 py-4 text-[15px] text-foreground/90">
                <span className="w-6 shrink-0 font-mono text-sm text-primary">{String(i + 1).padStart(2, '0')}</span>
                {d}
              </li>
            ))}
          </ol>
        </RevealOnScroll>
        <RevealOnScroll className="lg:pt-14">
          <p className="text-lg text-foreground leading-relaxed">
            The campus round is a simple idea-pitching event, hosted entirely by the college. Ignite Room does not fund campus rounds.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {canApply ? (
              <PrimaryButton to={`${HA_BASE}/apply`} onClick={() => track('ha_apply_click', { where: 'colleges' })}>Apply as a college</PrimaryButton>
            ) : (
              <span className="text-sm text-muted-foreground">Applications closed on 5 Jan 2027.</span>
            )}
            <GhostButton to={`${HA_BASE}/rules`}>Read the rule book</GhostButton>
          </div>
        </RevealOnScroll>
      </div>
    </Section>
  );
}

// ── Grand Finale ───────────────────────────────────────────────────────────

export function Finale({ hasFinalists }: { hasFinalists: boolean }) {
  const facts = [
    { k: 'City', v: HA.finaleCity, sub: 'Venue announcing soon' },
    { k: 'Format', v: `${HA.finaleHours} hours`, sub: 'Non-stop hackathon' },
    { k: 'Dates', v: '19–20 June 2027', sub: 'Accommodation provided on the finale dates' },
    { k: 'Prize pool', v: HA.prizePool, sub: 'Cash', accent: true },
  ];
  return (
    <Section id="finale">
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="Grand Finale"
            title={<>36 hours. <span className="text-primary">One stage.</span></>}
            lead="The teams selected by Ignite Room from campuses across India meet in Bangalore for a 36-hour hackathon."
          />
          <dl className="divide-y divide-border border-y border-border">
            {facts.map((f) => (
              <div key={f.k} className="grid grid-cols-[110px_1fr] gap-4 py-4">
                <dt className="pt-0.5 text-sm text-muted-foreground">{f.k}</dt>
                <dd>
                  <div className={`font-heading text-lg font-semibold ${f.accent ? 'text-primary' : 'text-foreground'}`}>{f.v}</div>
                  <div className="text-sm text-muted-foreground">{f.sub}</div>
                </dd>
              </div>
            ))}
          </dl>
          {hasFinalists && (
            <div className="mt-8">
              <PrimaryButton to={`${HA_BASE}/finalists`}>See the finalists</PrimaryButton>
            </div>
          )}
        </div>

        <RevealOnScroll className="relative">
          <img src={indiaMapLight} alt="Map of India with Bangalore marked" className="w-full dark:hidden" />
          <img src={indiaMapDark} alt="Map of India with Bangalore marked" className="hidden w-full rounded-3xl dark:block" />
          <div className="absolute" style={{ left: '42.2%', top: '75.5%' }}>
            <span className="absolute -left-4 -top-4 h-8 w-8 animate-ping rounded-full bg-primary/40" />
            <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-background bg-primary" />
            <div className="absolute left-4 -top-12 whitespace-nowrap rounded-lg bg-foreground px-3 py-1.5 text-left text-background shadow-lg">
              <div className="text-[10px] opacity-70">Grand Finale</div>
              <div className="text-sm font-semibold">Bangalore · 19–20 June</div>
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </Section>
  );
}
