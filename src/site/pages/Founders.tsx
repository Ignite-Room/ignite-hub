import { useState } from 'react';
import { useSEO } from '@/hooks/use-seo';
import { useLifts } from '../ui';
import { EnquiryDrawer, ICON, Page, type EnquiryConfig } from './parts';

const FORMATS = [
  { k: 'Founder & CTO dinners', ic: ICON.people, d: '15–20 people around one table. Operators, founders and the occasional investor.', li: ['Curated guest list', 'No pitches at dinner'], s: 'Invite only' },
  { k: 'EIR sessions', ic: ICON.mic, d: 'Office hours with entrepreneurs-in-residence on hiring, GTM and fundraising.', li: ['Small groups', 'Real numbers, real advice'], s: 'Monthly' },
  { k: 'Startup showcases', ic: ICON.star, d: 'Early-stage teams demo to founders, enterprise partners and VCs.', li: ['5-minute demos', 'Investor feedback'], s: 'Quarterly' },
  { k: 'VC evenings', ic: ICON.tag, d: 'Meet investors in a setting built for conversation, not cold pitching.', li: ['Seed and Series A funds', 'Warm intros'], s: 'Quarterly' },
  { k: 'Founder trips', ic: ICON.flag, d: 'Business owners, founders and heads of business on a trip built around connection. First one: McLeodganj and the Triund trek.', li: ['Activities plus real conversations', 'Small cohort'], s: 'Dates soon' },
  { k: 'Agency & enterprise partners', ic: ICON.code, d: 'Vetted partners founders can lean on for GTM, legal, cloud and hiring.', li: ['Founder-friendly terms', 'Introduced, not sold'], s: 'Ongoing' },
];

const INVITE: EnquiryConfig = {
  kind: 'founders-room',
  title: "Request a Founder's Room invite",
  intro: 'Tell us about you and what you are building. Invites are reviewed every week.',
  company: 'required',
  role: true,
  phone: true,
  choices: { label: 'Interested in', options: FORMATS.map((f) => f.k), required: false },
  messageLabel: 'What are you building?',
  messagePlaceholder: 'Stage, team size, and what you would like from the room',
  submitLabel: 'Request invite',
  done: "Invites are reviewed every week. We'll email you either way.",
};

export default function FoundersPage() {
  useSEO({
    title: "Founder's Room · Ignite Room",
    description: "Founder's Room by Ignite Room: curated dinners, EIR sessions, startup showcases and VC evenings for early-stage founders and CTOs.",
    path: '/founders-room',
  });
  const [open, setOpen] = useState(false);
  useLifts(1);
  return (
    <Page>
      <section className="page-hero">
        <div className="glow" />
        <div className="wrap" style={{ display: 'grid', gap: 22, position: 'relative', zIndex: 1 }}>
          <span className="eyebrow">Founder&apos;s Room · an initiative by Ignite Room</span>
          <h1>The room where <em>founders</em> meet operators.</h1>
          <p className="lede">Small, curated, off the record. For early-stage founders, CTOs and the people who back them.</p>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="fr">
            <div className="fr-grid">
              <div style={{ display: 'grid', gap: 22, alignContent: 'start' }}>
                <div className="wm">FOUNDER<i>&apos;</i>S<br />ROOM</div>
                <span className="eyebrow" style={{ color: 'var(--muted)' }}>An initiative by Ignite Room</span>
                <h2>Where builders meet <span className="serif" style={{ color: 'var(--accent)' }}>the people who back them</span>.</h2>
                <p className="lede">Curated dinners, EIR sessions, startup showcases and VC evenings for early-stage founders, CTOs and operators.</p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={() => setOpen(true)}>Request an invite</button>
                  <button className="btn btn-ghost" onClick={() => document.getElementById('formats')?.scrollIntoView({ behavior: 'smooth' })}>Inside the room</button>
                </div>
              </div>
              <div className="fr-list">
                <div>Founder &amp; CTO dinners<span>15–20 seats</span></div>
                <div>EIR office hours<span>Monthly</span></div>
                <div>Startup showcases<span>Founders, enterprises, VCs</span></div>
                <div>Founder trip · McLeodganj<span>Dates soon</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="formats" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Formats</span><h2>What happens <em>inside</em>.</h2></div>
          <div className="prog-grid">
            {FORMATS.map((p) => (
              <article key={p.k} className="card prog lift">
                <div className="ic">{p.ic}</div>
                <h3>{p.k}</h3>
                <p>{p.d}</p>
                <ul>{p.li.map((x) => <li key={x}>{x}</li>)}</ul>
                <div className="foot">
                  <button className="btn-link" style={{ padding: 0, color: 'var(--fg)', fontWeight: 600 }} onClick={() => setOpen(true)}>Request an invite →</button>
                  <span className={`tag-s${/Monthly|Quarterly|Ongoing/.test(p.s) ? ' g' : ''}`}>{p.s}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="cta-band">
            <span className="eyebrow">Founder&apos;s Room</span>
            <h2 style={{ marginTop: 18 }}>Pull up a chair at <em>the table</em>.</h2>
            <p className="lede" style={{ margin: '0 auto 30px' }}>Tell us what you&apos;re building. We review requests every week.</p>
            <div className="hero-ctas"><button className="btn btn-primary" onClick={() => setOpen(true)}>Request an invite</button></div>
          </div>
        </div>
      </section>
      <EnquiryDrawer cfg={INVITE} open={open} onClose={() => setOpen(false)} />
    </Page>
  );
}
