import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSEO } from '@/hooks/use-seo';
import AppShell, { type ShellNavItem } from '../AppShell';
import { Drawer, Field, I, fmtWhen, useToast } from '../ui';
import { req } from '../hackarena/api';
import { Workspaces } from './Workspaces';
import {
  CHAPTERS, CITY, cityLabel, dateText, eventStatus,
  type CampusChapter, type ChapterPerson, type ChaptersData, type CityKey, type SiteEvent,
} from '../data';

// Website admin: add/edit events on the public site, the enquiry inbox
// (HackArena partners, companies, Founder's Room, chapters), and chapter teams.

const BASE = '/admin/site';
type View = 'events' | 'enquiries' | 'chapters';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:3001/api';

interface PlatformRow { id: string; slug: string; title: string; startAt: string; status: string; isFeatured: boolean; organizer: string | null; registrations: number }
interface Enquiry {
  id: string; kind: string; name: string; email: string; phone: string | null; company: string | null; role: string | null;
  message: string | null; details: Record<string, string | string[] | boolean> | null; status: 'NEW' | 'REPLIED' | 'CLOSED'; adminNote: string | null; createdAt: string;
}

const siteAdmin = {
  events: () => req<{ events: SiteEvent[]; platform: PlatformRow[] }>('/admin/site/events'),
  create: (b: unknown) => req<{ event: SiteEvent }>('/admin/site/events', { method: 'POST', body: b }),
  update: (id: string, b: unknown) => req<{ event: SiteEvent }>(`/admin/site/events/${id}`, { method: 'PATCH', body: b }),
  remove: (id: string) => req<{ ok: true }>(`/admin/site/events/${id}`, { method: 'DELETE' }),
  feature: (id: string, isFeatured: boolean) => req(`/admin/site/platform-events/${id}`, { method: 'PATCH', body: { isFeatured } }),
  enquiries: () => req<{ enquiries: Enquiry[] }>('/admin/site/enquiries'),
  enquiry: (id: string, b: Partial<Pick<Enquiry, 'status' | 'adminNote'>>) => req(`/admin/site/enquiries/${id}`, { method: 'PATCH', body: b }),
  chapters: () => req<ChaptersData>('/admin/site/chapters'),
  saveChapters: (b: ChaptersData) => req<ChaptersData>('/admin/site/chapters', { method: 'PUT', body: b }),
  async upload(file: File): Promise<string> {
    const t = localStorage.getItem('ignite_token') || sessionStorage.getItem('ignite_token');
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch(`${API_BASE}/admin/site/upload`, { method: 'POST', headers: t ? { Authorization: `Bearer ${t}` } : {}, body: fd });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.message || `Upload failed (${res.status})`);
    return j.url as string;
  },
};

export const KIND_LABEL: Record<string, string> = {
  'hackarena-partner': 'HackArena partner', companies: 'Companies', 'founders-room': "Founder's Room", chapter: 'Chapter',
};

export default function SiteAdmin() {
  const { view: v } = useParams();
  const view = (['enquiries', 'chapters'].includes(v || '') ? v : 'events') as View;
  useSEO({ title: 'Website · Admin | Ignite Room', description: 'Website admin', noindex: true });
  const enq = useQuery({ queryKey: ['site-admin-enquiries'], queryFn: siteAdmin.enquiries, refetchOnWindowFocus: true });
  const fresh = (enq.data?.enquiries ?? []).filter((e) => e.status === 'NEW').length;
  const nav: ShellNavItem[] = [
    { to: BASE, label: 'Events', icon: <I.cal />, exact: true },
    { to: `${BASE}/enquiries`, label: 'Enquiries', icon: <I.inbox />, badge: fresh || undefined },
    { to: `${BASE}/chapters`, label: 'Chapters', icon: <I.pin /> },
  ];
  const top = (
    <>
      <Workspaces current="site" />
      <div className="ws-title"><b>igniteroom.in</b><small>Events, enquiries, chapters</small></div>
    </>
  );
  const titles: Record<View, string> = { events: 'Events on the website', enquiries: 'Enquiries', chapters: 'Chapters' };
  let content: ReactNode;
  if (view === 'enquiries') content = <Enquiries q={enq} />;
  else if (view === 'chapters') content = <Chapters />;
  else content = <Events />;
  return <AppShell tag="ADMIN" title={titles[view]} nav={nav} top={top} siteLink={view === 'chapters' ? '/chapters' : '/events'}>{content}</AppShell>;
}

