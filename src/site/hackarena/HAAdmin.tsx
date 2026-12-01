import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useSEO } from '@/hooks/use-seo';
import AppShell, { type ShellNavItem } from '../AppShell';
import { Workspaces } from '../admin/Workspaces';
import { Drawer, Field, I, fmtD, fmtWhen, useToast } from '../ui';
import {
  CHECKLIST, STAGES, STAGE_LABEL, collegeAbbr, haAdmin, isFacultyRole, isOfficial, needsFacultyCheck, stageIndex,
  type College, type Settings, type Stage,
} from './api';

// HackArena 2027 admin workspace: review applications (and confirm faculty backing),
// verify Nymble links, move colleges through stages, message them, run the website.

const BASE = '/admin/hackarena';
type View = 'overview' | 'colleges' | 'messages' | 'site';

const nextStepOf = (c: College) => {
  if (c.stage === 'DECLINED') return 'Closed';
  if (c.stage === 'APPLIED') return needsFacultyCheck(c) ? 'Confirm faculty backing, then review' : 'Review application';
  if (!c.dateConfirmed && stageIndex(c.stage) < 3) return 'Waiting for round date';
  if (!c.nymbleUrl && c.stage === 'APPROVED') return 'Waiting for Nymble page';
  if (c.nymbleUrl && !c.linkLive && stageIndex(c.stage) < 3) return 'Verify link & go live';
  if (c.stage === 'LIVE') return `Round on ${fmtD(c.roundDate)}`;
  if (c.stage === 'ROUND_DONE') return 'Collect reports';
  return 'Done';
};

const FILTERS: Record<string, [string, (c: College) => boolean]> = {
  all: ['All', (c) => c.stage !== 'DECLINED'],
  APPLIED: ['Applied', (c) => c.stage === 'APPLIED'],
  faculty: ['Faculty check', (c) => c.stage === 'APPLIED' && needsFacultyCheck(c)],
  APPROVED: ['Approved', (c) => c.stage === 'APPROVED'],
  LIVE: ['Nymble live', (c) => c.stage === 'LIVE'],
  ROUND_DONE: ['Round done', (c) => c.stage === 'ROUND_DONE'],
  REPORTED: ['Reports in', (c) => c.stage === 'REPORTED'],
  DECLINED: ['Not approved', (c) => c.stage === 'DECLINED'],
  nodate: ['No round date', (c) => stageIndex(c.stage) >= 1 && stageIndex(c.stage) < 3 && !c.dateConfirmed],
  nolink: ['No Nymble page', (c) => c.stage === 'APPROVED' && !c.nymbleUrl],
  verify: ['Link to verify', (c) => !!c.nymbleUrl && !c.linkLive && stageIndex(c.stage) >= 1 && stageIndex(c.stage) < 3],
};
const TABS = ['all', 'APPLIED', 'faculty', 'APPROVED', 'LIVE', 'ROUND_DONE', 'REPORTED', 'DECLINED'];

const StageChip = ({ s }: { s: Stage }) => <span className={`chipst ${s === 'DECLINED' ? 'sx' : `s${stageIndex(s)}`}`}>{STAGE_LABEL[s]}</span>;
const LinkChip = ({ c }: { c: College }) =>
  c.linkLive ? <span className="linkst live">● Live</span> : c.nymbleUrl ? <span className="linkst wait">● Submitted · verify</span> : <span className="linkst none">○ Not set</span>;

/** Who applied, and whether their email is an official college one. */
export function TrustBadges({ c }: { c: College }) {
  return (
    <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
      <span className={`st ${isFacultyRole(c.applicantRole) ? 'open' : 'submitted'}`}>{c.applicantRole}</span>
      {isOfficial(c.emailCheck) ? <span className="st approved">College email</span> : <span className="st pending">{c.emailCheck === 'PERSONAL' ? 'Personal email' : 'Unverified domain'}</span>}
      {c.facultyVerified && <span className="st approved">Faculty ✓</span>}
    </span>
  );
}

function useColleges() {
  return useQuery({ queryKey: ['ha-admin-colleges'], queryFn: haAdmin.list, refetchOnWindowFocus: true });
}

