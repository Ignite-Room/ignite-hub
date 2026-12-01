import { lazy, Suspense, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useSEO } from '@/hooks/use-seo';
import { req, HAError } from '../hackarena/api';
import { useCopy } from '../ui';
import { cityLabel, dateText, eventStatus, useSiteEvents, type SiteEvent } from '../data';
import { Cover, EventCard, Page, StatusPill } from './parts';

// Ticketed events that aren't public yet (organizer/admin previews) still open in the
// original event page, which knows how to authenticate the preview.
const LegacyEventDetail = lazy(() => import('@/pages/events/EventDetailPage'));

const sec = (title: ReactNode, body: ReactNode) => (
  <div className="ed-sec"><h2>{title}</h2>{body}</div>
);

/** Plain paragraphs from the (light markdown) description. */
function Paras({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.replace(/^#+\s*/gm, '').replace(/\*\*(.+?)\*\*/g, '$1').trim()).filter(Boolean);
  return <>{blocks.map((b, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{b}</p>)}</>;
}

export default function EventDetailPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const copy = useCopy();
  const q = useQuery({
    queryKey: ['site-event', slug],
    queryFn: () => req<{ event: SiteEvent }>(`/site/events/${encodeURIComponent(slug)}`),
    retry: (n, err) => (err as HAError).status !== 404 && n < 1,
  });
  const all = useSiteEvents().data?.events ?? [];
  const e = q.data?.event;
  useSEO({
    title: e ? `${e.title} · Ignite Room` : 'Event · Ignite Room',
    description: e?.summary.slice(0, 160) || 'An Ignite Room event.',
    path: `/events/${slug}`,

  });

  if ((q.error as HAError | null)?.status === 404) {
    return <Suspense fallback={null}><LegacyEventDetail /></Suspense>;
  }

  if (!e) {
    return (
      <Page>
        <section className="block"><div className="wrap">
          {q.isError ? <div className="empty"><h3>Couldn&apos;t load this event</h3><p>Please refresh in a moment.</p><button className="btn btn-ghost btn-sm" onClick={() => navigate('/events')}>All events</button></div> : <p className="muted">Loading…</p>}
        </div></section>
      </Page>
    );
  }

  const st = eventStatus(e);
  const rows: [string, string][] = [
    ['Date', dateText(e)],
    ...(e.venue ? [['Venue', e.venue] as [string, string]] : []),
    ...(e.place && e.place !== e.venue ? [['City', e.place] as [string, string]] : [['Chapter', cityLabel(e)] as [string, string]]),
    ['Format', e.format],
    ...(e.organizer ? [['Organizer', e.organizer] as [string, string]] : []),
    ...e.facts.map((f) => [f.label, f.value] as [string, string]),
  ];
  const physical = e.venue && e.venue !== 'Online' && !/campus|zonal|across/i.test(e.venue);
  const maps = physical ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([e.venue, e.place].filter(Boolean).join(', '))}` : null;
  const photos = e.photos.length ? e.photos : [];
  const more = all.filter((x) => x.slug !== e.slug && x.cities.some((c) => e.cities.includes(c))).slice(0, 3);
  const external = (u: string) => /^https?:/.test(u);

  return (
    <Page>
      <section className="ed-hero">
        <div className="bg"><Cover e={e} /></div>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><button onClick={() => navigate('/events')}>Events</button><span>/</span><span>{e.title}</span></nav>
          <div className="tagrow" style={{ gap: 6 }}><StatusPill e={e} /><span className="pill">{e.format}</span></div>
          <h1>{e.title}</h1>
          <div className="ed-meta">
            <span><b>{dateText(e)}</b></span>
            {e.venue && <span>{e.venue}</span>}
            {e.place && e.place !== e.venue && <span>{e.place}</span>}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 56 }}>
        <div className="wrap ed-grid">
          <div className="ed-main">
            {sec(<>About the <em>event</em></>, <Paras text={e.summary} />)}
            {e.numbers.length > 0 && sec(<>By the <em>numbers</em></>, <div className="nums">{e.numbers.map((n) => <div key={n.label + n.value}><b>{n.value}</b><span>{n.label}</span></div>)}</div>)}
            {e.schedule.length > 0 && sec(<>How it <em>runs</em></>, <div className="sched">{e.schedule.map((s) => <div key={s.when + s.title}><small>{s.when}</small><b>{s.title}</b>{s.detail && <span>{s.detail}</span>}</div>)}</div>)}
            {e.speakers.length > 0 && sec('Speakers', (
              <div className="people">
                {e.speakers.map((p) => (
                  <div key={p.name} className="card person"><span className="ph">{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span><div><b>{p.name}</b>{p.role && <span>{p.role}</span>}</div></div>
                ))}
              </div>
            ))}
            {e.winners.length > 0 && sec('Winners', <div className="prizes">{e.winners.map((w) => <div key={w.place + w.name} className="card prize"><small>{w.place}</small><b>{w.name}</b>{w.detail && <span>{w.detail}</span>}</div>)}</div>)}
            {e.prizes.length > 0 && sec('Prizes', <div className="prizes">{e.prizes.map((p) => <div key={p.place + p.amount} className="card prize"><small>{p.place}</small><b>{p.amount}</b>{p.detail && <span>{p.detail}</span>}</div>)}</div>)}
            {e.kind === 'site' && sec('Gallery', photos.length ? (
              <div className="gallery">
                {photos.map((p, i) => <figure key={p} className={i === 0 && photos.length > 2 ? 'tall' : ''}><img src={p} alt={`${e.title} photo ${i + 1}`} loading="lazy" /></figure>)}
              </div>
            ) : (
              <div className="nophotos">
                <b>{st === 'past' ? 'Photos are on their way' : 'Photos after the event'}</b>
                <p>{st === 'past' ? "We're adding pictures from this event. Meanwhile, catch the highlights on Instagram." : 'Check back after the event for photos and winners.'}</p>
                <a className="btn btn-ghost btn-sm" href="https://www.instagram.com/igniteroom.india/" target="_blank" rel="noopener noreferrer">@igniteroom.india ↗</a>
              </div>
            ))}
            {e.partners.length > 0 && sec('With', <div className="tagrow">{e.partners.map((p) => <span key={p}>{p}</span>)}</div>)}
          </div>
          <aside className="card aside">
            {rows.map(([k, v]) => <div key={k} className="row"><small>{k}</small><b>{v}</b></div>)}
            <div className="acts">
              {e.registerUrl && st !== 'past' && <button className="btn btn-accent" onClick={() => navigate(e.registerUrl!)}>Register →</button>}
              {e.linkUrl && (external(e.linkUrl)
                ? <a className="btn btn-primary" href={e.linkUrl} target="_blank" rel="noopener noreferrer">{e.linkLabel || 'Event page'} ↗</a>
                : <button className="btn btn-primary" onClick={() => navigate(e.linkUrl!)}>{e.linkLabel || 'Event page'} →</button>)}
              {maps && <a className="btn btn-ghost" href={maps} target="_blank" rel="noopener noreferrer">Get directions ↗</a>}
              <button className="btn btn-ghost" onClick={() => copy(`${window.location.origin}/events/${e.slug}`)}>Copy event link</button>
            </div>
          </aside>
        </div>
      </section>

      {more.length > 0 && (
        <section className="block" style={{ paddingTop: 20 }}>
          <div className="wrap">
            <div className="split-head">
              <div className="sec-head"><span className="eyebrow">Keep exploring</span><h2>More <em>events</em>.</h2></div>
              <button className="btn btn-ghost" onClick={() => navigate('/events')}>All events</button>
            </div>
            <div className="ev-grid">{more.map((x) => <EventCard key={`${x.kind}-${x.id}`} e={x} />)}</div>
          </div>
        </section>
      )}
    </Page>
  );
}
