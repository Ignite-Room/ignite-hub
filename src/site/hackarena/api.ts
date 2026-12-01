import { useQuery } from '@tanstack/react-query';

// HackArena 2027 on the Ignite Room backend (replaces the Google Sheet + Apps Script).

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:3001/api';

function token() {
  return localStorage.getItem('ignite_token') || sessionStorage.getItem('ignite_token');
}

export class HAError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string, string[]>) {
    super(message);
  }
}

export async function req<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const t = token();
  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new HAError(json.message || json.error || `HTTP ${res.status}`, res.status, json.fields);
  return json as T;
}

// ── Types ────────────────────────────────────────────────────────────────────

export type Stage = 'APPLIED' | 'APPROVED' | 'LIVE' | 'ROUND_DONE' | 'REPORTED' | 'DECLINED';
export type EmailCheck = 'COLLEGE_DOMAIN' | 'MATCHES_WEBSITE' | 'PERSONAL' | 'OTHER';
export type CampusStatus =
  | 'coming-soon' | 'registrations-open' | 'registrations-closed' | 'round-today'
  | 'shortlist-announced' | 'prototype-round' | 'completed';

export const STAGES: Stage[] = ['APPLIED', 'APPROVED', 'LIVE', 'ROUND_DONE', 'REPORTED'];
export const STAGE_LABEL: Record<Stage, string> = {
  APPLIED: 'Applied', APPROVED: 'Approved', LIVE: 'Nymble live', ROUND_DONE: 'Round done', REPORTED: 'Reports in', DECLINED: 'Not approved',
};
export const stageIndex = (s: Stage) => (s === 'DECLINED' ? -1 : STAGES.indexOf(s));

export const CHECKLIST = [
  'Application reviewed',
  'Round date confirmed',
  'Nymble page created',
  'Registration link live',
  'Round held · 20+ teams checked in',
  'Shortlist submitted (20%, max 20)',
  'Reels, event report & feedback form in',
];

/** Public card label + the design's CSS tone class (.hst.*). */
export const PUBLIC_STATUS: Record<CampusStatus, [string, string]> = {
  'coming-soon': ['Coming soon', 'soon'],
  'registrations-open': ['Registrations open', 'open'],
  'registrations-closed': ['Registrations closed', 'closed'],
  'round-today': ['Round today', 'today'],
  'shortlist-announced': ['Shortlist announced', 'short'],
  'prototype-round': ['Prototype round', 'proto'],
  completed: ['Completed', 'done'],
};

export interface Campus {
  slug: string;
  college: string;
  city: string;
  state: string;
  logoUrl?: string;
  roundDate?: string;
  venue?: string;
  status: CampusStatus;
  nymbleUrl?: string;
  shortlist?: string[];
  prototypeDue?: string;
  sponsorName?: string;
  sponsorLogoUrl?: string;
}

export interface PublicData {
  campuses: Campus[];
  stats: { approvedColleges: number; liveRounds: number };
  settings: { appsOpen: boolean; showSponsors: boolean };
}

