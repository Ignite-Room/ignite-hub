import type { SiteEvent } from './data';

// Used ONLY while the website backend (/api/site/*) isn't deployed: the same six
// published events the backend imports on its first boot. Once the API is live,
// events come from the database and are managed in /admin/site.

const base = {
  kind: 'site' as const, photos: [] as string[], numbers: [] as SiteEvent['numbers'], facts: [] as SiteEvent['facts'],
  schedule: [] as SiteEvent['schedule'], speakers: [] as SiteEvent['speakers'], prizes: [] as SiteEvent['prizes'],
  winners: [] as SiteEvent['winners'], partners: [] as string[], featured: false, registerUrl: null, organizer: null,
  coverUrl: null, linkLabel: null, linkUrl: null,
};
const all = ['ncr', 'mumbai', 'bangalore', 'hyderabad', 'kolkata', 'chandigarh'] as SiteEvent['cities'];
const ist = (s: string) => new Date(`${s}+05:30`).toISOString();

export const FALLBACK_EVENTS: SiteEvent[] = [
  {
    ...base, id: 'f-ha27', slug: 'hackarena-2027', title: 'HackArena – 2027 Edition', format: 'National hackathon', cities: all,
    summary: 'HackArena goes to campus. Every college runs its own round, the strongest teams build a working prototype, and the best meet at a 36-hour grand finale in Bangalore.',
    startAt: ist('2026-12-03T00:00:00'), endAt: ist('2027-06-20T23:59:00'), dateLabel: 'Feb – Jun 2027',
    venue: 'Campus rounds across India', place: 'Finale in Bangalore', coverUrl: '/site/photos/hackathon-building.jpg',
    linkLabel: 'HackArena 2027 site', linkUrl: '/hackarena-2027', featured: true,
    numbers: [{ value: '36 hrs', label: 'grand finale' }, { value: '₹1.5L', label: 'cash prize pool' }],
    schedule: [
      { when: '3 Dec 2026 – 5 Jan 2027', title: 'Campus applications', detail: 'Colleges apply with a faculty SPOC and a student coordinator.' },
      { when: '10 Feb – 25 Apr 2027', title: 'Campus rounds', detail: 'Idea-pitching rounds hosted by each college.' },
      { when: '19–20 Jun 2027', title: 'Grand finale', detail: '36 hours in Bangalore.' },
    ],
  },
  {
    ...base, id: 'f-ha2', slug: 'hackarena-2', title: 'HackArena 2.0', format: 'National hackathon', cities: all,
    summary: 'A national hackathon on generative and agentic AI. Zonal rounds ran in six cities, and the top teams met at a 24-hour grand finale in Delhi.',
    startAt: ist('2026-06-27T00:00:00'), endAt: ist('2026-06-28T23:59:00'), dateLabel: '2026',
    venue: '6 zonal rounds + grand finale', place: 'Finale in Delhi', coverUrl: '/site/photos/hackarena-finale.jpg',
    photos: ['/site/photos/hackarena-finale.jpg', '/site/photos/hackathon-building.jpg'],
    linkLabel: 'HackArena 2.0 site', linkUrl: 'https://igniteroom.in/hackarena2.0',
    facts: [{ label: 'Theme', value: 'Generative & agentic AI' }, { label: 'Zonals', value: 'Delhi, Chandigarh, Mumbai, Hyderabad, Bangalore, Kolkata' }],
  },
  {
    ...base, id: 'f-iwm', slug: 'ignite-with-mumbai', title: 'Ignite with Mumbai', format: 'City series', cities: ['mumbai'],
    summary: "The third city of the Ignite with <City> series: an 8-hour build day with Mumbai's builders.",
    startAt: ist('2026-11-14T09:00:00'), endAt: ist('2026-11-14T18:00:00'), dateLabel: '14 Nov 2026', venue: 'Mumbai', place: 'Mumbai',
    coverUrl: '/site/photos/mumbai-room.jpg', numbers: [{ value: '8 hrs', label: 'of building' }], facts: [{ label: 'Series', value: 'Ignite with <City>, stop 3' }],
  },
  {
    ...base, id: 'f-ctb', slug: 'conquer-the-break', title: 'Conquer the Break', format: 'Fireside chat', cities: ['ncr'],
    summary: 'A fireside chat with Piyush Sharma (@trickymanofficial) to help students plan internships, projects, skills and strategy for their summer break.',
    startAt: ist('2026-03-15T10:00:00'), endAt: ist('2026-03-15T13:00:00'), dateLabel: 'Mar 2026', venue: 'Microsoft Office', place: 'Gurugram',
    numbers: [{ value: '100+', label: 'participants' }], speakers: [{ name: 'Piyush Sharma', role: '@trickymanofficial' }],
    linkLabel: 'View on Luma', linkUrl: 'https://lu.ma/embed/event/evt-8fdmyuCPECKcpqg/simple',
  },
  {
    ...base, id: 'f-htf', slug: 'hack-the-flame-2025', title: 'Hack the Flame', format: 'Hackathon', cities: ['mumbai'],
    summary: 'A national-level offline hackathon in Mumbai that brought developers and innovators together to solve real-world challenges.',
    startAt: ist('2025-12-21T09:00:00'), endAt: ist('2025-12-21T21:00:00'), dateLabel: '21 Dec 2025',
    venue: "Vasantdada Patil Pratishthan's College of Engineering", place: 'Mumbai', numbers: [{ value: '200+', label: 'participants' }],
    linkLabel: 'View on Unstop', linkUrl: 'https://unstop.com/hackathons/hack-the-flame-2025-vasantdada-patil-pratishthans-college-of-engineering-and-visual-arts-mumbai-maharashtra-1584308',
  },
  {
    ...base, id: 'f-ii', slug: 'ignite-and-initiate', title: 'Ignite & Initiate', format: 'Onboarding', cities: ['ncr'],
    summary: 'An onboarding event that introduced first-year students to the tech ecosystem, the community and the opportunities ahead of them.',
    startAt: ist('2025-08-24T10:00:00'), endAt: ist('2025-08-24T17:00:00'), dateLabel: '24 Aug 2025', venue: 'IIIT Delhi campus', place: 'New Delhi',
    numbers: [{ value: '200+', label: 'participants' }], linkLabel: 'View on Luma', linkUrl: 'https://luma.com/waqp78jd',
  },
  {
    ...base, id: 'f-al', slug: 'agent-labs-phinite', title: 'Agent Labs by Phinite', format: 'Workshop', cities: ['mumbai'],
    summary: 'A half-day, hands-on build session on the Phinite platform. Participants created and deployed a live AI agent to production, with mentors on the floor and prizes for completed projects.',
    startAt: ist('2025-06-01T10:00:00'), endAt: ist('2025-06-01T14:00:00'), dateLabel: '2025', venue: 'Mumbai', place: 'Mumbai',
    partners: ['Phinite'], linkLabel: 'View on Luma', linkUrl: 'https://luma.com/1cmb1tm1',
  },
];
