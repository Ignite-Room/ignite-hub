import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { useLifts } from '../ui';
import { CHAPTERS, CITY, chapterByCity, eventStatus, useSiteEvents, type CityKey } from '../data';
import { EventCard, IndiaMap, Page, PageHero } from './parts';

const WHENS = [['all', 'All'], ['upcoming', 'Upcoming'], ['past', 'Past']] as const;
const CITIES: ('all' | CityKey)[] = ['all', 'ncr', 'mumbai', 'bangalore', 'hyderabad', 'kolkata', 'chandigarh', 'online'];

export default function EventsPage() {
  useSEO({
    title: 'Events · Ignite Room',
    description: 'Hackathons, workshops, fireside chats and build days from Ignite Room and its six city chapters.',
    path: '/events',
  });
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const when = (sp.get('when') as (typeof WHENS)[number][0]) || 'all';
  const city = (sp.get('city') as 'all' | CityKey) || 'all';
  const setParam = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v === 'all') n.delete(k); else n.set(k, v);
    setSp(n, { replace: true });
  };
  const q = useSiteEvents();
  const all = q.data?.events ?? [];
  useLifts(all.length);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    all.forEach((e) => e.cities.forEach((k) => { c[k] = (c[k] || 0) + 1; }));
    return c;
  }, [all]);

  const list = useMemo(() => {
    const l = all.filter((e) => (when === 'all' || (when === 'upcoming' ? eventStatus(e) !== 'past' : eventStatus(e) === 'past')) && (city === 'all' || e.cities.includes(city)));
    if (when !== 'past') {
      // Upcoming first (soonest first), then past (newest first).
      l.sort((a, b) => {
        const pa = eventStatus(a) === 'past', pb = eventStatus(b) === 'past';
        return Number(pa) - Number(pb) || (pa ? +new Date(b.startAt) - +new Date(a.startAt) : +new Date(a.startAt) - +new Date(b.startAt));
      });
    }
    return l;
  }, [all, when, city]);

  const ch = city !== 'all' && city !== 'online' ? chapterByCity(city) : undefined;

  return (
    <Page>
      <PageHero
        eyebrow="Events"
        title={<>Hackathons, workshops and nights <em>worth showing up for</em>.</>}
        lede="City build days, national hackathons, fireside chats and hands-on labs from Ignite Room and our chapters."
      />

      <section className="block" style={{ paddingTop: 10 }} id="evlist">
        <div className="wrap">
          <div className="fbar">
            <div className="fbar-row">
              <div className="seg">
                {WHENS.map(([k, l]) => <button key={k} aria-pressed={when === k} onClick={() => setParam('when', k)}>{l}</button>)}
              </div>
              <span className="count">{q.isLoading ? 'LOADING…' : `${list.length} EVENT${list.length === 1 ? '' : 'S'}`}</span>
            </div>
            <div className="chips">
              {CITIES.map((k) => (
                <button key={k} aria-pressed={city === k} onClick={() => setParam('city', k)}>
                  {k === 'all' ? 'All cities' : CITY[k]}<i>{k === 'all' ? all.length : counts[k] || 0}</i>
                </button>
              ))}
            </div>
          </div>
          <div className="ev-grid">
            {q.isError ? (
              <div className="empty"><h3>Couldn&apos;t load events</h3><p>Please refresh the page in a moment.</p></div>
            ) : q.isLoading ? null : list.length ? (
              list.map((e) => <EventCard key={`${e.kind}-${e.id}`} e={e} />)
            ) : (
              <div className="empty">
                <h3>Nothing here yet</h3>
                <p>{ch ? `No ${when === 'upcoming' ? 'upcoming ' : ''}events in ${ch.name} right now. Follow the chapter to hear first.` : 'No events match these filters.'}</p>
                {ch && <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/chapters/${ch.k}`)}>Open the {ch.name} chapter</button>}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap ch-wrap">
          <div className="mapbox"><IndiaMap mode="events" active={city === 'all' ? null : city} counts={counts} onPick={(c) => { setParam('city', city === c ? 'all' : c); document.getElementById('evlist')?.scrollIntoView({ behavior: 'smooth' }); }} /></div>
          <div style={{ display: 'grid', gap: 22 }}>
            <div className="sec-head lift" style={{ margin: 0 }}>
              <span className="eyebrow">Where we&apos;ve been</span>
              <h2>Events across <em>India</em>.</h2>
              <p className="lede">Tap a city on the map to see its events.</p>
            </div>
            <div className="ch-list">
              {CHAPTERS.map((c) => (
                <button key={c.k} className="card ch" aria-pressed={city === c.city} onClick={() => setParam('city', city === c.city ? 'all' : c.city)}>
                  <small>{c.lat.toFixed(2)}°N · {c.lon.toFixed(2)}°E</small>
                  <b>{c.name}</b>
                  <span>{counts[c.city] || 0} event{counts[c.city] === 1 ? '' : 's'}</span>
                </button>
              ))}
            </div>
            <div className="tagrow">
              <a className="btn btn-ghost btn-sm" href="https://luma.com/igniteroom.india" target="_blank" rel="noopener noreferrer">Ignite Room on Luma ↗</a>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/events/organizers/apply')}>Host an event with us</button>
            </div>
          </div>
        </div>
      </section>
    </Page>
  );
}