// ── Events ──────────────────────────────────────────────────────────────────

const FORMATS = ['Hackathon', 'National hackathon', 'City series', 'Workshop', 'Fireside chat', 'Tech talk', 'Meetup', 'Onboarding', 'Competition'];
const CITY_KEYS = Object.keys(CITY) as CityKey[];

const toLocal = (iso?: string) => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T').slice(0, 16) : '');
const fromLocal = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : '');

type Rows = string[][];
interface Draft {
  title: string; slug: string; format: string; cities: CityKey[]; start: string; end: string; dateLabel: string; venue: string; place: string;
  summary: string; coverUrl: string; photos: string; linkLabel: string; linkUrl: string; partners: string;
  numbers: Rows; facts: Rows; schedule: Rows; speakers: Rows; prizes: Rows; winners: Rows; featured: boolean; published: boolean;
}
const blank: Draft = {
  title: '', slug: '', format: 'Hackathon', cities: ['ncr'], start: '', end: '', dateLabel: '', venue: '', place: '', summary: '',
  coverUrl: '', photos: '', linkLabel: '', linkUrl: '', partners: '', numbers: [], facts: [], schedule: [], speakers: [], prizes: [], winners: [],
  featured: false, published: true,
};
const toDraft = (e: SiteEvent): Draft => ({
  title: e.title, slug: e.slug, format: e.format, cities: e.cities, start: toLocal(e.startAt), end: toLocal(e.endAt), dateLabel: e.dateLabel || '',
  venue: e.venue || '', place: e.place || '', summary: e.summary, coverUrl: e.coverUrl || '', photos: e.photos.join('\n'),
  linkLabel: e.linkLabel || '', linkUrl: e.linkUrl || '', partners: e.partners.join(', '),
  numbers: e.numbers.map((x) => [x.value, x.label]), facts: e.facts.map((x) => [x.label, x.value]),
  schedule: e.schedule.map((x) => [x.when, x.title, x.detail || '']), speakers: e.speakers.map((x) => [x.name, x.role || '']),
  prizes: e.prizes.map((x) => [x.place, x.amount, x.detail || '']), winners: e.winners.map((x) => [x.place, x.name, x.detail || '']),
  featured: e.featured, published: e.published !== false,
});
const rowsTo = <T,>(rows: Rows, keys: string[], need: number[]) =>
  rows.filter((r) => need.every((i) => (r[i] || '').trim())).map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim() || undefined])) as T);
const fromDraft = (d: Draft) => ({
  title: d.title.trim(), slug: d.slug.trim() || undefined, format: d.format, cities: d.cities,
  startAt: fromLocal(d.start), endAt: fromLocal(d.end || d.start), dateLabel: d.dateLabel.trim() || null, venue: d.venue.trim() || null, place: d.place.trim() || null,
  summary: d.summary.trim(), coverUrl: d.coverUrl.trim() || null, photos: d.photos.split('\n').map((s) => s.trim()).filter(Boolean),
  linkLabel: d.linkLabel.trim() || null, linkUrl: d.linkUrl.trim() || null, partners: d.partners.split(',').map((s) => s.trim()).filter(Boolean),
  numbers: rowsTo(d.numbers, ['value', 'label'], [0]), facts: rowsTo(d.facts, ['label', 'value'], [0, 1]),
  schedule: rowsTo(d.schedule, ['when', 'title', 'detail'], [0, 1]), speakers: rowsTo(d.speakers, ['name', 'role'], [0]),
  prizes: rowsTo(d.prizes, ['place', 'amount', 'detail'], [0, 1]), winners: rowsTo(d.winners, ['place', 'name', 'detail'], [0, 1]),
  featured: d.featured, published: d.published,
});

