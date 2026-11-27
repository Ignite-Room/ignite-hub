import RevealOnScroll from '@/components/design-system/RevealOnScroll';
import { HA } from '../config';
import type { HAData } from '../api';

/**
 * Brief: "50 campuses · 3 stages · 36-hour finale · ₹1.5 Lakh. Swap in live counts
 * once colleges are approved." The first cell switches to the real approved count
 * as soon as the sheet reports one. Open layout: numbers separated by hairlines.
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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
        <div className="grid grid-cols-2 gap-y-10 lg:grid-cols-4">
          {items.map((s, i) => (
            <RevealOnScroll key={s.label} delay={i * 0.06} className={`border-border pr-4 ${i % 2 === 1 ? 'border-l pl-5 sm:pl-8' : ''} ${i === 0 ? 'pl-0' : ''} ${i === 2 ? 'pl-0 lg:border-l lg:pl-8' : ''}`}>
              <div className={`font-heading text-4xl sm:text-5xl font-semibold tracking-[-0.04em] tabular-nums ${s.accent ? 'text-primary' : 'text-foreground'}`}>{s.value}</div>
              <div className="mt-2 text-sm sm:text-base font-medium text-foreground">{s.label}</div>
              <div className="mt-0.5 text-xs sm:text-sm text-muted-foreground">{s.sub}</div>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
