import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { useCopy, useLifts } from '../ui';
import { scrollToId } from '../SiteLayout';
import { CHAPTERS } from '../data';
import { Arrow, EnquiryDrawer, ICON, Page, type EnquiryConfig } from './parts';

// Ignite Room for companies (GTM). Offer and prices from the design brief; the
// design's sample proof-report numbers are left out, and the logo strip only shows
// partners already listed on the previous Partners page.

const LOGOS: { n: string; i: string[]; h: number }[] = [
  { n: 'GitHub', i: ['github.svg'], h: 26 },
  { n: 'Google for Developers', i: ['google-for-developers.svg'], h: 22 },
  { n: 'v0 by Vercel', i: ['v0.png'], h: 22 },
  { n: 'Mozilla.ai', i: ['mozilla-ai.svg'], h: 20 },
  { n: 'Daytona', i: ['daytona.png'], h: 24 },
  { n: 'Trae', i: ['trae-mark.png', 'trae-word.svg'], h: 19 },
  { n: 'GeeksforGeeks', i: ['gfg.png'], h: 22 },
  { n: 'Physics Wallah', i: ['pw.png'], h: 30 },
  { n: "Masters' Union", i: ['masters-union.png'], h: 28 },
];

const PILLARS: { l: string; t: string; s: [string, string, boolean?][] }[] = [
  { l: 'A', t: 'IRL GTM', s: [['Hands-on workshops', '80–120 devs build with your product', true], ['City hackathons', '8–24 hours, your track or title', true], ['India City Launch Tour', '3 cities in ~30 days', true], ['Founder & CTO dinners', '15–20 decision-makers', true], ['Field representation', 'Our leads at your booth'], ['Campus labs', 'Mindshare with future devs']] },
  { l: 'B', t: 'Online GTM', s: [['Online build challenge', '1–2 weeks, judged on working projects', true], ['Developer activation campaign', 'Priced on verified actions', true], ['Contributor sprint', 'Bounties per merged PR'], ['Launch-day support', 'Within platform rules']] },
  { l: 'C', t: 'DevRel as a Service', s: [['Fractional developer advocate', '20–80 hrs/month in IST', true], ['Community management', 'Discord, WhatsApp, GitHub'], ['Tutorials & sample apps', 'Written by community devs'], ['DX Lab', '10 devs on camera + friction log']] },
  { l: 'D', t: 'GTM Strategy', s: [['India Market Entry Sprint', '2–3 weeks to a 90-day plan', true], ['Developer research panels', 'Interviews and surveys'], ['Hiring hackathons', 'Talent from proven builders']] },
];

const PRICING = [
  { n: 'Pulse', t: 'Online visibility', p: '1,500', min: '3-month minimum', f: 'Steady developer visibility online.', li: ['1 livestream, workshop or AMA a month', '2 labeled community features', 'Online challenge ops at 50% off', 'Monthly Proof Report'] },
  { n: 'Launchpad', t: 'First India presence', p: '2,800', min: '3-month minimum', f: 'Seed-stage devtools testing India.', li: ['1 in-person workshop a month (80–120 devs)', 'Venue, food and swag included', '20 hrs/month advocate', 'Monthly Proof Report'] },
  { n: 'Ignite', t: 'India growth engine', p: '6,000', min: '3-month min · 6 recommended', f: 'Seed to Series A, building real adoption.', li: ['2 in-person activations a month, 2 cities', '1 online build challenge a quarter', '40 hrs/month advocate + 2 tutorials', 'Monthly Proof Report'], rec: true },
  { n: 'Blaze', t: 'India expansion pod', p: '12,000', from: true, min: '6-month minimum', f: 'Series A+ expanding into India.', li: ['Dedicated advocate, community manager, field team', '3–4 activations a month, up to 4 cities', 'Tech talks + founder dinner each quarter', 'Quarterly business review'] },
];

const PROOF: [string, string][] = [['Reach', 'Impressions delivered'], ['Registered', 'By city, stack, seniority'], ['Attended', 'Check-ins vs forecast'], ['Built', 'Projects and PRs'], ['Activated', 'Signups via codes']];

