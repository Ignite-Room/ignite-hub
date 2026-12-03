import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { useCopy, useLifts } from '../ui';
import { CHAPTERS, eventStatus, useChapters, useSiteEvents, type CampusChapter, type Chapter } from '../data';
import { EnquiryDrawer, EventCard, IndiaMap, Page, PageHero, type EnquiryConfig } from './parts';

const leadCfg = (c?: Chapter): EnquiryConfig => ({
  kind: 'chapter',
  title: c ? `Join the ${c.name} chapter team` : 'Lead a city chapter',
  intro: 'Tell us how you would like to help: leading the chapter, running events, venues, speaking or volunteering.',
  company: 'optional',
  phone: true,
  choices: { label: 'I want to', options: ['Lead the chapter', 'Run events', 'Offer a venue', 'Speak or mentor', 'Volunteer'], required: true },
  messageLabel: 'About you',
  details: { City: c?.name ?? 'Not set' },
  submitLabel: 'Send',
});

function CampusCards({ list, onStart }: { list: CampusChapter[]; onStart: () => void }) {
  const navigate = useNavigate();
  return (
    <>
      {list.map((cp) => {
        const ch = CHAPTERS.find((c) => c.city === cp.city);
        return (
          <article key={cp.name} className="card campus">
            <span className="tag-s">{cp.status}</span>
            <h3>{cp.name}</h3>
            {cp.note && <p>{cp.note}</p>}
            {ch && <button className="btn-link" style={{ padding: 0, justifySelf: 'start', color: 'var(--muted)', fontSize: 14 }} onClick={() => navigate(`/chapters/${ch.k}`)}>{ch.name} chapter →</button>}
          </article>
        );
      })}
      <article className="card campus add">
        <span className="tag-s g">Open</span>
        <h3>Start a campus chapter</h3>
        <p>Become a Campus Ambassador and bring Ignite Room to your college.</p>
        <button className="btn btn-ghost btn-sm" onClick={onStart}>Apply as a Campus Ambassador</button>
      </article>
    </>
  );
}

const NEW_CITY: EnquiryConfig = {
  kind: 'chapter',
  title: 'Start a chapter in your city',
  intro: "Tell us which city, and a little about you and the people you'd start it with. We reply within two working days.",
  text: { label: 'City', placeholder: 'e.g. Pune, Jaipur, Indore', required: true },
  company: 'optional',
  phone: true,
  messageLabel: 'About you and your plans',
  messagePlaceholder: 'Communities or events you have run, colleges nearby, and what you would do first',
  details: { Request: 'New city chapter' },
  submitLabel: 'Send request',
};

export default function ChaptersPage() {
  useSEO({ title: 'Chapters · Ignite Room', description: "Ignite Room's six city chapters and campus chapters across India.", path: '/chapters' });
  const navigate = useNavigate();
  const [startCity, setStartCity] = useState(false);
  const events = useSiteEvents().data?.events ?? [];
  const data = useChapters().data;
  useLifts(events.length);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    events.forEach((e) => e.cities.forEach((k) => { c[k] = (c[k] || 0) + 1; }));
    return c;
  }, [events]);

  return (
    <Page>
      <PageHero
        eyebrow="Chapters"
        title={<>Six cities. <em>Many campuses.</em></>}
        lede="City chapters run meetups and build days for everyone in town. Campus chapters bring Ignite Room inside colleges."
      />
      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">City chapters</span><h2>Pick your <em>city</em>.</h2></div>
          <div className="ch-wrap" style={{ alignItems: 'start' }}>
            <div className="mapbox"><IndiaMap mode="chapters" /></div>
            <div className="city-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
              {CHAPTERS.map((c) => (
                <button key={c.k} className="card citycard" onClick={() => navigate(`/chapters/${c.k}`)}>
                  <span className="co">{c.lat.toFixed(2)}°N · {c.lon.toFixed(2)}°E</span>
                  <h3>{c.name}</h3>
                  <p>{c.tag}</p>
                  <div className="cf"><span>{counts[c.city] || 0} event{counts[c.city] === 1 ? '' : 's'}</span><span>Open chapter →</span></div>
                </button>
              ))}
            </div>
          </div>
          <div className="card contact-card lift" style={{ marginTop: 24 }}>
            <div>
              <h3>Don&apos;t see your city?</h3>
              <p>Start an Ignite Room chapter there. Tell us about your city and the people you&apos;d build it with, and we&apos;ll help you get it running.</p>
            </div>
            <button className="btn btn-accent btn-sm" onClick={() => setStartCity(true)}>Start a chapter in your city</button>
          </div>
        </div>
      </section>
      <EnquiryDrawer cfg={NEW_CITY} open={startCity} onClose={() => setStartCity(false)} />
      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift">
            <span className="eyebrow">Campus chapters</span>
            <h2>Ignite Room, <em>on campus</em>.</h2>
            <p className="lede">Student-run chapters inside colleges, led by Campus Ambassadors and backed by the nearest city chapter.</p>
          </div>
          <div className="campus-grid"><CampusCards list={data?.campus ?? []} onStart={() => navigate('/ambassador')} /></div>
        </div>
      </section>
    </Page>
  );
}