export default function HAAdmin() {
  const { view: v } = useParams();
  const view = (['colleges', 'messages', 'site'].includes(v || '') ? v : 'overview') as View;
  useSEO({ title: 'HackArena 2027 · Admin | Ignite Room', description: 'HackArena admin', noindex: true });
  const { user } = useAuth();
  const navigate = useNavigate();
  const q = useColleges();
  const list = q.data?.colleges ?? [];
  const toAction = list.filter((c) => c.stage === 'APPLIED' || FILTERS.verify[1](c)).length;

  const nav: ShellNavItem[] = [
    { to: BASE, label: 'Overview', icon: <I.grid />, exact: true },
    { to: `${BASE}/colleges`, label: 'Colleges', icon: <I.school />, badge: toAction || undefined },
    { to: `${BASE}/messages`, label: 'Messages', icon: <I.bell /> },
    { to: `${BASE}/site`, label: 'Website', icon: <I.globe /> },
  ];
  const top = (
    <>
      <Workspaces current="ha" />
      <div className="ws-title"><b>HackArena 2027</b><small>Colleges, rounds, messages</small></div>
    </>
  );
  const titles: Record<View, string> = {
    overview: `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${user?.name.split(' ')[0] ?? ''}`,
    colleges: 'Colleges', messages: 'Messages to colleges', site: 'HackArena website',
  };

  let content: ReactNode;
  if (q.isLoading && view !== 'site') content = <p className="muted">Loading…</p>;
  else if (q.isError && view !== 'site') content = <div className="empty"><h3>Couldn't load colleges</h3><p>{(q.error as Error).message}</p></div>;
  else if (view === 'colleges') content = <Colleges list={list} />;
  else if (view === 'messages') content = <Messages />;
  else if (view === 'site') content = <SiteSettings />;
  else content = <Overview list={list} />;

  return <AppShell tag="ADMIN" title={titles[view]} nav={nav} top={top} siteLink="/hackarena-2027">{content}</AppShell>;
}

// ── Overview ────────────────────────────────────────────────────────────────

