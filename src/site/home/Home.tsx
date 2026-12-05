import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { HA_APPLY_CLOSES, HA_APPLY_OPENS, haApplyState, SITE_CTA, SITE_MOBILE_EXTRA, SITE_NAV, cityLabel, dateText, day, eventStatus, mon, useSiteEvents, type SiteEvent } from '../data';
import SiteLayout from '../SiteLayout';
import { Countdown, useLifts } from '../ui';
import { CHAPTER_LEAD, EnquiryDrawer } from '../pages/parts';
import { INDIA } from '../geo';

// Landing page from the design artifact. Everything shown is real: events come from
// the events API, chapters are the six live chapter pages, and the only community
// figures are the ones the team confirmed: 30,000+ developers, 6 city chapters and
// 20+ partners. No sample people, leaderboards or made-up numbers.

const haState = () => haApplyState();
/** Before applications open: count down to applications opening; then to the deadline. */
const haTarget = () => (haState() === 'soon' ? HA_APPLY_OPENS : HA_APPLY_CLOSES);
const haLive = () => haState() !== 'closed';

/** The six city chapters that have live pages at /chapters/:city. */
const CHAPTERS: { k: string; name: string; lat: number; lon: number; blurb: string }[] = [
  { k: 'delhi', name: 'Delhi', lat: 28.61, lon: 77.21, blurb: 'Home to our national Grand Finale, the beating heart of the Ignite Room hackathon circuit.' },
  { k: 'mumbai', name: 'Mumbai', lat: 19.08, lon: 72.88, blurb: 'Where fintech meets hustle, one of our most active offline hackathon chapters.' },
  { k: 'bangalore', name: 'Bangalore', lat: 12.97, lon: 77.59, blurb: "India's startup capital, and one of our earliest and largest chapters." },
  { k: 'hyderabad', name: 'Hyderabad', lat: 17.39, lon: 78.49, blurb: 'A growing hub for AI and product builders in the south.' },
  { k: 'kolkata', name: 'Kolkata', lat: 22.57, lon: 88.36, blurb: 'Bringing the Ignite Room community to the east, one build session at a time.' },
  { k: 'chandigarh', name: 'Chandigarh', lat: 30.73, lon: 76.78, blurb: 'A HackArena 2.0 zonal round city, bringing builders from across Punjab and Haryana together.' },
];

const Arrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const ic = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">{d}</svg>;
const ICON = {
  flag: ic(<path d="M5 21V4M5 4h11l-2 4 2 4H5" />),
  code: ic(<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />),
  pin: ic(<><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>),
};

/** HackArena 2027 has its own hero row and spotlight slide. */
const notHA = (e: SiteEvent) => e.slug !== 'hackarena-2027';

// ── Hero ─────────────────────────────────────────────────────────────────────