function Events() {
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['site-admin-events'], queryFn: siteAdmin.events });
  const [sp, setSp] = useSearchParams();
  const openId = sp.get('open');
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past' | 'hidden'>('all');
  const list = q.data?.events ?? [];
  const shown = list.filter((e) => (filter === 'hidden' ? !e.published : filter === 'all' ? true : e.published && (filter === 'past' ? eventStatus(e) === 'past' : eventStatus(e) !== 'past')));
  const editing = openId === 'new' ? null : list.find((e) => e.id === openId);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['site-admin-events'] }); qc.invalidateQueries({ queryKey: ['site-events'] }); };
  const quick = async (e: SiteEvent, b: { featured?: boolean; published?: boolean }) => {
    try { await siteAdmin.update(e.id, b); refresh(); toast(b.published === false ? 'Hidden from the website' : b.published ? 'Published on the website' : b.featured ? 'Featured on the homepage' : 'Removed from featured'); }
    catch (x) { toast((x as Error).message); }
  };
  const cols = '2.2fr 1.3fr .9fr .8fr .8fr 150px';

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="toolbar">
        <p className="muted" style={{ fontSize: 14.5 }}>Everything here shows on the public Events page, chapter pages and the homepage. Ticketed events from Nymble appear automatically.</p>
        <button className="btn btn-accent btn-sm" onClick={() => setSp({ open: 'new' })}><I.plus />Add event</button>
      </div>
      <div className="chips">
        {(['all', 'upcoming', 'past', 'hidden'] as const).map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {k === 'all' ? 'All' : k === 'hidden' ? 'Hidden drafts' : k[0].toUpperCase() + k.slice(1)}
            <i>{k === 'hidden' ? list.filter((e) => !e.published).length : k === 'all' ? list.length : list.filter((e) => e.published && (k === 'past' ? eventStatus(e) === 'past' : eventStatus(e) !== 'past')).length}</i>
          </button>
        ))}
      </div>
      {q.isLoading ? <p className="muted">Loading…</p> : q.isError ? <div className="empty"><h3>Couldn&apos;t load events</h3><p>{(q.error as Error).message}</p></div> : (
        <div className="dt">
          <div className="r h" style={{ gridTemplateColumns: cols }}><span>Event</span><span>Date · City</span><span>Status</span><span>Featured</span><span>Website</span><span style={{ textAlign: 'right' }}>Action</span></div>
          {shown.length === 0 && <div className="r" style={{ gridTemplateColumns: '1fr' }}><span className="muted">No events here.</span></div>}
          {shown.map((e) => (
            <div key={e.id} className="r" style={{ gridTemplateColumns: cols }}>
              <span className="who">
                <span className="avatar" style={{ borderRadius: 8, background: e.coverUrl ? `url(${e.coverUrl}) center/cover` : 'linear-gradient(135deg,#ff8a5c,#f0365f)' }} />
                <span style={{ minWidth: 0 }}><b>{e.title}</b><small>{e.format}</small></span>
              </span>
              <span><span style={{ display: 'block' }}>{dateText(e)}</span><small className="muted">{cityLabel(e)}</small></span>
              <span><span className={`st ${eventStatus(e) === 'past' ? 'past' : 'live'}`}>{eventStatus(e) === 'past' ? 'Past' : eventStatus(e) === 'live' ? 'Live' : 'Upcoming'}</span></span>
              <span><input type="checkbox" aria-label="Featured" checked={e.featured} onChange={() => quick(e, { featured: !e.featured })} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /></span>
              <span>{e.published ? <span className="st published">Shown</span> : <span className="st draft">Hidden</span>}</span>
              <span className="acts">
                {!e.published && <button className="mini-btn pri" onClick={() => quick(e, { published: true })}>Publish</button>}
                <button className="mini-btn" onClick={() => setSp({ open: e.id })}>Edit</button>
                {e.published && <button className="mini-btn" onClick={() => window.open(`/events/${e.slug}`, '_blank')}>View</button>}
              </span>
            </div>
          ))}
        </div>
      )}

      {(q.data?.platform.length ?? 0) > 0 && (
        <div className="panel">
          <header><h2>Ticketed events from Nymble<small>shown on the website automatically</small></h2><button className="mini-btn" onClick={() => navigate('/ambassador/admin/events')}>Manage in classic admin</button></header>
          <div className="list">
            {q.data!.platform.map((p) => (
              <div key={p.id} className="li">
                <span className="datebox"><small>{new Date(p.startAt).toLocaleString('en-GB', { month: 'short' }).toUpperCase()}</small><b>{new Date(p.startAt).getDate()}</b></span>
                <div><b>{p.title}</b><small>{p.organizer || 'Organizer'} · {p.registrations} registrations</small></div>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5 }}>
                  <input type="checkbox" checked={p.isFeatured} onChange={async () => { await siteAdmin.feature(p.id, !p.isFeatured); refresh(); }} style={{ accentColor: 'var(--accent)', width: 16, height: 16 }} /> Featured
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      <EventEditor
        open={!!openId && (openId === 'new' || !!editing)}
        event={editing ?? null}
        onClose={() => setSp({})}
        onSaved={(msg) => { refresh(); toast(msg); setSp({}); }}
      />
    </div>
  );
}

function Repeater({ label, rows, cols, onChange, max = 8 }: { label: string; rows: Rows; cols: { ph: string; w?: string; options?: string[] }[]; onChange: (r: Rows) => void; max?: number }) {
  const set = (i: number, j: number, v: string) => onChange(rows.map((r, k) => (k === i ? cols.map((_, c) => (c === j ? v : r[c] || '')) : r)));
  return (
    <div className="field full">
      <label>{label}</label>
      <div style={{ display: 'grid', gap: 8 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: `${cols.map((c) => c.w || '1fr').join(' ')} 36px`, gap: 8 }}>
            {cols.map((c, j) => c.options ? (
              <select key={j} value={r[j] || c.options[0]} aria-label={`${label} ${i + 1} ${c.ph}`} onChange={(e) => set(i, j, e.target.value)}>{c.options.map((o) => <option key={o}>{o}</option>)}</select>
            ) : <input key={j} value={r[j] || ''} placeholder={c.ph} aria-label={`${label} ${i + 1} ${c.ph}`} onChange={(e) => set(i, j, e.target.value)} />)}
            <button type="button" className="iconbtn" aria-label="Remove row" onClick={() => onChange(rows.filter((_, k) => k !== i))}>✕</button>
          </div>
        ))}
        {rows.length < max && <button type="button" className="mini-btn" style={{ justifySelf: 'start' }} onClick={() => onChange([...rows, cols.map((c) => c.options?.[0] || '')])}>+ Add</button>}
      </div>
    </div>
  );
}