function Overview({ list }: { list: College[] }) {
  const navigate = useNavigate();
  const act = list.filter((c) => c.stage !== 'DECLINED');
  const facultyN = list.filter(FILTERS.faculty[1]).length;
  const needs: [string, number, string, string][] = [
    ['To review', list.filter(FILTERS.APPLIED[1]).length, 'APPLIED', facultyN ? `${facultyN} need a faculty check →` : 'Approve or decline →'],
    ['Link to verify', list.filter(FILTERS.verify[1]).length, 'verify', 'Check and go live →'],
    ['No round date', list.filter(FILTERS.nodate[1]).length, 'nodate', 'Nudge the college →'],
    ['No Nymble page', list.filter(FILTERS.nolink[1]).length, 'nolink', 'Send the setup guide →'],
  ];
  const next = act.filter((c) => stageIndex(c.stage) >= 1 && c.roundDate).sort((a, b) => a.roundDate!.localeCompare(b.roundDate!)).slice(0, 6);
  return (
    <>
      <div className="hint"><I.trophy size={18} /><span>Applications close <b>5 Jan 2027</b>. Campus rounds run <b>10 Feb – 25 Apr</b>. Grand finale <b>19–20 June, Bengaluru</b>. Anyone can apply, so confirm faculty backing for students and personal emails before approving.</span></div>
      <div className="needs">
        {needs.map(([label, n, f, hint]) => (
          <button key={f} className={`need${n ? '' : ' zero'}`} onClick={() => navigate(`${BASE}/colleges?f=${f}`)}>
            <span>{label}</span><b>{n}</b><small>{n ? hint : 'All clear'}</small>
          </button>
        ))}
      </div>
      <div className="g21">
        <div className="panel">
          <header><h2>Where colleges are</h2><button className="mini-btn" onClick={() => navigate(`${BASE}/colleges`)}>All colleges</button></header>
          <div className="funnel2">
            {STAGES.map((s, i) => {
              const n = act.filter((c) => stageIndex(c.stage) >= i).length;
              return <div key={s}><span>{STAGE_LABEL[s]}</span><span className="t"><i style={{ width: `${Math.min(100, (n / 50) * 100)}%` }} /></span><b>{n}</b></div>;
            })}
          </div>
          <small className="muted">Bars are out of the 50-campus goal.</small>
        </div>
        <div className="panel">
          <header><h2>Next rounds</h2></header>
          <div className="list">
            {next.length ? next.map((c) => (
              <div key={c.id} className="li" style={{ cursor: 'pointer' }} onClick={() => navigate(`${BASE}/colleges?open=${c.id}`)}>
                <span className="datebox"><small>{new Date(c.roundDate!).toLocaleString('en-GB', { month: 'short' }).toUpperCase()}</small><b>{new Date(c.roundDate!).getDate()}</b></span>
                <div><b>{c.collegeName}</b><small>{c.city}</small></div>
                <LinkChip c={c} />
              </div>
            )) : <p className="muted">No dates yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Colleges ────────────────────────────────────────────────────────────────

function Colleges({ list }: { list: College[] }) {
  const [sp, setSp] = useSearchParams();
  const f = sp.get('f') && FILTERS[sp.get('f')!] ? sp.get('f')! : 'all';
  const openId = sp.get('open');
  const [q, setQ] = useState('');
  const shown = list
    .filter(FILTERS[f][1])
    .filter((c) => !q || `${c.collegeName} ${c.city} ${c.applicantName} ${c.applicantEmail}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.stage === 'APPLIED' ? 0 : 1) - (b.stage === 'APPLIED' ? 0 : 1) || (a.roundDate || '9').localeCompare(b.roundDate || '9'));
  const setParam = (k: string, val: string | null) => {
    const n = new URLSearchParams(sp);
    if (val) n.set(k, val); else n.delete(k);
    setSp(n, { replace: true });
  };
  const cols = 'minmax(0,1.6fr) minmax(0,1.3fr) 120px 120px 150px minmax(0,1fr)';
  return (
    <>
      <div className="toolbar">
        <div className="seg" style={{ flexWrap: 'wrap' }}>
          {(TABS.includes(f) ? TABS : [...TABS, f]).map((k) => (
            <button key={k} aria-pressed={f === k} onClick={() => setParam('f', k === 'all' ? null : k)}>{FILTERS[k][0]} <span style={{ opacity: 0.6 }}>{list.filter(FILTERS[k][1]).length}</span></button>
          ))}
        </div>
        <div className="field" style={{ minWidth: 220 }}><input placeholder="Search college or applicant" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /></div>
      </div>
      <div className="dt">
        <div className="r h" style={{ gridTemplateColumns: cols }}><span>College</span><span>Applied by</span><span>Stage</span><span>Round date</span><span>Reg. link</span><span>Next step</span></div>
        {shown.length ? shown.map((c) => (
          <div key={c.id} className="r" style={{ gridTemplateColumns: cols, cursor: 'pointer' }} onClick={() => setParam('open', c.id)}>
            <span className="who">
              <span className="clogo" style={{ width: 36, height: 36, fontSize: 12, borderRadius: 9 }}>{collegeAbbr(c.collegeName)}</span>
              <span style={{ minWidth: 0 }}><b>{c.collegeName}</b><small>{c.city}, {c.state} · applied {fmtD(c.createdAt.slice(0, 10))}</small></span>
            </span>
            <span style={{ display: 'grid', gap: 4 }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.applicantName}</span><TrustBadges c={c} /></span>
            <span><StageChip s={c.stage} /></span>
            <span>{c.roundDate ? fmtD(c.roundDate) : <span className="muted">Not set</span>}{c.roundDate && !c.dateConfirmed && stageIndex(c.stage) >= 0 && <><br /><small className="muted">tentative</small></>}</span>
            <span><LinkChip c={c} /></span>
            <span className="muted">{nextStepOf(c)}</span>
          </div>
        )) : <div className="r"><span className="muted">No colleges here.</span></div>}
      </div>
      <CollegeDrawer id={openId} onClose={() => setParam('open', null)} />
    </>
  );
}

function CollegeDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['ha-admin-college', id], queryFn: () => haAdmin.get(id!), enabled: !!id });
  const c = q.data?.college;
  const [f, setF] = useState<Record<string, string | boolean>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!c) return;
    setF({
      roundDate: c.roundDate || '', dateConfirmed: c.dateConfirmed, venue: c.venue, nymbleUrl: c.nymbleUrl || '', linkLive: c.linkLive,
      facultyVerified: c.facultyVerified, spocName: c.spocName || '', spocDesignation: c.spocDesignation || '', spocEmail: c.spocEmail || '', spocPhone: c.spocPhone || '',
      logoUrl: c.logoUrl || '', sponsorName: c.sponsorName || '', adminNote: c.adminNote || '',
    });
    setMsg('');
  }, [c]);

  const refresh = (college: College) => {
    qc.setQueryData(['ha-admin-college', college.id], { college });
    qc.invalidateQueries({ queryKey: ['ha-admin-colleges'] });
  };
  const run = async (fn: () => Promise<{ college: College }>, ok: string, close = false) => {
    setBusy(true);
    try {
      refresh((await fn()).college);
      toast(ok);
      if (close) onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };
  const set = (k: string) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const tog = (k: string) => (e: { target: { checked: boolean } }) => setF((x) => ({ ...x, [k]: e.target.checked }));

  let body: ReactNode = <p className="muted">Loading…</p>;
  let footer: ReactNode;
  // Wait for the form state to load so inputs never switch from uncontrolled to controlled.
  if (c && f.venue !== undefined) {
    const i = stageIndex(c.stage);
    const needCheck = needsFacultyCheck({ ...c, facultyVerified: !!f.facultyVerified });
    body = (
      <>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span className="clogo" style={{ width: 56, height: 56, fontSize: 18 }}>{collegeAbbr(c.collegeName)}</span>
          <div><b style={{ fontSize: 18 }}>{c.collegeName}</b><div className="muted">{c.city}, {c.state} · applied {fmtD(c.createdAt.slice(0, 10))}</div></div>
        </div>
        <div className="stepper">
          {STAGES.map((s, k) => <div key={s} className={i > k ? 'done' : i === k ? 'cur' : ''}><i>{i > k ? '✓' : k + 1}</i><span>{STAGE_LABEL[s]}</span></div>)}
        </div>

        <div className="panel" style={{ padding: 16, borderColor: needCheck ? 'rgba(255,211,138,.35)' : undefined }}>
          <header><h2>Who applied</h2><TrustBadges c={{ ...c, facultyVerified: !!f.facultyVerified }} /></header>
          <dl className="kv">
            <dt>Applicant</dt><dd>{c.applicantName} · {c.applicantRole}</dd>
            <dt>Email given</dt><dd>{c.applicantEmail}</dd>
            <dt>Signed in as</dt><dd>{c.user?.email ?? '—'}</dd>
            <dt>Phone</dt><dd>{c.applicantPhone}</dd>
          </dl>
          {needCheck && <div className="hint"><I.shield size={18} /><span>{isFacultyRole(c.applicantRole) ? 'Faculty applicant, but not from an official college email.' : 'Applied by a student.'} Confirm with a Dean, HOD or faculty coordinator (add their details below), then tick the box before approving.</span></div>}
          <div className="fgrid">
            <Field id="spocName" label="Faculty SPOC name" value={f.spocName as string} onChange={set('spocName')} />
            <Field id="spocDesignation" label="Designation" value={f.spocDesignation as string} onChange={set('spocDesignation')} placeholder="Dean, HOD, Faculty Coordinator" />
            <Field id="spocEmail" label="Faculty email" type="email" value={f.spocEmail as string} onChange={set('spocEmail')} />
            <Field id="spocPhone" label="Faculty phone" value={f.spocPhone as string} onChange={set('spocPhone')} />
          </div>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5 }}>
            <input type="checkbox" checked={!!f.facultyVerified} onChange={tog('facultyVerified')} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /> Faculty backing confirmed
          </label>
        </div>

        <dl className="kv">
          <dt>Student coordinator</dt><dd>{c.studentName} · {c.studentYear} year, {c.studentBranch}<br /><small className="muted">{c.studentEmail} · {c.studentPhone}</small></dd>
          <dt>College</dt><dd>{c.collegeType} · ~{c.techStudents} tech students{c.website && <> · <a href={c.website} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sky)' }}>website</a></>}</dd>
          <dt>Proposed</dt><dd>{fmtD(c.preferredDate)}{c.backupDate ? ` (backup ${fmtD(c.backupDate)})` : ''} · {c.expectedTeams} teams</dd>
          <dt>Sponsor</dt><dd>{c.bringingSponsor ? 'Plans to bring one' : 'No'}</dd>
          {c.notes && <><dt>Notes</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{c.notes}</dd></>}
        </dl>

        <div className="fgrid">
          <Field id="roundDate" label="Round date (10 Feb – 25 Apr)" type="date" value={f.roundDate as string} onChange={set('roundDate')} />
          <Field id="venue" label="Venue" value={f.venue as string} onChange={set('venue')} />
          <Field id="nymbleUrl" full label="Nymble registration link" type="url" value={f.nymbleUrl as string} onChange={set('nymbleUrl')} />
        </div>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5 }}>
          <input type="checkbox" checked={!!f.dateConfirmed} onChange={tog('dateConfirmed')} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /> Round date confirmed
        </label>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5 }}>
          <input type="checkbox" checked={!!f.linkLive} disabled={!f.nymbleUrl || i < 1} onChange={tog('linkLive')} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /> Registration link is live (approved on Nymble; turns on Register on the website and emails the college)
        </label>

        {(c.shortlist.length > 0 || c.reportsAt) && (
          <div className="panel" style={{ padding: 16 }}>
            {c.shortlist.length > 0 && <><header><h2>Top teams<small>{c.checkedInTeams} checked in</small></h2></header><ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4, fontSize: 14 }}>{c.shortlist.map((t) => <li key={t}>{t}</li>)}</ol></>}
            {c.reportsAt && (
              <dl className="kv">
                <dt>Reels</dt><dd><a href={c.reelsUrl!} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sky)' }}>Open</a></dd>
                <dt>Report</dt><dd><a href={c.reportUrl!} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sky)' }}>Open</a></dd>
                {c.photosUrl && <><dt>Photos</dt><dd><a href={c.photosUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sky)' }}>Open</a></dd></>}
                {c.reportNotes && <><dt>Notes</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{c.reportNotes}</dd></>}
              </dl>
            )}
          </div>
        )}

        <div>
          <b style={{ fontSize: 14 }}>Checklist</b>
          <div className="check" style={{ marginTop: 6 }}>
            {CHECKLIST.map((k, n) => <div key={k}><span className={`tick${c.checklist[n] ? ' y' : ''}`}>{c.checklist[n] ? '✓' : ''}</span><span>{k}</span><span /></div>)}
          </div>
        </div>

        <div className="fgrid">
          <Field id="logoUrl" label="College logo URL (card)" type="url" value={f.logoUrl as string} onChange={set('logoUrl')} />
          <Field id="sponsorName" label="Campus sponsor" value={f.sponsorName as string} onChange={set('sponsorName')} />
          <Field id="adminNote" full label="Internal note (never shown to the college)"><textarea id="adminNote" value={f.adminNote as string} onChange={set('adminNote')} /></Field>
        </div>

        <div className="panel" style={{ padding: 16 }}>
          <header><h2>Messages</h2></header>
          <div className="msgs" style={{ maxHeight: 260, overflowY: 'auto' }}>
            {c.messages?.length ? c.messages.map((m) => (
              <div key={m.id} className={`msg${m.fromAdmin ? ' me' : ''}`}><small>{m.authorName} · {fmtWhen(m.createdAt)}</small><span style={{ whiteSpace: 'pre-wrap' }}>{m.body}</span></div>
            )) : <p className="muted">No messages yet.</p>}
          </div>
          <Field id="msg" label={c.stage === 'APPLIED' ? 'Message to the applicant (also used as the note on approve / decline)' : 'Message to the applicant (dashboard + email)'}>
            <textarea id="msg" value={msg} onChange={(e) => setMsg(e.target.value)} />
          </Field>
          {c.stage !== 'APPLIED' && <div><button type="button" className="btn btn-ghost btn-sm" disabled={busy || !msg.trim()} onClick={async () => { await run(() => haAdmin.message(c.id, msg.trim()), 'Message sent'); setMsg(''); }}>Send message</button></div>}
        </div>
      </>
    );

    const save = () => run(() => haAdmin.patch(c.id, f), 'Saved. The website and their dashboard are updated.');
    const nextStage = i >= 1 && i < 4 ? STAGES[i + 1] : null;
    footer = (
      <>
        {c.stage === 'APPLIED' && (
          <>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => { if (window.confirm(`Decline ${c.collegeName}? An email goes to the applicant.`)) run(() => haAdmin.decide(c.id, 'decline', msg.trim() || undefined), `${c.collegeName} declined`); }}>Decline</button>
            <button
              type="button" className="btn btn-ghost btn-sm" disabled={busy}
              onClick={async () => {
                if (needCheck && !window.confirm('Faculty backing is not confirmed yet. Approve anyway?')) return;
                await run(() => haAdmin.patch(c.id, f), 'Saved');
                await run(() => haAdmin.decide(c.id, 'approve', msg.trim() || undefined), `${c.collegeName} approved · email sent`);
              }}
            >Approve</button>
          </>
        )}
        {nextStage && c.stage !== 'APPROVED' && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => haAdmin.patch(c.id, { stage: nextStage }), `Moved to ${STAGE_LABEL[nextStage]}`)}>Move to {STAGE_LABEL[nextStage]}</button>}
        <button type="button" className="btn btn-accent btn-sm" disabled={busy} onClick={save}>Save</button>
      </>
    );
  }

  return <Drawer open={!!id} title={c?.collegeName ?? 'College'} onClose={onClose} footer={footer}>{body}</Drawer>;
}

// ── Messages (broadcasts) ───────────────────────────────────────────────────

const TEMPLATES: Record<string, [string, string, string]> = {
  'Approval: next steps': ['approved', 'Approved: next steps', 'Your campus round is approved! From your dashboard, please confirm your round date, download the banners, and create your Nymble page as an organizer.'],
  'Reminder: Nymble page': ['nolink', 'Reminder: create your Nymble page', 'Please create your event on Nymble as an organizer and paste the link under Round setup in your dashboard, so your campus card can go live.'],
  'Reminder: confirm date': ['nodate', 'Reminder: confirm your round date', 'Please confirm your campus round date (10 Feb – 25 Apr) under Round setup in your dashboard.'],
  'Reports due in 2 days': ['reports', 'Reports due in 2 days', 'Please share recap reels, the event report and the feedback form from the Event report tab in your dashboard.'],
};

function Messages() {
  const toast = useToast();
  const q = useQuery({ queryKey: ['ha-admin-broadcasts'], queryFn: haAdmin.broadcasts });
  const [f, setF] = useState({ audience: 'approved', subject: '', body: '' });
  const [busy, setBusy] = useState(false);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (!window.confirm('Send this to every college in the audience, in their dashboard and by email?')) return;
    setBusy(true);
    try {
      const { broadcast } = await haAdmin.broadcast(f);
      toast(`Sent to ${broadcast.sentCount} colleges`);
      setF({ ...f, subject: '', body: '' });
      q.refetch();
    } catch (ex) {
      toast(ex instanceof Error ? ex.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="g21">
      <form className="panel" onSubmit={send}>
        <header><h2>New message</h2></header>
        <div className="fgrid">
          <Field id="to" label="Send to">
            <select id="to" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>
              {(q.data?.audiences ?? []).map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
            </select>
          </Field>
          <Field id="sub" full label="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={200} />
          <Field id="body" full label="Message"><textarea id="body" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} style={{ minHeight: 160 }} /></Field>
        </div>
        <div className="tagrow">
          {Object.entries(TEMPLATES).map(([k, t]) => <button key={k} type="button" className="btn btn-ghost btn-sm" onClick={() => setF({ audience: t[0], subject: t[1], body: t[2] })}>{k}</button>)}
        </div>
        <div><button className="btn btn-accent btn-sm" type="submit" disabled={busy || !f.subject.trim() || !f.body.trim()}>Send to dashboards + email</button></div>
      </form>
      <div className="panel">
        <header><h2>Sent</h2></header>
        <div className="list">
          {q.data?.broadcasts.length ? q.data.broadcasts.map((b) => (
            <div key={b.id} className="li">
              <span className="ic" style={{ color: 'var(--accent)' }}><I.bell size={18} /></span>
              <div><b>{b.subject}</b><small>{b.audience} · {b.sentCount} colleges · {fmtWhen(b.createdAt)}</small></div>
              <span />
            </div>
          )) : <p className="muted">Nothing sent yet.</p>}
        </div>
      </div>
    </div>
  );
}

// ── Website switches & resources ────────────────────────────────────────────

function SiteSettings() {
  const toast = useToast();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['ha-admin-settings'], queryFn: haAdmin.settings });
  const [s, setS] = useState<Settings | null>(null);
  useEffect(() => { if (q.data) setS(q.data.settings); }, [q.data]);
  const dirty = useMemo(() => JSON.stringify(s) !== JSON.stringify(q.data?.settings), [s, q.data]);
  if (!s) return <p className="muted">Loading…</p>;
  const save = async (next = s) => {
    try {
      const r = await haAdmin.saveSettings(next);
      q.refetch();
      setS(r.settings);
      toast('HackArena website updated');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Failed');
    }
  };
  const toggles: [keyof Settings, string, string][] = [
    ['appsOpen', 'Campus round applications open', 'When off, the main button switches to “Find your campus” and the form closes.'],
    ['showSoon', 'Show approved colleges as “Coming soon”', 'Before their registration link is live.'],
    ['showSponsors', 'Show the sponsors section', 'Keep off until the first sponsor signs.'],
  ];
  const setRes = (i: number, k: 'title' | 'desc' | 'url', v: string) => setS({ ...s, resources: s.resources.map((r, j) => (j === i ? { ...r, [k]: v } : r)) });
  return (
    <>
      <div className="panel">
        <header><h2>igniteroom.in/hackarena-2027</h2><button className="mini-btn pri" onClick={() => navigate('/hackarena-2027')}>Open site</button></header>
        <div className="check">
          {toggles.map(([k, t, d]) => (
            <div key={k}>
              <button className="toggle" aria-pressed={!!s[k]} aria-label={t} onClick={() => { const next = { ...s, [k]: !s[k] }; setS(next); save(next); }} />
              <span><b style={{ display: 'block', fontSize: 14.5 }}>{t}</b><small className="muted">{d}</small></span>
              <span />
            </div>
          ))}
        </div>
      </div>
      <div className="hint"><I.globe size={18} /><span>Campus cards update on their own: a college appears when you approve it, and its <b>Register</b> button turns on when you mark its Nymble link live.</span></div>
      <div className="panel">
        <header><h2>Resources for approved colleges<small>banners, brand kit, guides</small></h2><button className="mini-btn" onClick={() => setS({ ...s, resources: [...s.resources, { title: '', desc: '', url: '' }] })}>Add</button></header>
        <p className="muted" style={{ fontSize: 14 }}>Shown in the Resources tab of every approved college's dashboard. Paste a Drive or PDF link; items without a link are hidden.</p>
        <div style={{ display: 'grid', gap: 12 }}>
          {s.resources.map((r, i) => (
            <div key={i} className="fgrid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1.4fr) auto', alignItems: 'end' }}>
              <Field id={`rt${i}`} label="Title" value={r.title} onChange={(e) => setRes(i, 'title', e.target.value)} />
              <Field id={`rd${i}`} label="Description" value={r.desc} onChange={(e) => setRes(i, 'desc', e.target.value)} />
              <Field id={`ru${i}`} label="Link" value={r.url} onChange={(e) => setRes(i, 'url', e.target.value)} placeholder="https://drive.google.com/…" />
              <button type="button" className="mini-btn no" style={{ marginBottom: 8 }} onClick={() => setS({ ...s, resources: s.resources.filter((_, j) => j !== i) })}>Remove</button>
            </div>
          ))}
        </div>
        <div><button className="btn btn-accent btn-sm" disabled={!dirty} onClick={() => save()}>Save resources</button></div>
      </div>
    </>
  );
}