function Hero({ events }: { events: SiteEvent[] }) {
  const navigate = useNavigate();
  const rows = events.filter((e) => notHA(e) && eventStatus(e) !== 'past').sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt)).slice(0, 4);
  return (
    <section className="hero">
      <div className="grid-bg" /><div className="glow a" /><div className="glow b" />
      <div className="wrap">
        <div className="hero-copy">
          {haLive() && (
            <button className="badge" onClick={() => navigate('/hackarena-2027')}>{haState() === 'soon' ? <><b>SOON</b> HackArena 2027 · Campus round applications open soon</> : <><b>OPEN</b> HackArena 2027 · Campus round applications till 5 Jan</>}</button>
          )}
          <h1><span className="l1">Where India&apos;s developers</span> <em>build</em> in the room.</h1>
          <p className="lede">Hackathons, hands-on workshops and city meetups across six chapters. Come for the build night, stay for the people you ship with.</p>
          <div className="hero-ctas">
            <button className="btn btn-primary" onClick={() => navigate('/events')}>Find your next event <Arrow /></button>
            <button className="btn btn-ghost" onClick={() => document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth' })}>Find your chapter</button>
          </div>
        </div>
        <div className="stage">
          <div className="stage-col">
            <div className="ui mini float"><div className="k">Builders in the community</div><div className="v tnum">30,000+</div></div>
          </div>
          <div className="ui main-ui">
            <div className="ui-bar"><i /><i /><i /><span>igniteroom.in/events</span></div>
            <div className="ev-row" style={{ cursor: 'pointer' }} onClick={() => navigate('/hackarena-2027')}>
              <div className="datebox"><small>FEB</small><b>10</b></div>
              <div><h4>HackArena · 2027 Edition</h4><p>Campus rounds 10 Feb – 25 Apr · Finale in Bangalore</p></div>
              <span className={`tag-s${haState() === 'open' ? ' g' : ''}`}>{haState() === 'open' ? 'APPLY' : 'SOON'}</span>
            </div>
            {rows.map((e) => (
              <div key={e.kind + e.id} className="ev-row" style={{ cursor: 'pointer' }} onClick={() => navigate(`/events/${e.slug}`)}>
                <div className="datebox"><small>{mon(e.startAt)}</small><b>{day(e.startAt)}</b></div>
                <div><h4>{e.title}</h4><p>{e.venue || cityLabel(e)}</p></div>
                <span className="tag-s">{eventStatus(e) === 'live' ? 'LIVE' : 'SOON'}</span>
              </div>
            ))}
          </div>
          <div className="stage-col">
            {haLive() && (
              <div className="ui mini float">
                <div className="k">{haState() === 'soon' ? 'HackArena applications open in' : 'HackArena applications close in'}</div>
                <div style={{ marginTop: 10, transform: 'scale(.62)', transformOrigin: 'left top', width: '161%' }}><Countdown to={haTarget()} /></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Spotlight (featured now) ─────────────────────────────────────────────────

interface Spot {
  key: string;
  kicker: string;
  title: ReactNode;
  plain: string;
  text: string;
  meta: string;
  photo: string;
  chips: string[];
  cta: [string, string];
  countdown?: string;
}

function Spotlight({ events }: { events: SiteEvent[] }) {
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const items = useMemo<Spot[]>(() => {
    const ev = events
      .filter((e) => notHA(e) && eventStatus(e) !== 'past')
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.startAt.localeCompare(b.startAt))
      .slice(0, 3)
      .map<Spot>((e) => ({
        key: e.id,
        kicker: `${eventStatus(e) === 'live' ? 'Happening now' : 'Upcoming'} · ${e.format.toLowerCase()}`,
        title: e.title,
        plain: e.title,
        text: e.summary.split(/\n{2,}/)[0].slice(0, 220),
        meta: dateText(e),
        photo: e.coverUrl || '/site/photos/hackathon-building.jpg',
        chips: [dateText(e), e.venue || cityLabel(e)],
        cta: ['Event details', `/events/${e.slug}`],
        countdown: eventStatus(e) === 'upcoming' ? e.startAt : undefined,
      }));
    return [
      {
        key: 'hackarena',
        kicker: 'National hackathon · Campus Edition',
        title: <>HackArena <em>2027 Edition</em></>,
        plain: 'HackArena 2027 Edition',
        text: 'Pitch at your college, build a prototype in 5 days, and meet the best teams at a 36-hour Grand Finale in Bangalore. ₹1.5 Lakh cash prize pool.',
        meta: 'Finale 19–20 June 2027',
        photo: '/site/photos/hackarena-finale.jpg',
        chips: ['Campus rounds 10 Feb – 25 Apr', 'Finale 19–20 June · Bangalore'],
        cta: ['Open HackArena site', '/hackarena-2027'],
        countdown: haLive() ? haTarget() : undefined,
      },
      {
        key: 'ambassadors',
        kicker: 'Program · applications open',
        title: <>Lead your <em>campus</em></>,
        plain: 'Lead your campus',
        text: 'Become a Campus Leader: run events and workshops on your campus, complete tasks for points, and connect with top students, mentors and industry experts.',
        meta: 'Campus Leaders',
        photo: '/site/photos/masters-union-session.jpg',
        chips: ['Campus Leaders'],
        cta: ['Learn more', '/campus-leaders'],
      },
      {
        key: 'ignite-with-mumbai',
        kicker: 'City series · Ignite with <City>',
        title: <>Ignite with <em>Mumbai</em></>,
        plain: 'Ignite with Mumbai',
        text: "The third city of the Ignite with <City> series: an 8-hour build day with Mumbai's builders.",
        meta: '14 Nov 2026 · Mumbai',
        photo: '/site/photos/mumbai-room.jpg',
        chips: ['14 Nov 2026', 'Mumbai', '8-hour build day'],
        cta: ['Event details', '/events/ignite-with-mumbai'],
      },
      ...ev,
    ];
  }, [events]);
  const cur = idx < items.length ? idx : 0;
  return (
    <div className={`spot${paused ? ' paused' : ''}`} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="spot-list" role="tablist">
        {items.map((s, i) => (
          <button key={s.key} className="spot-item" role="tab" aria-selected={i === cur} onClick={() => setIdx(i)}>
            <span className="no">0{i + 1}</span>
            <small>{s.kicker}</small>
            <b>{s.plain}</b>
            <span className="m">{s.meta}</span>
            <i className="bar" onAnimationEnd={() => setIdx((cur + 1) % items.length)} />
          </button>
        ))}
      </div>
      <div className="spot-stage">
        {items.map((s, i) => (
          <div key={s.key} className={`spot-panel${i === cur ? ' on' : ''}`} role="tabpanel">
            <div className="bg"><img src={s.photo} alt="" loading="lazy" /></div>
            <div className="in">
              <span className="eyebrow">{s.kicker}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              {s.countdown && i === cur ? <Countdown to={s.countdown} /> : <div className="chips2">{s.chips.map((c) => <span key={c}>{c}</span>)}</div>}
              <div><button className="btn btn-primary" onClick={() => navigate(s.cta[1])}>{s.cta[0]} →</button></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Chapters map ─────────────────────────────────────────────────────────────

function IndiaMap() {
  const navigate = useNavigate();
  const P = INDIA.pts as unknown as Record<string, [number, number]>;
  const d = P.delhi;
  const arc = (a: [number, number], b: [number, number], bend: number) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    return `M${a[0]},${a[1]} Q${(mx - (dy / L) * bend).toFixed(1)},${(my + (dx / L) * bend).toFixed(1)} ${b[0]},${b[1]}`;
  };
  const label = { paintOrder: 'stroke', stroke: 'var(--bg2)', strokeWidth: 3, strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="-10 -6 445 500" role="img" aria-label="Map of India with Ignite Room's six chapters">
      <path d={INDIA.outline} style={{ fill: 'var(--surface)', stroke: 'var(--line2)' }} strokeWidth={1} strokeLinejoin="round" />
      {CHAPTERS.filter((c) => c.k !== 'delhi').map((c, i) => (
        <path key={c.k} className="dash" d={arc(d, P[c.k], i % 2 ? 28 : -28)} fill="none" style={{ stroke: 'var(--accent-line)' }} strokeWidth={1.2} strokeDasharray="3 5" />
      ))}
      {CHAPTERS.map((c) => {
        const [x, y] = P[c.k];
        const left = c.k === 'chandigarh';
        const tx = left ? x - 12 : x + 12;
        return (
          <g key={c.k} className="chm" role="link" tabIndex={0} aria-label={c.name} onClick={() => navigate(`/chapters/${c.k}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/chapters/${c.k}`)}>
            <circle cx={x} cy={y} r={11} style={{ fill: 'var(--accent-soft)' }}><animate attributeName="r" values="8;13;8" dur="3s" repeatCount="indefinite" /></circle>
            <circle cx={x} cy={y} r={4.5} style={{ fill: 'var(--accent)' }} />
            <text x={tx} y={y + 1} textAnchor={left ? 'end' : 'start'} fontFamily="Inter,system-ui,sans-serif" fontSize={13} fontWeight={600} style={{ ...label, fill: 'var(--fg)' }}>{c.name}</text>
            <text x={tx} y={y + 14} textAnchor={left ? 'end' : 'start'} fontFamily="JetBrains Mono,ui-monospace,monospace" fontSize={8.5} style={{ ...label, fill: 'var(--dim)' }}>{c.lat.toFixed(2)}°N {c.lon.toFixed(2)}°E</text>
          </g>
        );
      })}
      <text x={0} y={488} fontFamily="JetBrains Mono,ui-monospace,monospace" fontSize={9.5} letterSpacing={1.2} style={{ fill: 'var(--dim)' }}>6 CHAPTERS · TAP A CITY</text>
    </svg>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function Home() {
  useSEO({
    title: 'Ignite Room · Where India’s developers build in the room',
    description: 'India’s builder community of 30,000+ developers. Hackathons, hands-on workshops and city meetups across six chapters, and HackArena 2027.',
    path: '/',
  });
  const navigate = useNavigate();
  const { data } = useSiteEvents();
  const [lead, setLead] = useState(false);
  const events = data?.events ?? [];
  useLifts(events.length);

  return (
    <SiteLayout
      topbar={haState() === 'soon' ? <><b>HackArena 2027</b> · Campus round applications open soon <button onClick={() => navigate('/hackarena-2027')}>Learn more</button></> : haState() === 'open' ? <><b>HackArena 2027</b> · Campus round applications open till 5 Jan <button onClick={() => navigate('/hackarena-2027')}>Apply now</button></> : undefined}
      nav={SITE_NAV}
      cta={SITE_CTA}
      mobileExtra={SITE_MOBILE_EXTRA}
    >
      <Hero events={events} />

      <section className="wrap" aria-label="Ignite Room in numbers" style={{ marginTop: 10 }}>
        <div className="stats three">
          <div className="stat"><b>30,000+</b><span>developers in the community</span></div>
          <div className="stat"><b>6</b><span>city chapters across India</span></div>
          <div className="stat"><b>20+</b><span>partner brands we&apos;ve built with</span></div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 60 }}>
        <div className="wrap">
          <div className="split-head">
            <div className="sec-head"><span className="eyebrow">Featured now</span><h2>Our <em>flagship</em> rooms.</h2><p className="lede">What&apos;s running right now, and what&apos;s next.</p></div>
            <button className="btn btn-ghost" onClick={() => navigate('/events')}>All events</button>
          </div>
          <Spotlight events={events} />
        </div>
      </section>

      <section className="block" id="programs" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="split-head">
            <div className="sec-head"><span className="eyebrow">Ways in</span><h2>More than events.<br /><span className="hl-text">Build with us.</span></h2></div>
            <button className="btn btn-ghost" onClick={() => navigate('/programs')}>All programs</button>
          </div>
          <div className="prog-grid">
            <div className="card prog">
              <span className="ic">{ICON.flag}</span>
              <h3>Campus Leaders</h3>
              <p>Bring Ignite Room to your college and lead it on your campus.</p>
              <ul><li>Spearhead events, workshops and initiatives</li><li>Connect with top students, mentors and industry experts</li><li>Merch, certificates and premium resources</li></ul>
              <div className="foot"><span className="chip"><span className="dot" />Open</span><button className="btn-link" onClick={() => navigate('/campus-leaders')}>Learn more →</button></div>
            </div>
            <div className="card prog">
              <span className="ic">{ICON.code}</span>
              <h3>HackArena 2027</h3>
              <p>A national campus hackathon. Faculty and students can apply to host a campus round at their college.</p>
              <ul><li>Campus rounds 10 Feb – 25 Apr 2027</li><li>36-hour Grand Finale in Bangalore</li><li>₹1.5 Lakh cash prize pool</li></ul>
              <div className="foot"><span className="chip"><span className="dot" />{haState() === 'soon' ? 'Applications open soon' : haState() === 'open' ? 'Applications open' : 'Campus rounds'}</span><button className="btn-link" onClick={() => navigate('/hackarena-2027')}>Open site →</button></div>
            </div>
            <div className="card prog">
              <span className="ic">{ICON.pin}</span>
              <h3>City Chapter Leads</h3>
              <p>Own Ignite Room in your city. Run meetups and build days, bring in local partners, and represent Ignite Room in your city.</p>
              <ul><li>Lead a city-wide team</li><li>Work with venues and partners</li><li>Run events with the Ignite Room team</li></ul>
              <div className="foot"><span className="chip"><span className="dot" />Open</span><button className="btn-link" onClick={() => setLead(true)}>Apply to lead a city →</button></div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="chapters">
        <div className="wrap">
          <div className="ch-wrap">
            <div className="mapbox"><IndiaMap /></div>
            <div style={{ display: 'grid', gap: 28 }}>
              <div className="sec-head" style={{ margin: 0 }}><span className="eyebrow">Chapters</span><h2>One community. <em>Many</em> rooms.</h2><p className="lede">Six city chapters across India. Pick your city and meet the people building there.</p><div><button className="btn btn-ghost btn-sm" onClick={() => navigate('/chapters')}>All chapters</button></div></div>
              <div className="ch-list">
                {CHAPTERS.map((c) => (
                  <button key={c.k} className="card ch" onClick={() => navigate(`/chapters/${c.k}`)}>
                    <small>{c.lat.toFixed(2)}°N · {c.lon.toFixed(2)}°E</small>
                    <b>{c.name}</b>
                    <span>{c.blurb}</span>
                    <span>Open chapter →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">From the room</span><h2>What it <em>looks like</em>.</h2></div>
          <div className="moments">
            <figure><img src="/site/photos/hackarena-finale.jpg" alt="HackArena 2.0 grand finale group photo" loading="lazy" /><figcaption>HackArena 2.0 · Grand finale</figcaption></figure>
            <figure><img src="/site/photos/hackathon-building.jpg" alt="Students building on laptops at an Ignite Room hackathon" loading="lazy" /><figcaption>Build night at an Ignite Room hackathon</figcaption></figure>
            <figure><img src="/site/photos/masters-union-session.jpg" alt="Participants at a session at Masters' Union" loading="lazy" style={{ objectPosition: 'center 60%' }} /><figcaption>Session at Masters&apos; Union</figcaption></figure>
            <figure style={{ gridColumn: 'span 2' }}><img src="/site/photos/mumbai-room.jpg" alt="Packed room at an Ignite Room event in Mumbai" loading="lazy" /><figcaption>A full room in Mumbai</figcaption></figure>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="cta-band">
            <span className="eyebrow">Join 30,000+ builders</span>
            <h2 style={{ marginTop: 18 }}>Pull up a chair. <em>The room&apos;s</em> already building.</h2>
            <p className="lede" style={{ margin: '0 auto 30px' }}>Join the community, say hi to your chapter, and come to your first event.</p>
            <div className="hero-ctas">
              <button className="btn btn-primary" onClick={() => navigate('/join-us')}>Join the community</button>
              <button className="btn btn-ghost" onClick={() => document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth' })}>Find your chapter</button>
            </div>
          </div>
        </div>
      </section>
      <EnquiryDrawer cfg={CHAPTER_LEAD} open={lead} onClose={() => setLead(false)} />
    </SiteLayout>
  );
}