const TIERS = ['Title', 'Diamond', 'Platinum', 'Gold', 'Bronze'];
const TIER_P = ['$2,500', '$2,000', '$1,500', '$1,000', '$500'];
const TIER_ROWS: [string, string, (number | string)[]][] = [
  ['Social media promotion', "Across Ignite Room's channels", [1, 1, 1, 1, 1]],
  ['Banner & poster at the finale', 'Venue-wide placement', [1, 1, 1, 1, 1]],
  ['Branding near the main stage', 'In every photo, stream and demo', [1, 1, 1, 1, 0]],
  ['Exhibition booth', 'Prime spot for Title', ['Prime', 1, 1, 1, 0]],
  ['Custom problem statement', 'Built by finalists', [1, 1, 1, 0, 0]],
  ['Speaker slot, up to 30 min', 'Keynote, talk or workshop', [1, 1, 0, 0, 0]],
  ['“Presented by” naming rights', 'On every finale asset', [1, 0, 0, 0, 0]],
  ['Logo on finalist T-shirt & ID', 'Worn for all 36 hours', [1, 0, 0, 0, 0]],
  ['Logo on campus round pages', 'Feb – Apr 2027', [1, 0, 0, 0, 0]],
];

const FAQ: [string, string][] = [
  ['Do you guarantee GitHub stars or upvotes?', 'No. We price on real actions like projects built and PRs merged. Stars and upvotes are reported, never bought.'],
  ['How do you measure results?', 'Every registration carries your tracking code, and our Nymble platform follows it from registration to project submitted.'],
  ['Will we get attendee contact details?', "Only from attendees who opt in to hear from you, in line with India's DPDP Act."],
  ['How do we pay from the US?', 'In USD by Wise or Stripe. Retainers are billed monthly in advance; projects 50% upfront.'],
];

const CALL: EnquiryConfig = {
  kind: 'companies',
  title: 'Talk to Ignite Room',
  intro: '30 minutes. Bring your India goals; we will bring a plan for the first 30 days. Tell us a little and we will send times that work.',
  company: 'required',
  role: true,
  phone: true,
  choices: { label: 'Interested in', options: ['30-Day India Pilot', 'Pulse', 'Launchpad', 'Ignite', 'Blaze', 'HackArena 2027', 'Something custom'] },
  messageLabel: 'What are you hoping to achieve in India?',
  submitLabel: 'Request a call',
};

const GTM_NAV = [
  { label: 'Services', to: '#g-services' },
  { label: 'Pricing', to: '#g-pricing' },
  { label: 'HackArena', to: '#g-hackarena' },
  { label: 'Contact', to: '#g-contact' },
];

function istTime(zone: string) {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone });
}

