import { Check, Clock, Code2, IndianRupee, Lock, MapPin, Megaphone, MapPinned, Handshake, Trophy, Feather } from 'lucide-react';
import { track } from '@vercel/analytics';
import RevealOnScroll from '@/components/design-system/RevealOnScroll';
import indiaMapDark from '@/assets/figma/india-map-dark.png';
import indiaMapLight from '@/assets/figma/india-map-light.png';
import vidhanaSoudha from '@/assets/figma/cities/bangalore.png';
import { HA, HA_BASE, HAPhase } from '../config';
import { COLLEGE_DUTIES, KEY_DATES, STAGES, WHY_HOST } from '../content';
import { GhostButton, PrimaryButton, Section, SectionHeading, SponsorLogo } from '../components/bits';
import type { Sponsor } from '../api';

// ── Small UI illustrations for the three stages ────────────────────────────

function Bar({ w, className = '' }: { w: string; className?: string }) {
  return <span className={`block h-2 rounded-full bg-foreground/10 ${className}`} style={{ width: w }} />;
}

function PitchGraphic() {
  const rows = ['76%', '58%', '68%', '50%'];
  return (
    <div className="w-full max-w-[260px] rounded-xl border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-foreground">Pitch day · check-in</span>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">min. 20 teams</span>
      </div>
      <div className="mt-3 space-y-2">
        {rows.map((w, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className={`flex h-4 w-4 items-center justify-center rounded-full ${i < 3 ? 'bg-emerald-500 text-white' : 'border border-border'}`}>
              {i < 3 && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </span>
            <Bar w={w} />
          </div>
        ))}
      </div>
    </div>
  );
}

function BuildGraphic() {
  return (
    <div className="w-full max-w-[260px] rounded-xl border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-foreground">Prototype window</span>
        <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((d) => (
          <div key={d} className={`rounded-md border px-1 py-1.5 text-center ${d <= 3 ? 'border-primary/40 bg-primary/10' : 'border-border'}`}>
            <div className="text-[9px] text-muted-foreground">Day</div>
            <div className={`text-xs font-semibold ${d <= 3 ? 'text-primary' : 'text-foreground'}`}>{d}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1.5 rounded-md bg-foreground/[0.04] p-2 font-mono text-[9px] leading-relaxed text-muted-foreground">
        <div><span className="text-primary">const</span> idea = pitch.shortlisted();</div>
        <div><span className="text-primary">await</span> build(idea, {'{'} days: 5 {'}'});</div>
      </div>
    </div>
  );
}

function FinaleGraphic() {
  return (
    <div className="relative w-full max-w-[260px]">
      <img src={vidhanaSoudha} alt="" aria-hidden className="mx-auto h-28 w-auto opacity-80 dark:invert" />
      <div className="absolute -left-1 top-1 rounded-lg border border-border bg-card px-2.5 py-1.5 shadow-sm">
        <div className="text-[9px] text-muted-foreground">Finale clock</div>
        <div className="font-mono text-xs font-semibold tabular-nums text-foreground">36:00:00</div>
      </div>
      <div className="absolute -right-1 bottom-0 rounded-lg border border-primary/30 bg-card px-2.5 py-1.5 shadow-sm">
        <div className="text-[9px] text-muted-foreground">Prize pool</div>
        <div className="text-xs font-semibold text-primary">{HA.prizePool}</div>
      </div>
    </div>
  );
}

const STAGE_GRAPHICS = [PitchGraphic, BuildGraphic, FinaleGraphic];

// ── How it works ───────────────────────────────────────────────────────────

export function HowItWorks() {
  return (
    <Section id="how-it-works">
      <SectionHeading
        n="01"
        eyebrow="How it works"
        title={<>Three stages, from your campus <span className="text-primary">to Bangalore.</span></>}
        lead="Every team starts at their own college. The best ideas get built, and the best builds go to the Grand Finale."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {STAGES.map((s, i) => {
          const Graphic = STAGE_GRAPHICS[i];
          return (
            <RevealOnScroll key={s.n} delay={i * 0.1} className="h-full">
              <div className="ha-card group flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-primary/40">
                <div className="ha-dots relative flex h-56 items-center justify-center border-b border-border/70 bg-secondary/40 px-6 pb-6 pt-12 dark:bg-white/[0.02]">
                  <span className="absolute left-4 top-4 rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground">Stage {s.n}</span>
                  <div className="transition-transform duration-500 group-hover:scale-[1.03]">
                    <Graphic />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-heading text-xl font-semibold tracking-tight">{s.title}</h3>
                  <p className="mt-1 text-sm font-medium text-primary">{s.when}</p>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                  <p className="mt-auto pt-4 text-sm text-foreground/85 leading-relaxed">
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-primary" />
                    {s.detail}
                  </p>
                </div>
              </div>
            </RevealOnScroll>
          );
        })}
      </div>
    </Section>
  );
}

// ── Key dates ──────────────────────────────────────────────────────────────

export function KeyDates() {
  return (
    <Section id="dates" band>
      <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="lg:sticky lg:top-28 h-fit">
          <SectionHeading
            n="03"
            eyebrow="Key dates"
            title={<>Mark the <span className="text-primary">calendar.</span></>}
            lead="All dates are in IST. Each college picks its own campus round date between 10 February and 25 April 2027."
          />
        </div>
        <ol className="ha-card divide-y divide-border/70 overflow-hidden rounded-2xl">
          {KEY_DATES.map((d, i) => (
            <RevealOnScroll key={d.title} delay={i * 0.05}>
              <li className="grid gap-1 px-6 py-5 transition-colors hover:bg-primary/[0.03] sm:grid-cols-[170px_1fr] sm:gap-6">
                <div className="flex items-center gap-2.5 text-sm font-medium text-primary">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[10px]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="sm:hidden">{d.date}</span>
                  <span className="hidden sm:inline text-[13px] leading-snug">{d.date}</span>
                </div>
                <div>
                  <div className="font-heading text-base font-semibold text-foreground">{d.title}</div>
                  <div className="mt-0.5 text-sm text-muted-foreground">{d.body}</div>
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

const TOPICS = ['HealthTech', 'Climate', 'EdTech', 'FinTech', 'Campus life', 'Accessibility', 'AgriTech', 'Mobility', 'Civic tech', 'Your idea'];

export function Theme({ trackSponsors }: { trackSponsors: Sponsor[] }) {
  const slots = trackSponsors.length > 0 ? trackSponsors : null;
  return (
    <Section id="theme">
      <SectionHeading n="04" eyebrow="Theme" title={<>Open <span className="text-primary">Innovation.</span></>} lead="Pitch an idea on any problem you care about. Sponsored tracks add focused challenges on top." />
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <RevealOnScroll className="ha-card relative overflow-hidden rounded-2xl p-8 md:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">Main theme</span>
          <h3 className="mt-5 font-heading text-3xl md:text-4xl font-semibold tracking-tight">Any problem. Your idea.</h3>
          <p className="mt-4 max-w-md text-muted-foreground leading-relaxed">
            If it matters to you and you can explain why, it fits. No fixed problem statements at the campus round.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {TOPICS.map((t, i) => (
              <span
                key={t}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  i === TOPICS.length - 1 ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background/60 text-foreground/80 hover:border-primary/40'
                }`}
              >
                {t}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Examples only. Any domain is welcome.</p>
        </RevealOnScroll>
        <div className="grid gap-4 sm:grid-cols-2">
          {slots
            ? [
                ...slots.map((s) => (
                  <RevealOnScroll key={s.name} className="ha-card flex min-h-[150px] flex-col justify-between rounded-2xl p-6">
                    <span className="text-xs font-medium text-primary">Sponsored track</span>
                    <div>
                      <div className="mt-3 font-heading text-lg font-semibold leading-snug">{s.trackName || 'Track'}</div>
                      <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                        by {s.logoUrl ? <SponsorLogo src={s.logoUrl} alt={s.name} className="h-5 w-auto max-w-[110px]" /> : <span className="text-foreground">{s.name}</span>}
                      </div>
                    </div>
                  </RevealOnScroll>
                )),
                <div key="more" className="flex min-h-[150px] flex-col justify-between rounded-2xl border border-dashed border-border p-6">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <div className="font-heading text-base font-semibold text-foreground/80">More tracks announcing soon</div>
                </div>,
              ]
            : [1, 2, 3, 4].map((i) => (
                <div key={i} className="flex min-h-[150px] flex-col justify-between rounded-2xl border border-dashed border-border bg-card/40 p-6">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background"><Lock className="h-3.5 w-3.5 text-muted-foreground" /></span>
                  <div>
                    <div className="text-xs text-muted-foreground">Sponsored track {i}</div>
                    <div className="mt-1 font-heading text-base font-semibold text-foreground/80">Announcing soon</div>
                  </div>
                </div>
              ))}
        </div>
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
        n="05"
        eyebrow="For colleges"
        title={<>Host a campus round at <span className="text-primary">your college.</span></>}
        lead="For Deans, HODs, faculty and students. Anyone can apply after signing in; every round needs a Faculty SPOC and a Student Coordinator."
      />
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-2 auto-rows-fr">
          {WHY_HOST.map((w, i) => {
            const Icon = HOST_ICONS[i] ?? Megaphone;
            return (
              <RevealOnScroll key={w.title} delay={i * 0.05} className="h-full">
                <div className="ha-card group flex h-full flex-col rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_24px_50px_-28px_hsl(var(--primary)/0.5)]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-primary transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <h3 className="mt-5 font-heading text-base font-semibold leading-snug">{w.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{w.body}</p>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>
        <RevealOnScroll className="ha-card flex flex-col rounded-2xl p-6 md:p-8 transition-all duration-300 hover:border-primary/40 hover:shadow-[0_24px_50px_-28px_hsl(var(--primary)/0.5)]">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-xl font-semibold">What your college does</h3>
            <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">{COLLEGE_DUTIES.length} steps</span>
          </div>
          <ol className="mt-6 space-y-4">
            {COLLEGE_DUTIES.map((d, i) => (
              <li key={d} className="flex gap-3.5 text-sm text-foreground/90 leading-relaxed">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[11px] font-medium text-primary">{i + 1}</span>
                <span className="pt-0.5">{d}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-xl bg-secondary/70 px-4 py-3 text-sm text-muted-foreground dark:bg-white/[0.03]">
            Ignite Room does not fund campus rounds. They are simple idea-pitching events, hosted entirely by the college.
          </p>
          <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row">
            {canApply ? (
              <PrimaryButton to={`${HA_BASE}/apply`} onClick={() => track('ha_apply_click', { where: 'colleges' })}>Apply as a college</PrimaryButton>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border px-5 py-3 text-sm text-muted-foreground">Applications closed on 5 Jan 2027</span>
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
    { icon: MapPin, k: 'City', v: HA.finaleCity, sub: 'Venue announcing soon' },
    { icon: Clock, k: 'Format', v: `${HA.finaleHours} hours`, sub: 'Non-stop hackathon' },
    { icon: Trophy, k: 'Dates', v: '19–20 June', sub: '2027' },
    { icon: IndianRupee, k: 'Prize pool', v: HA.prizePool, sub: 'Cash' },
  ];
  return (
    <Section id="finale">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <SectionHeading
            n="06"
            eyebrow="Grand Finale"
            title={<>36 hours. <span className="text-primary">One stage.</span></>}
            lead="The teams selected by Ignite Room from campuses across India meet in Bangalore for a 36-hour hackathon."
          />
          <div className="grid grid-cols-2 gap-3">
            {facts.map((f, i) => (
              <RevealOnScroll key={f.k} delay={i * 0.06} className="h-full">
                <div className="ha-card group h-full rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_24px_50px_-28px_hsl(var(--primary)/0.5)]">
                  <f.icon className="h-[18px] w-[18px] text-primary" />
                  <div className="mt-4 text-xs text-muted-foreground">{f.k}</div>
                  <div className={`mt-0.5 font-heading text-xl sm:text-2xl font-semibold tracking-tight ${f.k === 'Prize pool' ? 'text-primary' : 'text-foreground'}`}>{f.v}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{f.sub}</div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
          {hasFinalists && (
            <div className="mt-8">
              <PrimaryButton to={`${HA_BASE}/finalists`}>See the finalists</PrimaryButton>
            </div>
          )}
        </div>

        {/* Map graphic: campuses across India → Bangalore */}
        <RevealOnScroll className="relative">
          <div className="ha-card relative overflow-hidden rounded-3xl p-3">
            <div className="relative">
              <img src={indiaMapLight} alt="" aria-hidden className="w-full rounded-2xl dark:hidden" />
              <img src={indiaMapDark} alt="" aria-hidden className="hidden w-full rounded-2xl dark:block" />
              {/* Bangalore pin */}
              <div className="absolute" style={{ left: '42.2%', top: '75.5%' }}>
                <span className="absolute -left-4 -top-4 h-8 w-8 animate-ping rounded-full bg-primary/40" />
                <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-background bg-primary" />
                <div className="absolute left-4 -top-12 whitespace-nowrap rounded-xl border border-border bg-card px-3 py-2 text-left shadow-lg">
                  <div className="text-[10px] text-muted-foreground">Grand Finale</div>
                  <div className="text-sm font-semibold text-foreground">Bangalore · 19–20 June</div>
                </div>
              </div>
            </div>
          </div>
          <img src={vidhanaSoudha} alt="" aria-hidden className="pointer-events-none absolute -bottom-10 -right-6 hidden h-28 w-auto opacity-25 dark:invert sm:block" />
        </RevealOnScroll>
      </div>
    </Section>
  );
}
