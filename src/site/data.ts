import { useQuery } from '@tanstack/react-query';
import { req } from './hackarena/api';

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

export function useSiteEvents() {
  return useQuery({ queryKey: ['site-events'], queryFn: () => req<{ events: SiteEvent[] }>('/site/events'), staleTime: 60_000, retry: 1 });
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
export const sendEnquiry = (body: EnquiryInput) => req<{ ok: true }>('/site/enquiries', { method: 'POST', body });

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
export const SITE_MOBILE_EXTRA = [{ label: 'For companies →', to: '/companies' }];
