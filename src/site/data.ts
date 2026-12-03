import { useQuery } from '@tanstack/react-query';
import { HAError, req } from './hackarena/api';
import { FALLBACK_EVENTS } from './fallback';

/** True when the website API (/api/site/*) isn't deployed yet. */
export const missing = (e: unknown) => e instanceof HAError && e.status === 404;

// Shared data for the public site pages. Chapter descriptions only state things
// the site already published; events, teams and campus chapters come from the API.

export type CityKey = 'ncr' | 'mumbai' | 'bangalore' | 'hyderabad' | 'kolkata' | 'chandigarh' | 'online';

export const CITY: Record<CityKey, string> = {
  ncr: 'Delhi NCR', mumbai: 'Mumbai', bangalore: 'Bangalore', hyderabad: 'Hyderabad', kolkata: 'Kolkata', chandigarh: 'Chandigarh', online: 'Online',
};

export interface Chapter {
  /** URL key: /chapters/:k */
  k: string;
  city: Exclude<CityKey, 'online'>;
  /** Key in the map geometry */
  g: string;
  name: string;
  lat: number;
  lon: number;
  tag: string;
  about: string;
  photo?: string;
}

export const CHAPTERS: Chapter[] = [
  { k: 'delhi', city: 'ncr', g: 'delhi', name: 'Delhi NCR', lat: 28.61, lon: 77.21, tag: 'HackArena 2.0 finale city', photo: '/site/photos/hackarena-finale.jpg',
    about: "Ignite Room's home chapter. Delhi hosted the HackArena 2.0 grand finale, and the chapter runs fireside chats and campus events across Delhi, Noida and Gurugram." },
  { k: 'mumbai', city: 'mumbai', g: 'mumbai', name: 'Mumbai', lat: 19.08, lon: 72.88, tag: 'Home of Hack the Flame', photo: '/site/photos/mumbai-room.jpg',
    about: 'Where fintech meets hustle. Mumbai hosted the first Hack the Flame, Agent Labs by Phinite and a HackArena 2.0 zonal round.' },
  { k: 'bangalore', city: 'bangalore', g: 'bangalore', name: 'Bangalore', lat: 12.97, lon: 77.59, tag: 'HackArena 2027 finale city',
    about: "India's startup capital. Bangalore ran a HackArena 2.0 zonal round and hosts the HackArena 2027 grand finale." },
  { k: 'hyderabad', city: 'hyderabad', g: 'hyderabad', name: 'Hyderabad', lat: 17.39, lon: 78.49, tag: 'HackArena zonal city',
    about: 'A growing hub for AI and product builders in the south. The chapter began with a HackArena 2.0 zonal round.' },
  { k: 'kolkata', city: 'kolkata', g: 'kolkata', name: 'Kolkata', lat: 22.57, lon: 88.36, tag: 'East India chapter',
    about: "Ignite Room's home in East India. The chapter began with a HackArena 2.0 zonal round." },
  { k: 'chandigarh', city: 'chandigarh', g: 'chandigarh', name: 'Chandigarh', lat: 30.73, lon: 76.78, tag: 'HackArena zonal city',
    about: 'A HackArena 2.0 zonal round city, bringing builders from across Punjab and Haryana together.' },
];

export const chapterByCity = (c: string) => CHAPTERS.find((x) => x.city === c);

// ── Events ──────────────────────────────────────────────────────────────────

export interface SiteEvent {
  kind: 'site' | 'platform';
  id: string;
  slug: string;
  title: string;
  summary: string;
  format: string;
  cities: CityKey[];
  startAt: string;
  endAt: string;
  dateLabel: string | null;
  venue: string | null;
  place: string | null;
  coverUrl: string | null;
  photos: string[];
  linkLabel: string | null;
  linkUrl: string | null;
  numbers: { value: string; label: string }[];
  facts: { label: string; value: string }[];
  schedule: { when: string; title: string; detail?: string }[];
  speakers: { name: string; role?: string }[];
  prizes: { place: string; amount: string; detail?: string }[];
  winners: { place: string; name: string; detail?: string }[];
  partners: string[];
  featured: boolean;
  registerUrl: string | null;
  organizer: string | null;
  /** Admin only */
  published?: boolean;
}

