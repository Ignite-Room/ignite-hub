import RevealOnScroll from '@/components/design-system/RevealOnScroll';
import { HA } from '../config';
import type { HAData } from '../api';

/**
 * Brief: "50 campuses · 3 stages · 36-hour finale · ₹1.5 Lakh. Swap in live counts
 * once colleges are approved." The first cell switches to the real approved count
 * as soon as the sheet reports one.
 */
export default function StatStrip({ stats }: { stats?: HAData['stats'] }) {
  const approved = stats?.approvedColleges ?? 0;
  const live = stats?.liveRounds ?? 0;

  const items = [
    approved > 0
      ? { value: String(approved), label: approved === 1 ? 'College approved' : 'Colleges approved', sub: live > 0 ? `${live} campus round${live === 1 ? '' : 's'} live` : `of ${HA.campusTarget} campuses` }
      : { value: String(HA.campusTarget), label: 'Campuses across India', sub: 'Applications 25 Nov – 5 Jan' },
    { value: '3', label: 'Stages', sub: 'Campus · Prototype · Finale' },
    { value: `${HA.finaleHours}h`, label: 'Grand Finale', sub: `${HA.finaleCity} · 19–20 June 2027` },
    { value: HA.prizePool, label: 'Cash prize pool', sub: 'At the Grand Finale', accent: true },
  ];

  return (
    <section aria-label="HackArena 2027 at a glance" className="relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-2xl border border-border">
          {items.map((s, i) => (
            <RevealOnScroll
              key={s.label}
              delay={i * 0.06}
              className={`px-5 sm:px-7 py-7 sm:py-9 bg-card/60 ${i % 2 === 1 ? 'border-l border-border' : ''} ${i >= 2 ? 'border-t lg:border-t-0 border-border' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
            >
              <div className={`font-heading text-4xl sm:text-5xl font-semibold tracking-[-0.04em] tabular-nums ${s.accent ? 'text-primary' : 'text-foreground'}`}>{s.value}</div>
              <div className="mt-2 text-sm sm:text-base font-medium text-foreground">{s.label}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{s.sub}</div>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
