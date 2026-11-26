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
      ? { value: String(approved), label: approved === 1 ? 'college approved' : 'colleges approved', sub: live > 0 ? `${live} campus round${live === 1 ? '' : 's'} live` : `of ${HA.campusTarget} campuses` }
      : { value: String(HA.campusTarget), label: 'campuses across India', sub: 'Applications 25 Nov – 5 Jan' },
    { value: '3', label: 'stages', sub: 'Campus · Prototype · Finale' },
    { value: `${HA.finaleHours}h`, label: 'Grand Finale', sub: `${HA.finaleCity} · 19–20 June 2027` },
    { value: HA.prizePool, label: 'cash prize pool', sub: 'At the Grand Finale' },
  ];

  return (
    <section aria-label="HackArena 2027 at a glance" className="relative border-y border-border/70 bg-secondary/40">
      <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4">
        {items.map((s, i) => (
          <RevealOnScroll
            key={s.label}
            delay={i * 0.06}
            className={`group relative px-4 sm:px-8 py-8 md:py-10 border-border/70 transition-colors hover:bg-primary/[0.04] ${i % 2 === 1 ? 'border-l' : ''} ${i >= 2 ? 'border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <span aria-hidden className="absolute left-4 sm:left-8 top-0 h-[3px] w-10 rounded-b-full bg-gradient-to-r from-primary to-[hsl(15_95%_55%)] transition-all duration-300 group-hover:w-16" />
            <div className="font-heading text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight tabular-nums text-gradient">{s.value}</div>
            <div className="mt-2 text-base sm:text-lg font-bold text-foreground">{s.label}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.sub}</div>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
}