export type EventStatus = 'upcoming' | 'live' | 'past';
export const eventStatus = (e: Pick<SiteEvent, 'startAt' | 'endAt'>): EventStatus => {
  const t = Date.now();
  if (t < +new Date(e.startAt)) return 'upcoming';
  return t <= +new Date(e.endAt) ? 'live' : 'past';
};
const IST = { timeZone: 'Asia/Kolkata' } as const;
export const mon = (iso: string) => new Date(iso).toLocaleString('en-GB', { month: 'short', ...IST }).toUpperCase();
export const day = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', ...IST });
export const dateText = (e: SiteEvent) => {
  if (e.dateLabel) return e.dateLabel;
  const s = new Date(e.startAt), en = new Date(e.endAt);
  const d = (x: Date) => x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...IST });
  return d(s) === d(en) ? `${d(s)} · ${s.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, ...IST })}` : `${d(s)} – ${d(en)}`;
};
export const cityLabel = (e: SiteEvent) => (e.cities.length > 3 ? 'Across India' : e.cities.map((c) => CITY[c] || c).join(' · ') || 'India');

export async function loadSiteEvents(): Promise<{ events: SiteEvent[]; fallback?: boolean }> {
  try {
    return await req<{ events: SiteEvent[] }>('/site/events');
  } catch (e) {
    if (!missing(e)) throw e;
    return { events: FALLBACK_EVENTS, fallback: true };
  }
}

export async function loadSiteEvent(slug: string): Promise<{ event: SiteEvent }> {
  try {
    return await req<{ event: SiteEvent }>(`/site/events/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (!missing(e)) throw e;
    // Either the event doesn't exist, or the website API isn't deployed yet.
    const list = await loadSiteEvents();
    const hit = list.fallback ? list.events.find((x) => x.slug === slug) : undefined;
    if (hit) return { event: hit };
    throw e;
  }
}

export function useSiteEvents() {
  return useQuery({ queryKey: ['site-events'], queryFn: loadSiteEvents, staleTime: 60_000, retry: 1 });
}

// ── Chapters (team + campus chapters from admin) ────────────────────────────

export interface ChapterPerson { name: string; role: string; email?: string; linkedin?: string }
export interface CampusChapter { name: string; city: string; status: string; note?: string }
export interface ChaptersData { team: Record<string, ChapterPerson[]>; campus: CampusChapter[] }

export function useChapters() {
  return useQuery({ queryKey: ['site-chapters'], queryFn: () => req<ChaptersData>('/site/chapters'), staleTime: 60_000, retry: 1 });
}

// ── Enquiries ───────────────────────────────────────────────────────────────

export type EnquiryKind = 'hackarena-partner' | 'companies' | 'founders-room' | 'chapter';
export interface EnquiryInput {
  kind: EnquiryKind;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  role?: string;
  message?: string;
  details?: Record<string, string | string[] | boolean>;
  website?: string;
}
const KIND_TITLE: Record<EnquiryKind, string> = {
  'hackarena-partner': 'HackArena 2027 partnership', companies: 'Ignite Room for companies', 'founders-room': "Founder's Room invite", chapter: 'Chapter enquiry',
};

/** Saves to the enquiry inbox. Until that API is deployed, it goes through the existing contact form email. */
export async function sendEnquiry(body: EnquiryInput): Promise<{ ok: true }> {
  try {
    return await req<{ ok: true }>('/site/enquiries', { method: 'POST', body });
  } catch (e) {
    if (!missing(e)) throw e;
    if (body.website) return { ok: true }; // honeypot
    const lines = [
      `[${KIND_TITLE[body.kind]}]`,
      body.company && `Company: ${body.company}${body.role ? ` (${body.role})` : ''}`,
      body.phone && `Phone: ${body.phone}`,
      ...Object.entries(body.details || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`),
      body.message && `\n${body.message}`,
    ].filter(Boolean);
    await req('/contact', { method: 'POST', body: { name: body.name, email: body.email, message: lines.join('\n').slice(0, 2000) } });
    return { ok: true };
  }
}

// ── Site navigation (shared by every public page in the new design) ─────────

export const SITE_NAV = [
  { label: 'Home', to: '/' },
  { label: 'Events', to: '/events' },
  { label: 'Programs', to: '/programs' },
  { label: 'Chapters', to: '/chapters' },
  { label: "Founder's Room", to: '/founders-room' },
  { label: 'HackArena 2027', to: '/hackarena-2027' },
];
export const SITE_CTA = { label: 'Join', to: '/join-us' };
// 'For companies' is hidden until that page is ready (src/site/pages/Companies.tsx is kept).
export const SITE_MOBILE_EXTRA: { label: string; to: string }[] = [];

// ── HackArena 2027 campus applications (IST) ────────────────────────────────

export const HA_APPLY_OPENS = '2026-12-03T00:00:00+05:30';
export const HA_APPLY_CLOSES = '2027-01-05T23:59:00+05:30';
/** 'soon' before HA_APPLY_OPENS, 'open' until 5 Jan, then 'closed'. */
export function haApplyState(now = Date.now()): 'soon' | 'open' | 'closed' {
  if (now < +new Date(HA_APPLY_OPENS)) return 'soon';
  return now <= +new Date(HA_APPLY_CLOSES) ? 'open' : 'closed';
}