function EventEditor({ open, event, onClose, onSaved }: { open: boolean; event: SiteEvent | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const toast = useToast();
  const [d, setD] = useState<Draft>(blank);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const cover = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) setD(event ? toDraft(event) : blank); }, [open, event]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const inp = (k: keyof Draft) => ({ value: d[k] as string, onChange: (e: { target: { value: string } }) => set(k, e.target.value as never) });

  const upload = async (files: FileList | null, to: 'cover' | 'photos') => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await siteAdmin.upload(f));
      if (to === 'cover') set('coverUrl', urls[0]);
      else setD((p) => ({ ...p, photos: [p.photos.trim(), ...urls].filter(Boolean).join('\n') }));
      toast(urls.length > 1 ? `${urls.length} images uploaded` : 'Image uploaded');
    } catch (x) { toast((x as Error).message); }
    finally { setUploading(false); }
  };

  const save = async (ev?: FormEvent) => {
    ev?.preventDefault();
    if (!d.title.trim() || !d.start || d.summary.trim().length < 10 || d.cities.length === 0) {
      toast('Add a name, a start time, at least one city and a short description');
      return;
    }
    setBusy(true);
    try {
      const body = fromDraft(d);
      if (event) await siteAdmin.update(event.id, body); else await siteAdmin.create(body);
      onSaved(event ? 'Event updated on the website' : d.published ? 'Event added to the website' : 'Saved as a hidden draft');
    } catch (x) { toast((x as Error).message); }
    finally { setBusy(false); }
  };
  const del = async () => {
    if (!event || !window.confirm(`Delete "${event.title}" from the website? This can't be undone.`)) return;
    try { await siteAdmin.remove(event.id); onSaved('Event deleted'); } catch (x) { toast((x as Error).message); }
  };

  return (
    <Drawer
      open={open}
      title={event ? 'Edit event' : 'Add an event'}
      onClose={onClose}
      footer={
        <>
          {event && <button className="btn btn-ghost btn-sm" style={{ marginRight: 'auto', color: 'var(--red-soft)' }} onClick={del}>Delete</button>}
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-accent btn-sm" onClick={() => save()} disabled={busy || uploading}>{busy ? 'Saving…' : event ? 'Save changes' : 'Add event'}</button>
        </>
      }
    >
      <form onSubmit={save} className="fgrid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <Field id="ev-title" label="Event name" full {...inp('title')} maxLength={140} />
        <Field id="ev-format" label="Format">
          <input id="ev-format" list="ev-formats" {...inp('format')} maxLength={60} />
          <datalist id="ev-formats">{FORMATS.map((f) => <option key={f} value={f} />)}</datalist>
        </Field>
        <Field id="ev-slug" label="Web address" hint={`/events/${d.slug || 'made-from-the-name'}`} {...inp('slug')} maxLength={80} />
        <div className="field full">
          <label>Cities</label>
          <div className="chips">
            {CITY_KEYS.map((k) => (
              <button key={k} type="button" aria-pressed={d.cities.includes(k)} onClick={() => set('cities', d.cities.includes(k) ? d.cities.filter((x) => x !== k) : [...d.cities, k])}>{CITY[k]}</button>
            ))}
          </div>
        </div>
        <Field id="ev-start" label="Starts (IST)" type="datetime-local" {...inp('start')} />
        <Field id="ev-end" label="Ends (IST)" type="datetime-local" {...inp('end')} />
        <Field id="ev-datelabel" label="Date as shown (optional)" hint="e.g. 21 Dec 2025, or Feb – Jun 2027" {...inp('dateLabel')} maxLength={60} />
        <Field id="ev-venue" label="Venue" {...inp('venue')} maxLength={160} />
        <Field id="ev-place" label="Area / city" {...inp('place')} maxLength={120} />
        <Field id="ev-summary" label="Description" full>
          <textarea id="ev-summary" rows={5} {...inp('summary')} maxLength={4000} />
        </Field>
        <Field id="ev-linklabel" label="Button label" hint="e.g. View on Luma, Register on Unstop" {...inp('linkLabel')} maxLength={60} />
        <Field id="ev-linkurl" label="Registration or event link" type="url" {...inp('linkUrl')} maxLength={600} />
        <Field id="ev-cover" label="Cover image" full hint="Paste a link or upload. Without one, the card shows a coloured cover.">
          <div style={{ display: 'flex', gap: 8 }}>
            <input id="ev-cover" {...inp('coverUrl')} placeholder="https://…" style={{ flex: 1 }} />
            <button type="button" className="mini-btn" disabled={uploading} onClick={() => cover.current?.click()}>{uploading ? 'Uploading…' : 'Upload'}</button>
            <input ref={cover} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload(e.target.files, 'cover'); e.target.value = ''; }} />
          </div>
        </Field>
        <Field id="ev-photos" label="Gallery photos (one link per line)" full>
          <textarea id="ev-photos" rows={3} {...inp('photos')} />
          <div><button type="button" className="mini-btn" disabled={uploading} onClick={() => gallery.current?.click()}>Upload photos</button></div>
          <input ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { upload(e.target.files, 'photos'); e.target.value = ''; }} />
        </Field>
        <Repeater label="By the numbers (only real figures)" rows={d.numbers} cols={[{ ph: '200+', w: '120px' }, { ph: 'participants' }]} onChange={(r) => set('numbers', r)} max={6} />
        <Repeater label="Facts" rows={d.facts} cols={[{ ph: 'Theme', w: '140px' }, { ph: 'Generative AI' }]} onChange={(r) => set('facts', r)} />
        <Repeater label="Schedule" rows={d.schedule} cols={[{ ph: 'When', w: '150px' }, { ph: 'What' }, { ph: 'Detail (optional)' }]} onChange={(r) => set('schedule', r)} />
        <Repeater label="Speakers" rows={d.speakers} cols={[{ ph: 'Name' }, { ph: 'Role' }]} onChange={(r) => set('speakers', r)} />
        <Repeater label="Prizes" rows={d.prizes} cols={[{ ph: 'Winner', w: '110px' }, { ph: '₹50,000', w: '120px' }, { ph: 'Detail (optional)' }]} onChange={(r) => set('prizes', r)} />
        <Repeater label="Winners" rows={d.winners} cols={[{ ph: '1st', w: '80px' }, { ph: 'Team or person' }, { ph: 'Project (optional)' }]} onChange={(r) => set('winners', r)} />
        <Field id="ev-partners" label="Partners (comma separated)" full {...inp('partners')} />
        <div className="field full" style={{ display: 'flex', gap: 22, flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5, color: 'var(--fg)' }}>
            <input type="checkbox" checked={d.published} onChange={() => set('published', !d.published)} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /> Show on the website
          </label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5, color: 'var(--fg)' }}>
            <input type="checkbox" checked={d.featured} onChange={() => set('featured', !d.featured)} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /> Feature on the homepage
          </label>
        </div>
        <button type="submit" hidden />
      </form>
    </Drawer>
  );
}