export interface Message {
  id: string;
  fromAdmin: boolean;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface College {
  id: string;
  slug: string;
  stage: Stage;
  applicantRole: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  emailCheck: EmailCheck;
  facultyVerified: boolean;
  collegeName: string;
  city: string;
  state: string;
  website: string | null;
  collegeType: string;
  techStudents: number;
  logoUrl: string | null;
  spocName: string | null;
  spocDesignation: string | null;
  spocDepartment: string | null;
  spocEmail: string | null;
  spocPhone: string | null;
  studentName: string;
  studentBranch: string;
  studentYear: string;
  studentEmail: string;
  studentPhone: string;
  studentLinkedin: string | null;
  preferredDate: string;
  backupDate: string | null;
  expectedTeams: number;
  venue: string;
  bringingSponsor: boolean;
  notes: string | null;
  roundDate: string | null;
  dateConfirmed: boolean;
  nymbleUrl: string | null;
  linkLive: boolean;
  checkedInTeams: number | null;
  shortlist: string[];
  shortlistAt: string | null;
  reelsUrl: string | null;
  reportUrl: string | null;
  photosUrl: string | null;
  feedbackShared: boolean;
  reportNotes: string | null;
  reportsAt: string | null;
  sponsorName: string | null;
  sponsorLogoUrl: string | null;
  decisionNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  checklist: boolean[];
  publicStatus: CampusStatus | null;
  messages?: Message[];
  // admin only
  adminNote?: string | null;
  user?: { name: string; email: string };
  _count?: { messages: number };
}

export interface Resource {
  title: string;
  desc: string;
  url: string;
}

export interface Settings {
  appsOpen: boolean;
  showSoon: boolean;
  showSponsors: boolean;
  resources: Resource[];
}

export const isOfficial = (e: EmailCheck) => e === 'COLLEGE_DOMAIN' || e === 'MATCHES_WEBSITE';
export const isFacultyRole = (r: string) => r !== 'Student';

/** Does this application still need someone to confirm a Dean / HOD / faculty member backs it? */
export const needsFacultyCheck = (c: Pick<College, 'emailCheck' | 'applicantRole' | 'facultyVerified'>) =>
  !c.facultyVerified && !(isOfficial(c.emailCheck) && isFacultyRole(c.applicantRole));

// ── Public ──────────────────────────────────────────────────────────────────

export function usePublicData() {
  return useQuery({
    queryKey: ['ha-public'],
    queryFn: () => req<PublicData>('/hackarena/public'),
    staleTime: 30_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

// ── Applicant (any signed-in account) ───────────────────────────────────────

export interface MyData {
  colleges: College[];
  settings: { appsOpen: boolean; resources: Resource[] };
}

export const myRound = {
  get: () => req<MyData>('/hackarena/me'),
  apply: (body: Record<string, unknown>) => req<{ college: College }>('/hackarena/apply', { method: 'POST', body }),
  setup: (id: string, body: { roundDate: string; venue: string; expectedTeams: number }) =>
    req<{ college: College }>(`/hackarena/me/${id}/setup`, { method: 'PATCH', body }),
  link: (id: string, nymbleUrl: string) => req<{ college: College }>(`/hackarena/me/${id}/link`, { method: 'PATCH', body: { nymbleUrl } }),
  shortlist: (id: string, body: { checkedInTeams: number; teams: string[] }) =>
    req<{ college: College }>(`/hackarena/me/${id}/shortlist`, { method: 'POST', body }),
  reports: (id: string, body: Record<string, unknown>) => req<{ college: College }>(`/hackarena/me/${id}/reports`, { method: 'POST', body }),
  message: (id: string, body: string) => req<{ college: College }>(`/hackarena/me/${id}/messages`, { method: 'POST', body: { body } }),
};

// ── Admin ───────────────────────────────────────────────────────────────────

export interface Broadcast {
  id: string;
  audience: string;
  subject: string;
  body: string;
  sentCount: number;
  sentBy: string;
  createdAt: string;
}

export const haAdmin = {
  list: () => req<{ colleges: College[] }>('/admin/hackarena/colleges'),
  get: (id: string) => req<{ college: College }>(`/admin/hackarena/colleges/${id}`),
  patch: (id: string, body: Record<string, unknown>) => req<{ college: College }>(`/admin/hackarena/colleges/${id}`, { method: 'PATCH', body }),
  decide: (id: string, decision: 'approve' | 'decline', note?: string) =>
    req<{ college: College }>(`/admin/hackarena/colleges/${id}/decision`, { method: 'POST', body: { decision, note } }),
  message: (id: string, body: string, email = true) =>
    req<{ college: College }>(`/admin/hackarena/colleges/${id}/messages`, { method: 'POST', body: { body, email } }),
  broadcasts: () => req<{ broadcasts: Broadcast[]; audiences: { key: string; label: string }[] }>('/admin/hackarena/broadcasts'),
  broadcast: (body: { audience: string; subject: string; body: string }) =>
    req<{ broadcast: Broadcast }>('/admin/hackarena/broadcasts', { method: 'POST', body }),
  settings: () => req<{ settings: Settings }>('/admin/hackarena/settings'),
  saveSettings: (s: Settings) => req<{ settings: Settings }>('/admin/hackarena/settings', { method: 'PUT', body: s }),
};

export const collegeAbbr = (name: string) =>
  name
    .replace(/[()]/g, '')
    .split(/\s+/)
    .filter((w) => w && !/^(of|and|the|&|for)$/i.test(w))
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