export default function CompaniesPage() {
  useSEO({
    title: 'Ignite Room for companies · Your developer field team in India',
    description: 'Workshops, hackathons, DevRel and GTM strategy across six Indian city chapters and online, with published prices.',
    path: '/companies',
  });
  const navigate = useNavigate();
  const copy = useCopy();
  const [open, setOpen] = useState(false);
  const [interest, setInterest] = useState<string | undefined>();
  useLifts(1);
  const talk = (what?: string) => { setInterest(what); setOpen(true); };
  const cfg: EnquiryConfig = interest ? { ...CALL, details: { 'Asked about': interest } } : CALL;

  return (
    <Page tag="GTM" nav={GTM_NAV} cta={{ label: 'Book a call', to: '#g-contact' }} coSwitch={{ label: '← Community', to: '/' }} mobileExtra={[{ label: '← Ignite Room community', to: '/' }]}>
      <section className="gtm-hero">
        <div className="grid-bg" /><div className="glow a" />
        <div className="wrap" style={{ textAlign: 'center', display: 'grid', gap: 26, justifyItems: 'center', position: 'relative', zIndex: 2 }}>
          <button className="badge" onClick={() => scrollToId('g-pilot')}><b>NEW</b> 30-Day India Pilot · 50% credited to your first retainer month</button>
          <h1>Your developer <em>field team</em> in India.</h1>
          <p className="lede" style={{ textAlign: 'center', fontSize: 19 }}>We put your product in the hands of developers across six cities and online, then show you exactly who built what.</p>
          <div className="hero-ctas">
            <button className="btn btn-primary" onClick={() => talk()}>Book a call <Arrow /></button>
            <button className="btn btn-link" onClick={() => scrollToId('g-pricing')}>See pricing →</button>
          </div>
        </div>
        <div className="wrap">
          <div className="gtm-stage" style={{ height: 'auto', paddingBottom: 20 }}>
            <div className="ui proof-ui" style={{ position: 'relative', left: 'auto', transform: 'none', margin: '0 auto', top: 0 }}>
              <div className="ui-bar"><i /><i /><i /><span>Ignite Proof Report · what every program ends with</span></div>
              <div className="steps" style={{ gridTemplateColumns: 'repeat(5,1fr)', border: 0, borderRadius: 0 }}>
                {PROOF.map((p, i) => (
                  <div key={p[0]} className={`step${i === 4 ? ' hl' : ''}`} style={{ padding: '18px 16px' }}>
                    <span className="n">0{i + 1}</span><h4 style={{ fontSize: 15 }}>{p[0]}</h4><p style={{ fontSize: 13 }}>{p[1]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingBlock: '30px 60px' }}>
        <div className="wrap">
          <p className="hl-label"><span>Brands we&apos;ve built with</span></p>
          <div className="marquee">
            <div className="track logos">
              {[...LOGOS, ...LOGOS].map((l, k) => (
                <span key={k} className="lg" title={l.n}>
                  {l.i.map((f, j) => <img key={f} src={`/site/logos/${f}`} alt={j ? '' : l.n} style={{ height: l.h }} />)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="g-services" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Services</span><h2>Four ways we <em>move</em> developers.</h2><p className="lede">★ marks where most clients start.</p></div>
          <div className="pillars">
            {PILLARS.map((p) => (
              <article key={p.l} className="card pillar lift">
                <header><span className="letter">{p.l}</span><div><h3>{p.t}</h3><span className="cnt">{p.s.length} services</span></div></header>
                <div className="svc">{p.s.map((s) => <div key={s[0]}><b className={s[2] ? 'star' : ''}>{s[0]}</b><span>{s[1]}</span></div>)}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Why Ignite Room GTM</span><h2>All of it, <em>in one place</em>.</h2></div>
          <div className="bento">
            <div className="card b1"><span className="k">Field team</span><h3>An India field team on demand</h3><p>Six city chapters that host workshops, hackathons and build days.</p><div className="cities">{CHAPTERS.map((c) => <span key={c.k}><i />{c.name}</span>)}</div></div>
            <div className="card b2"><span className="k">Time zone</span><h3>IST coverage</h3><p>Answers while your US team sleeps.</p><div className="clock"><div><small>SF</small><b>{istTime('America/Los_Angeles')}</b></div><div><small>IST</small><b>{istTime('Asia/Kolkata')}</b></div></div></div>
            <div className="card b3"><span className="k">Access</span><h3>Founder&apos;s Room</h3><p>Meet the founders and CTOs who sign the purchase.</p><button className="btn-link" style={{ padding: 0, justifySelf: 'start', color: 'var(--fg)' }} onClick={() => navigate('/founders-room')}>Inside the room →</button></div>
            <div className="card b4"><span className="k">People</span><h3>City Chapter Leads</h3><p>Leads in each city who run your session and pitch your product locally.</p></div>
            <div className="card b5"><span className="k">Trust</span><h3>Prices on the page</h3><p>Published rates. No padded invoices.</p></div>
            <div className="card b6">
              <div style={{ display: 'grid', gap: 12 }}><span className="k">Proof, powered by Nymble</span><h3 style={{ fontSize: 30 }}>Every program ends with a Proof Report.</h3><p>From first impression to activated developer, tracked on our own platform.</p></div>
              <div className="steps" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>
                {PROOF.map((p, i) => <div key={p[0]} className={`step${i === 4 ? ' hl' : ''}`} style={{ padding: '18px 16px' }}><span className="n">0{i + 1}</span><h4 style={{ fontSize: 15 }}>{p[0]}</h4><p style={{ fontSize: 13 }}>{p[1]}</p></div>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">How it works</span><h2>From first call to <em>compounding</em> growth.</h2></div>
          <div className="steps">
            <div className="step"><span className="n">01 · Week 0</span><h4>Discovery call</h4><p>Your India goals and budget.</p></div>
            <div className="step"><span className="n">02 · Week 1</span><h4>Proposal</h4><p>One page, published price.</p></div>
            <div className="step hl"><span className="n">03 · Days 1–30</span><h4>30-Day Pilot</h4><p>Workshop + online challenge.</p></div>
            <div className="step"><span className="n">04 · Day 30</span><h4>Proof review</h4><p>Real numbers, then a plan.</p></div>
            <div className="step"><span className="n">05 · Quarterly</span><h4>Scale up</h4><p>More cities, more formats.</p></div>
          </div>
        </div>
      </section>

      <section className="block" id="g-pricing" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head center lift"><span className="eyebrow">Pricing</span><h2>Four retainers. <em>All-in</em> pricing.</h2><p className="lede" style={{ textAlign: 'center' }}>Roughly 30–60% of comparable US agency retainers.</p></div>
          <div className="pricing">
            {PRICING.map((p) => (
              <article key={p.n} className={`card plan${p.rec ? ' rec' : ''}`}>
                {p.rec && <span className="ribbon">Recommended</span>}
                <div><div className="nm">{p.n}</div><h3>{p.t}</h3></div>
                <div><div className="price tnum">{p.from && <small>from </small>}${p.p}<small> /mo</small></div><div className="min" style={{ marginTop: 6 }}>{p.min}</div></div>
                <p className="for">{p.f}</p>
                <ul>{p.li.map((x) => <li key={x}>{ICON.check}<span>{x}</span></li>)}</ul>
                <button className={`btn ${p.rec ? 'btn-accent' : 'btn-ghost'}`} onClick={() => talk(p.n)}>Talk to us about {p.n}</button>
              </article>
            ))}
          </div>
          <p className="fine">USD per month. Event costs above the included budget, prize pools, paid media and travel outside chapter cities are billed at cost plus 10%. Indian companies get an INR rate card.</p>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">How we compare</span><h2>Less than one hire. <em>More</em> than one city.</h2></div>
          <div className="ptable cmp">
            <div className="prow head"><span>Option</span><span>Monthly cost</span><span>What you get in India</span></div>
            <div className="prow"><span className="c1">US developer advocate<small>Fully loaded cost</small></span><span className="c2 tnum">≈ $16,200</span><span className="c3">One person, rarely in India</span></div>
            <div className="prow"><span className="c1">US DevRel agency<small>Monthly retainer</small></span><span className="c2 tnum">$8,000–15,000</span><span className="c3">Content and strategy, no on-ground presence</span></div>
            <div className="prow"><span className="c1">Full-stack devtools agency<small>Monthly retainer</small></span><span className="c2 tnum">$15,000–40,000</span><span className="c3">India by remote only</span></div>
            <div className="prow us"><span className="c1">Ignite Room GTM<small>Pulse to Blaze</small></span><span className="c2 tnum">$1,500–12,000</span><span className="c3">In-person activation in up to 6 cities, online programs, an advocate, and proof</span></div>
          </div>
        </div>
      </section>

      <section className="block" id="g-pilot" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="pilot">
            <div className="l">
              <span className="eyebrow">Start here</span>
              <h2>The 30-Day <em>India Pilot</em>.</h2>
              <p className="lede">One city workshop, one mini online challenge, one Proof Report. Half the fee is credited to your first retainer month.</p>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}><span className="price">$3,500</span><span className="muted">one-time · 50% upfront</span></div>
              <div><button className="btn btn-accent" onClick={() => talk('30-Day India Pilot')}>Start a pilot</button></div>
            </div>
            <div className="r">
              <div><b>D1–5</b><span>Kickoff and workshop brief</span></div>
              <div><b>D6–20</b><span>Promotion with your tracking codes</span></div>
              <div><b>D21</b><span>80–120 developers build with your product</span></div>
              <div><b>D22–28</b><span>Online challenge, open to all of India</span></div>
              <div><b>D30</b><span>Proof Report review</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="g-hackarena" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Partner with our flagship events</span><h2>Put your name on <em>the room</em>.</h2></div>
          <div className="ha">
            <div className="ha-top">
              <div className="l">
                <span className="eyebrow">HackArena · 2027 Edition</span>
                <h3>Campus rounds. <em>One finale.</em></h3>
                <p className="lede" style={{ fontSize: 16 }}>Campus rounds 10 Feb – 25 Apr, a 5-day build sprint, and a 36-hour grand finale on 19–20 June 2027 in Bangalore.</p>
                <div className="tagrow">
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate('/hackarena-2027')}>HackArena site</button>
                  <button className="btn btn-accent btn-sm" onClick={() => talk('HackArena 2027')}>Reserve a tier</button>
                </div>
              </div>
              <div className="r"><img src="/site/photos/hackarena-finale.jpg" alt="HackArena 2.0 grand finale" loading="lazy" /></div>
            </div>
            <div className="ha-stats">
              <div><b>50</b><span>campuses targeted</span></div>
              <div><b>5 days</b><span>build sprint</span></div>
              <div><b>36 hrs</b><span>grand finale</span></div>
              <div><b>₹1.5L</b><span>cash prize</span></div>
            </div>
            <div className="tiers">
              <div className="tgrid">
                <div className="th" style={{ justifyContent: 'flex-start', alignItems: 'flex-start', paddingLeft: 24 }}><b>Grand finale</b><span style={{ fontSize: 15, color: 'var(--muted)', fontWeight: 500 }}>19–20 Jun 2027</span></div>
                {TIERS.map((t, i) => <div key={t} className={`th${i ? '' : ' t1'}`}><b>{t}</b><span>{TIER_P[i]}</span></div>)}
                {TIER_ROWS.map((r) => (
                  <Row key={r[0]} r={r} />
                ))}
              </div>
            </div>
            <div className="ha-foot">
              <div><b>Campus &amp; city rounds</b><p>One city&apos;s campus rounds or all of them. Custom packages from about $1,000 per campus.</p></div>
              <div><b>In-kind partners</b><p>Cloud credits, API credits, products or swag can replace or top up a cash tier.</p></div>
            </div>
          </div>
          <div className="pkg" style={{ marginTop: 20 }}>
            <div className="card"><span className="eyebrow">Title partner · city events</span><div className="amt tnum">$4,000<small>₹2.5L</small></div><p className="muted">Naming, keynote, your track, booth, opt-in attendee list, Proof Report.</p></div>
            <div className="card"><span className="eyebrow">Track partner</span><div className="amt tnum">$1,500<small>₹1L</small></div><p className="muted">Your track and prize, a 10-minute demo, mentors on the floor.</p></div>
            <div className="card"><span className="eyebrow">Community partner</span><div className="amt tnum">$600<small>₹40K</small></div><p className="muted">Logo, swag in every kit, labeled community features.</p></div>
          </div>
          <p className="fine">City event packages apply to Ignite with &lt;City&gt;, Hack the Flame and Launchpad.</p>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap honesty">
          <div className="sec-head" style={{ margin: 0 }}><span className="eyebrow">Honesty policy</span><h2>What we <em>never</em> sell.</h2></div>
          <div className="never">
            <div><b>NEVER</b>Paid GitHub stars, upvotes or review swaps</div>
            <div><b>NEVER</b>Fake or padded attendance</div>
            <div><b>NEVER</b>Member data without explicit opt-in</div>
            <div><b>ALWAYS</b>Sponsored content labeled</div>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap" style={{ maxWidth: 900 }}>
          <div className="sec-head"><span className="eyebrow">FAQ</span><h2>Questions buyers <em>ask us</em>.</h2></div>
          {FAQ.map((f, i) => <details key={f[0]} open={i === 0}><summary>{f[0]}</summary><p>{f[1]}</p></details>)}
        </div>
      </section>

      <section className="block" id="g-contact" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="cta-band">
            <span className="eyebrow">Let&apos;s talk</span>
            <h2 style={{ marginTop: 18 }}>Let&apos;s put your product <em>in the room</em>.</h2>
            <p className="lede" style={{ margin: '0 auto 34px' }}>30 minutes. Bring your India numbers; we&apos;ll bring a plan for the first 30 days.</p>
            <div className="book">
              <div className="card"><span className="eyebrow">Option 1</span><h3>Book a 30-minute call</h3><p>Tell us a little about your goals and we&apos;ll send times that work.</p><div><button className="btn btn-accent" onClick={() => talk()}>Book a call →</button></div></div>
              <div className="card"><span className="eyebrow">Option 2</span><h3>Email us</h3><p>Shiv Chopra, Founder</p>
                <span className="copy">shiv@igniteroom.in <button onClick={() => copy('shiv@igniteroom.in')}>Copy</button></span>
                <span className="copy">partnerships@igniteroom.in <button onClick={() => copy('partnerships@igniteroom.in')}>Copy</button></span>
              </div>
            </div>
          </div>
        </div>
      </section>
      <EnquiryDrawer cfg={cfg} open={open} onClose={() => setOpen(false)} />
    </Page>
  );
}

function Row({ r }: { r: (typeof TIER_ROWS)[number] }) {
  return (
    <>
      <div className="f"><span>{r[0]}</span><small>{r[1]}</small></div>
      {r[2].map((v, i) => (
        <div key={i} className={i ? '' : 't1'}>
          {v === 1 ? <span className="yes" aria-label="Included" /> : v ? <b style={{ fontSize: 12, fontFamily: 'var(--mono)' }}>{v}</b> : <span className="no" aria-label="Not included">—</span>}
        </div>
      ))}
    </>
  );
}