export function ChapterPage() {
  const { city = '' } = useParams();
  const c = CHAPTERS.find((x) => x.k === city.toLowerCase());
  const navigate = useNavigate();
  const copy = useCopy();
  const [join, setJoin] = useState(false);
  const all = useSiteEvents().data?.events ?? [];
  const data = useChapters().data;
  useSEO({
    title: c ? `${c.name} chapter · Ignite Room` : 'Chapter · Ignite Room',
    description: c ? `Ignite Room's ${c.name} chapter: events, the team and campus chapters.` : 'Ignite Room chapter',
    path: `/chapters/${city}`,
  });
  useLifts(all.length);
  if (!c) return <Navigate to="/chapters" replace />;

  const evs = all.filter((e) => e.cities.includes(c.city));
  const up = evs.filter((e) => eventStatus(e) !== 'past').sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt));
  const past = evs.filter((e) => eventStatus(e) === 'past');
  const team = data?.team?.[c.city] ?? [];
  const camp = (data?.campus ?? []).filter((x) => x.city === c.city);

  return (
    <Page>
      <section className="chp-hero">
        <div className="bg">{c.photo ? <img src={c.photo} alt="" /> : <div className="art city" style={{ position: 'absolute', inset: 0 }} />}</div>
        <div className="wrap" style={{ display: 'grid', gap: 22 }}>
          <nav className="crumbs"><button onClick={() => navigate('/chapters')}>Chapters</button><span>/</span><span>{c.name}</span></nav>
          <span className="coord">{c.lat.toFixed(2)}°N · {c.lon.toFixed(2)}°E · {c.tag.toUpperCase()}</span>
          <h1>{c.name} <em>chapter</em></h1>
          <p className="lede">{c.about}</p>
          <div className="chp-stats">
            <div><b>{evs.length}</b><span>event{evs.length === 1 ? '' : 's'}</span></div>
            <div><b>{up.length}</b><span>upcoming</span></div>
            <div><b>{camp.length}</b><span>campus chapter{camp.length === 1 ? '' : 's'}</span></div>
          </div>
          <div className="tagrow">
            <button className="btn btn-primary" onClick={() => navigate('/join-us')}>Join the {c.name} community</button>
            <button className="btn btn-ghost" onClick={() => navigate(`/events?city=${c.city}`)}>See {c.name} events</button>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 64 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">The team</span><h2>Who runs <em>{c.name}</em>.</h2></div>
          <div className="people">
            {team.length ? team.map((p) => (
              <div key={p.name} className="card person">
                <span className="ph">{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                <div><b>{p.name}</b><span>{p.role}</span></div>
                <div className="links">
                  {p.email && <button onClick={() => copy(p.email!)}>{p.email}</button>}
                  {p.linkedin && <a href={p.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}
                </div>
              </div>
            )) : (
              <>
                <div className="card person"><span className="ph tba">?</span><div><b>City Chapter Lead</b><span>Announcing soon</span></div><div className="links"><button onClick={() => setJoin(true)}>Apply to lead {c.name}</button></div></div>
                <div className="card person"><span className="ph tba">?</span><div><b>Community &amp; events team</b><span>Built with the chapter lead</span></div><div className="links"><button onClick={() => setJoin(true)}>Join the team</button></div></div>
              </>
            )}
          </div>
          <div className="card contact-card" style={{ marginTop: 20 }}>
            <div><h3>Reach the {c.name} chapter</h3><p>Partnerships, venues, speaking or volunteering in {c.name}.</p></div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="copy">admin@igniteroom.in <button onClick={() => copy('admin@igniteroom.in')}>Copy</button></span>
              <button className="btn btn-ghost btn-sm" onClick={() => setJoin(true)}>Get involved</button>
            </div>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Events</span><h2>What&apos;s happened in <em>{c.name}</em>.</h2></div>
          <div className="ev-grid">
            {evs.length ? [...up, ...past].map((e) => <EventCard key={`${e.kind}-${e.id}`} e={e} />) : <div className="empty"><h3>First event coming soon</h3><p>Follow Ignite Room on Instagram to hear about it first.</p></div>}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Campus chapters</span><h2>On campus in <em>{c.name}</em>.</h2></div>
          <div className="campus-grid"><CampusCards list={camp} onStart={() => navigate('/ambassador')} /></div>
        </div>
      </section>
      <EnquiryDrawer cfg={leadCfg(c)} open={join} onClose={() => setJoin(false)} />
    </Page>
  );
}
