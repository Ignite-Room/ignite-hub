import RevealOnScroll from '@/components/design-system/RevealOnScroll';
import { HA } from '../config';
import type { HAData } from '../api';

/** 50+ campuses · 3 stages · 36-hour finale · ₹1.5 Lakh. No live counts until campus rounds are announced. */
export default function StatStrip(_props: { stats?: HAData['stats'] }) {
  const items = [
    { value: `${HA.campusTarget}+`, label: 'Campuses across India', sub: 'Applications open till 5 Jan', accent: false },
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