// ── Enquiries ───────────────────────────────────────────────────────────────

function Enquiries({ q }: { q: ReturnType<typeof useQuery<{ enquiries: Enquiry[] }>> }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState<'open' | 'all'>('open');
  const list = q.data?.enquiries ?? [];
  const shown = list.filter((e) => (kind === 'all' || e.kind === kind) && (status === 'all' || e.status !== 'CLOSED'));
  const cur = list.find((e) => e.id === sp.get('open'));
  const [note, setNote] = useState('');
  useEffect(() => setNote(cur?.adminNote || ''), [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const patch = async (b: Partial<Pick<Enquiry, 'status' | 'adminNote'>>, msg: string) => {
    if (!cur) return;
    try { await siteAdmin.enquiry(cur.id, b); qc.invalidateQueries({ queryKey: ['site-admin-enquiries'] }); toast(msg); } catch (x) { toast((x as Error).message); }
  };
  const cols = '1.6fr 1.1fr 1.6fr .8fr .9fr';
  const kinds = ['all', ...Object.keys(KIND_LABEL)];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="toolbar">
        <div className="chips">
          {kinds.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k === 'all' ? 'All' : KIND_LABEL[k]}<i>{k === 'all' ? list.length : list.filter((e) => e.kind === k).length}</i></button>)}
        </div>
        <div className="seg">
          <button aria-pressed={status === 'open'} onClick={() => setStatus('open')}>Open</button>
          <button aria-pressed={status === 'all'} onClick={() => setStatus('all')}>All</button>
        </div>
      </div>
      {q.isLoading ? <p className="muted">Loading…</p> : q.isError ? <div className="empty"><h3>Couldn&apos;t load enquiries</h3><p>{(q.error as Error).message}</p></div> : shown.length === 0 ? (
        <div className="empty"><h3>No enquiries here</h3><p>Partner, company, Founder&apos;s Room and chapter requests from the website land here, and are emailed to admin@igniteroom.in.</p></div>
      ) : (
        <div className="dt">
          <div className="r h" style={{ gridTemplateColumns: cols }}><span>From</span><span>Type</span><span>Message</span><span>Status</span><span>Received</span></div>
          {shown.map((e) => (
            <button key={e.id} className="r" style={{ gridTemplateColumns: cols, textAlign: 'left', width: '100%' }} onClick={() => setSp({ open: e.id })}>
              <span className="who"><span style={{ minWidth: 0 }}><b>{e.company || e.name}</b><small>{e.company ? `${e.name} · ` : ''}{e.email}</small></span></span>
              <span>{KIND_LABEL[e.kind] || e.kind}</span>
              <span className="muted">{e.message || Object.values(e.details || {}).flat().join(', ') || '—'}</span>
              <span><span className={`st ${e.status === 'NEW' ? 'submitted' : e.status === 'REPLIED' ? 'approved' : 'closed'}`}>{e.status === 'NEW' ? 'New' : e.status === 'REPLIED' ? 'Replied' : 'Closed'}</span></span>
              <span className="muted">{fmtWhen(e.createdAt)}</span>
            </button>
          ))}
        </div>
      )}
      <Drawer
        open={!!cur}
        title={cur ? `${KIND_LABEL[cur.kind] || 'Enquiry'} · ${cur.company || cur.name}` : ''}
        onClose={() => setSp({})}
        footer={cur && (
          <>
            <a className="btn btn-ghost btn-sm" style={{ marginRight: 'auto' }} href={`mailto:${cur.email}?subject=${encodeURIComponent(`Re: ${KIND_LABEL[cur.kind] || 'your enquiry'} · Ignite Room`)}`}>Reply by email</a>
            {cur.status !== 'CLOSED' && <button className="btn btn-ghost btn-sm" onClick={() => patch({ status: 'CLOSED' }, 'Closed')}>Close</button>}
            {cur.status === 'NEW' && <button className="btn btn-accent btn-sm" onClick={() => patch({ status: 'REPLIED' }, 'Marked as replied')}>Mark replied</button>}
            {cur.status === 'CLOSED' && <button className="btn btn-ghost btn-sm" onClick={() => patch({ status: 'NEW' }, 'Reopened')}>Reopen</button>}
          </>
        )}
      >
        {cur && (
          <div style={{ display: 'grid', gap: 16 }}>
            <dl className="kv">
              <dt>Name</dt><dd>{cur.name}</dd>
              <dt>Email</dt><dd><a href={`mailto:${cur.email}`}>{cur.email}</a></dd>
              {cur.phone && <><dt>Phone</dt><dd><a href={`tel:${cur.phone}`}>{cur.phone}</a></dd></>}
              {cur.company && <><dt>Company</dt><dd>{cur.company}</dd></>}
              {cur.role && <><dt>Role</dt><dd>{cur.role}</dd></>}
              {Object.entries(cur.details || {}).map(([k, v]) => <FragmentKV key={k} k={k} v={Array.isArray(v) ? v.join(', ') : String(v)} />)}
              <dt>Received</dt><dd>{fmtWhen(cur.createdAt)}</dd>
            </dl>
            {cur.message && <div className="panel" style={{ padding: 16, whiteSpace: 'pre-wrap', fontSize: 14.5 }}>{cur.message}</div>}
            <Field id="enq-note" label="Internal note" full>
              <textarea id="enq-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div><button className="mini-btn" onClick={() => patch({ adminNote: note }, 'Note saved')}>Save note</button></div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
const FragmentKV = ({ k, v }: { k: string; v: string }) => <><dt>{k}</dt><dd>{v}</dd></>;

// ── Chapters ────────────────────────────────────────────────────────────────

function Chapters() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['site-admin-chapters'], queryFn: siteAdmin.chapters });
  const [data, setData] = useState<ChaptersData | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (q.data) setData(q.data); }, [q.data]);
  const dirty = useMemo(() => JSON.stringify(data) !== JSON.stringify(q.data), [data, q.data]);
  if (!data) return <p className="muted">{q.isError ? (q.error as Error).message : 'Loading…'}</p>;

  const setTeam = (city: string, rows: Rows) =>
    setData({ ...data, team: { ...data.team, [city]: rows.map((r) => ({ name: r[0] || '', role: r[1] || '', email: r[2] || '', linkedin: r[3] || '' })) } });
  const setCampus = (rows: Rows) =>
    setData({
      ...data,
      campus: rows.map((r) => ({ name: r[0] || '', city: CHAPTERS.find((c) => c.name === r[1])?.city || 'ncr', status: r[2] || '', note: r[3] || '' })),
    });
  const save = async () => {
    setBusy(true);
    try {
      const clean: ChaptersData = {
        team: Object.fromEntries(Object.entries(data.team).map(([k, v]) => [k, v.filter((p: ChapterPerson) => p.name.trim() && p.role.trim())])),
        campus: data.campus.filter((c: CampusChapter) => c.name.trim() && c.status.trim()),
      };
      const saved = await siteAdmin.saveChapters(clean);
      qc.setQueryData(['site-admin-chapters'], saved);
      qc.invalidateQueries({ queryKey: ['site-chapters'] });
      toast('Chapters updated on the website');
    } catch (x) { toast((x as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="toolbar">
        <p className="muted" style={{ fontSize: 14.5 }}>Teams show on each chapter page; until a lead is added, the page invites people to apply. Emails you add here are shown publicly.</p>
        <button className="btn btn-accent btn-sm" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}</button>
      </div>
      <div className="g3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(360px,1fr))' }}>
        {CHAPTERS.map((c) => (
          <div key={c.k} className="panel">
            <header><h2>{c.name}<small>{(data.team[c.city] || []).length ? `${data.team[c.city].length} on the team` : 'No lead yet'}</small></h2><button className="mini-btn" onClick={() => window.open(`/chapters/${c.k}`, '_blank')}>Page</button></header>
            <Repeater
              label="Team"
              rows={(data.team[c.city] || []).map((p) => [p.name, p.role, p.email || '', p.linkedin || ''])}
              cols={[{ ph: 'Name' }, { ph: 'City Chapter Lead' }, { ph: 'Email (public)' }, { ph: 'LinkedIn URL' }]}
              onChange={(r) => setTeam(c.city, r)}
            />
          </div>
        ))}
      </div>
      <div className="panel">
        <header><h2>Campus chapters<small>shown on the Chapters page and each city page</small></h2></header>
        <Repeater
          label="Campus chapters"
          max={200}
          rows={data.campus.map((x) => [x.name, CHAPTERS.find((c) => c.city === x.city)?.name || x.city, x.status, x.note || ''])}
          cols={[{ ph: 'College' }, { ph: 'City', w: '150px', options: CHAPTERS.map((c) => c.name) }, { ph: 'Status, e.g. Active', w: '160px' }, { ph: 'Note (optional)' }]}
          onChange={setCampus}
        />
      </div>
    </div>
  );
}
