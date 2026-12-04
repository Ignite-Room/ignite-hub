import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSEO } from '@/hooks/use-seo';
import { useAuth } from '@/lib/auth-context';
import { api, type MyRegistration } from '@/lib/api';
import AppShell, { type ShellNavItem } from '../AppShell';
import { Drawer, Field, I, initials, useCopy, useToast } from '../ui';
import { req, HAError } from '../hackarena/api';
import { myRound, STAGE_LABEL } from '../hackarena/api';
import { dateText, eventStatus, mon, day, useSiteEvents, haApplyState } from '../data';
import { CHAPTER_LEAD, EnquiryDrawer, EventCard } from '../pages/parts';

// The signed-in member area, in the design's app shell. Everything comes from the
// API: registrations, Campus Leader status and tasks, and HackArena applications.

const BASE = '/home';
type View = 'home' | 'events' | 'tasks' | 'apply' | 'leaderboard';
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:3001/api';
const SITE_URL = typeof window !== 'undefined' ? window.location.origin : 'https://www.igniteroom.in';

interface MyTask {
  id: string; title: string; description: string; instructions: string | null; ctaUrl: string | null; ctaLabel: string | null;
  points: number; kind: 'REFERRAL' | 'SELF'; sampleImageUrl?: string | null;
  progress: { pending: number; verified: number; rejected: number; points: number };
  latest: { status: 'PENDING' | 'VERIFIED' | 'REJECTED' } | null;
}

function useLeader() {
  const { user } = useAuth();
  const approved = user?.role === 'AMBASSADOR' && user.accountStatus === 'APPROVED';
  const leaderStatus = user?.role === 'AMBASSADOR' ? user.accountStatus ?? 'PENDING' : null;
  return { user, approved, leaderStatus };
}

const leaderLabel = (s: string | null): [string, string] | null => (s === 'APPROVED' ? ['Approved', 'approved'] : s === 'PENDING' ? ['In review', 'pending'] : s === 'REJECTED' ? ['Not approved', 'rejected'] : null);

export default function MemberApp() {
  const { view: v } = useParams();
  const view = (['events', 'tasks', 'apply', 'leaderboard'].includes(v || '') ? v : 'home') as View;
  useSEO({ title: 'Your Ignite Room', description: 'Your events, applications and tasks.', noindex: true });
  const navigate = useNavigate();
  const { user, approved } = useLeader();

  const nav: ShellNavItem[] = [
    { to: BASE, label: 'Home', icon: <I.home />, exact: true },
    { to: `${BASE}/events`, label: 'Events', icon: <I.cal /> },
    ...(approved ? [{ to: `${BASE}/tasks`, label: 'Tasks', icon: <I.task /> }] : []),
    { to: `${BASE}/apply`, label: 'Apply', icon: <I.form /> },
    { to: '/app/hackarena', label: 'HackArena round', icon: <I.trophy /> },
    ...(approved ? [{ to: `${BASE}/leaderboard`, label: 'Leaderboard', icon: <I.grid /> }] : []),
    { to: '/account', label: 'Profile', icon: <I.user /> },
  ];
  const titles: Record<View, string> = { home: 'Home', events: 'Events', tasks: 'Tasks', apply: 'Apply', leaderboard: 'Leaderboard' };

  let content: ReactNode;
  if (view === 'events') content = <Events />;
  else if (view === 'tasks') content = approved ? <Tasks /> : <NotLeader />;
  else if (view === 'apply') content = <Apply />;
  else if (view === 'leaderboard') content = approved ? <Board /> : <NotLeader />;
  else content = <Home />;

  return (
    <AppShell tag="MEMBER" title={titles[view]} nav={nav} actions={view === 'home' ? <button className="btn btn-ghost btn-sm" onClick={() => navigate('/events')}>Browse events</button> : undefined}>
      {user ? content : <p className="muted">Loading…</p>}
    </AppShell>
  );
}

// ── Home ────────────────────────────────────────────────────────────────────

function Home() {
  const navigate = useNavigate();
  const { user, approved, leaderStatus } = useLeader();
  const events = useSiteEvents().data?.events ?? [];
  const live = events.filter((e) => eventStatus(e) !== 'past').sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt)).slice(0, 4);
  const regs = useQuery({ queryKey: ['my-registrations'], queryFn: () => api.getMyRegistrations(), retry: 1 });
  const stats = useQuery({ queryKey: ['my-stats', user?.id], queryFn: () => api.getMyStats(user!.id), enabled: approved, retry: 1 });
  const ha = useQuery({ queryKey: ['ha-me'], queryFn: myRound.get, retry: (n, e) => (e as HAError).status !== 404 && n < 1 });
  const rounds = ha.data?.colleges ?? [];
  const first = user?.name.split(' ')[0] ?? '';
  const lbl = leaderLabel(leaderStatus);

  const actions: [string, ReactNode, string, string][] = [
    approved ? [`${BASE}/tasks`, <I.task key="t" />, 'Do a task', 'Send proof, share your link'] : ['/campus-leaders/apply', <I.school key="s" />, 'Lead your campus', leaderStatus === 'PENDING' ? 'Application in review' : 'Apply as a Campus Leader'],
    ['/events', <I.cal key="c" />, 'Find an event', `${live.length} upcoming`],
    ['/hackarena-2027', <I.trophy key="h" />, 'HackArena 2027', rounds.length ? 'Track your campus round' : haApplyState() === 'open' ? 'Campus applications open' : 'Campus rounds'],
    ['/account', <I.user key="u" />, 'Your profile', 'Account and settings'],
  ];

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="welcome">
        <div style={{ display: 'grid', gap: 10 }}>
          <span className="eyebrow">Good to see you, {first}</span>
          <h2>What would you like to <em>do</em> today?</h2>
          <p>
            {approved
              ? <>You&apos;re a Campus Leader{stats.data?.rank ? <> · <b style={{ color: 'var(--fg)' }}>#{stats.data.rank}</b> on the board</> : null}.</>
              : 'Events, HackArena and campus programs, all from one account.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 22, alignItems: 'center' }}>
          <div style={{ display: 'grid', gap: 2 }}><b style={{ fontSize: 34, fontFamily: 'var(--display)', fontWeight: 400 }}>{regs.data?.length ?? '–'}</b><small className="muted">events joined</small></div>
          {approved && <div style={{ display: 'grid', gap: 2 }}><b style={{ fontSize: 34, fontFamily: 'var(--display)', fontWeight: 400 }}>{stats.data?.verifiedTasks ?? '–'}</b><small className="muted">tasks verified</small></div>}
        </div>
      </div>

      <div className="actions">
        {actions.map(([to, ic, h, sub]) => (
          <button key={h} className="action" onClick={() => navigate(to)}><span className="ic">{ic}</span><b>{h}</b><span>{sub}</span></button>
        ))}
      </div>

      <div className="g21">
        <div className="panel">
          <header><h2>Live &amp; upcoming</h2><button className="mini-btn" onClick={() => navigate('/events')}>All events</button></header>
          <div className="list">
            {live.length ? live.map((e) => (
              <div key={e.kind + e.id} className="li" style={{ cursor: 'pointer' }} onClick={() => navigate(`/events/${e.slug}`)}>
                <span className="datebox"><small>{mon(e.startAt)}</small><b>{day(e.startAt)}</b></span>
                <div><b>{e.title}</b><small>{dateText(e)}{e.venue ? ` · ${e.venue}` : ''}</small></div>
                <span className={`st ${eventStatus(e) === 'live' ? 'live' : 'open'}`}>{eventStatus(e) === 'live' ? 'Live' : 'Upcoming'}</span>
              </div>
            )) : <p className="muted">Nothing upcoming right now. We&apos;ll post new events here.</p>}
          </div>
        </div>
        <div className="panel">
          <header><h2>Your applications</h2><button className="mini-btn" onClick={() => navigate(`${BASE}/apply`)}>Apply</button></header>
          <div className="list">
            {lbl && (
              <div className="li"><span className="ic" style={{ color: 'var(--accent)' }}><I.school /></span><div><b>Campus Leader</b><small>{user?.college || 'Campus Leaders'}</small></div><span className={`st ${lbl[1]}`}>{lbl[0]}</span></div>
            )}
            {rounds.map((c) => (
              <div key={c.id} className="li" style={{ cursor: 'pointer' }} onClick={() => navigate('/app/hackarena')}>
                <span className="ic" style={{ color: 'var(--accent)' }}><I.trophy /></span><div><b>HackArena campus round</b><small>{c.collegeName}</small></div><span className={`st ${c.stage === 'DECLINED' ? 'rejected' : c.stage === 'APPLIED' ? 'pending' : 'approved'}`}>{STAGE_LABEL[c.stage]}</span>
              </div>
            ))}
            {!lbl && rounds.length === 0 && <p className="muted">No applications yet. Lead your campus or bring HackArena to your college.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Events ──────────────────────────────────────────────────────────────────

const REG_LABEL: Record<MyRegistration['status'], [string, string]> = {
  CONFIRMED: ['Confirmed', 'approved'], CHECKED_IN: ['Checked in', 'approved'], PENDING_PAYMENT: ['Payment pending', 'pending'],
  CANCELLED: ['Cancelled', 'closed'], NO_SHOW: ['Missed', 'closed'], REFUNDED: ['Refunded', 'closed'],
};

function Events() {
  const navigate = useNavigate();
  const regs = useQuery({ queryKey: ['my-registrations'], queryFn: () => api.getMyRegistrations(), retry: 1 });
  const events = (useSiteEvents().data?.events ?? []).filter((e) => eventStatus(e) !== 'past').slice(0, 6);
  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="panel">
        <header><h2>Your registrations</h2></header>
        <div className="list">
          {regs.isLoading ? <p className="muted">Loading…</p> : (regs.data ?? []).length === 0 ? <p className="muted">You haven&apos;t registered for an event yet.</p> : regs.data!.map((r) => (
            <div key={r.id} className="li" style={{ cursor: 'pointer' }} onClick={() => navigate(`/events/ticket/${r.token}`)}>
              <span className="datebox"><small>{mon(r.event.startAt)}</small><b>{day(r.event.startAt)}</b></span>
              <div><b>{r.event.title}</b><small>{r.ticketType.name}{r.teamName ? ` · ${r.teamName}` : ''}</small></div>
              <span className={`st ${REG_LABEL[r.status][1]}`}>{REG_LABEL[r.status][0]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="toolbar"><h2 style={{ fontSize: 18, fontWeight: 600 }}>Coming up</h2><button className="mini-btn" onClick={() => navigate('/events')}>All events</button></div>
      {events.length ? <div className="ev-grid">{events.map((e) => <EventCard key={e.kind + e.id} e={e} />)}</div> : <p className="muted">Nothing upcoming right now.</p>}
    </div>
  );
}

// ── Tasks (approved Campus Leaders) ─────────────────────────────────────────

function NotLeader() {
  const navigate = useNavigate();
  const { leaderStatus } = useLeader();
  return (
    <div className="empty" style={{ justifyItems: 'start', textAlign: 'left' }}>
      <span className="eyebrow">Campus Leaders</span>
      <h3>{leaderStatus === 'PENDING' ? 'Your application is in review' : 'Tasks are for approved Campus Leaders'}</h3>
      <p>{leaderStatus === 'PENDING' ? "We'll email you once you're approved. Your tasks and points appear here then." : 'Apply to lead Ignite Room at your college. Once approved, your tasks and points show up here.'}</p>
      {leaderStatus !== 'PENDING' && <button className="btn btn-accent btn-sm" onClick={() => navigate('/campus-leaders/apply')}>Apply as a Campus Leader</button>}
    </div>
  );
}

function Tasks() {
  const { user } = useLeader();
  const copy = useCopy();
  const q = useQuery({ queryKey: ['tasks-mine'], queryFn: () => req<{ referralCode: string | null; tasks: MyTask[] }>('/tasks/mine') });
  const stats = useQuery({ queryKey: ['my-stats', user?.id], queryFn: () => api.getMyStats(user!.id), enabled: !!user, retry: 1 });
  const [open, setOpen] = useState<MyTask | null>(null);
  const tasks = q.data?.tasks ?? [];
  const code = q.data?.referralCode ?? user?.referralCode;
  const link = code ? `${SITE_URL}/ref/${code}` : '';
  const points = tasks.reduce((n, t) => n + t.progress.points, 0);
  const pending = tasks.reduce((n, t) => n + t.progress.pending, 0);
  const verified = tasks.reduce((n, t) => n + t.progress.verified, 0);
  const share = encodeURIComponent(`Join me on Ignite Room: ${link}`);

  if (q.isError) return <div className="empty"><h3>Couldn&apos;t load your tasks</h3><p>{(q.error as Error).message}</p></div>;
  const self = tasks.filter((t) => t.kind === 'SELF');
  const referral = tasks.filter((t) => t.kind !== 'SELF');

  const row = (t: MyTask) => {
    const s = t.latest?.status;
    return (
      <div key={t.id} className="task">
        <span className="pt">+{t.points}</span>
        <div>
          <b>{t.title}</b>
          <small>{t.description}{t.kind !== 'SELF' ? ` · ${t.progress.verified} verified, ${t.progress.pending} in review` : ''}</small>
        </div>
        {t.kind === 'SELF'
          ? (s === 'VERIFIED' ? <span className="st approved">Done</span> : s === 'PENDING' ? <span className="st pending">In review</span> : <button className="mini-btn pri" onClick={() => setOpen(t)}>{s === 'REJECTED' ? 'Send again' : 'Send proof'}</button>)
          : <button className="mini-btn" onClick={() => link && copy(link)}>Copy link</button>}
      </div>
    );
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="kpis">
        <div className="kpi hot"><small>Points from tasks</small><b>{points}</b><span>verified work only</span></div>
        <div className="kpi"><small>Verified</small><b>{verified}</b><span>submissions</span></div>
        <div className="kpi"><small>In review</small><b>{pending}</b><span>waiting on the team</span></div>
        <div className="kpi"><small>Rank</small><b>{stats.data?.rank ? `#${stats.data.rank}` : '–'}</b><span>Campus Leaders</span></div>
      </div>
      <div className="panel">
        <header><h2>Your referral link<small>people complete referral tasks through it</small></h2></header>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="copy" style={{ flex: '1 1 260px' }}>{link || 'Not available yet'} {link && <button onClick={() => copy(link)}>Copy</button>}</span>
          {link && <a className="mini-btn" href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {link && <a className="mini-btn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
          {link && <a className="mini-btn" href={`https://twitter.com/intent/tweet?text=${share}`} target="_blank" rel="noopener noreferrer">X</a>}
        </div>
      </div>
      {q.isLoading ? <p className="muted">Loading your tasks…</p> : tasks.length === 0 ? <div className="empty"><h3>No tasks yet</h3><p>New tasks appear here as soon as the team adds them.</p></div> : (
        <>
          {self.length > 0 && <div className="panel"><header><h2>Do it yourself<small>complete it, then send proof</small></h2></header><div style={{ display: 'grid', gap: 10 }}>{self.map(row)}</div></div>}
          {referral.length > 0 && <div className="panel"><header><h2>Share with your campus<small>people complete these through your link</small></h2></header><div style={{ display: 'grid', gap: 10 }}>{referral.map(row)}</div></div>}
        </>
      )}
      <ProofDrawer task={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function ProofDrawer({ task, onClose }: { task: MyTask | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [proofUrl, setProofUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = () => { onClose(); setProofUrl(''); setNotes(''); setFile(null); setError(''); };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!task) return;
    if (!proofUrl.trim() && !file) return setError('Add a link or a screenshot as proof.');
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      if (proofUrl.trim()) fd.append('proofUrl', proofUrl.trim());
      if (notes.trim()) fd.append('notes', notes.trim());
      if (file) fd.append('screenshot', file);
      const t = localStorage.getItem('ignite_token') || sessionStorage.getItem('ignite_token');
      const res = await fetch(`${API_BASE}/tasks/${task.id}/self`, { method: 'POST', headers: t ? { Authorization: `Bearer ${t}` } : {}, body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.message || `Could not submit (${res.status})`);
      qc.invalidateQueries({ queryKey: ['tasks-mine'] });
      toast('Proof sent for review');
      close();
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer
      open={!!task}
      title={task ? `Send proof · ${task.title}` : ''}
      onClose={close}
      footer={<><button className="btn btn-ghost btn-sm" onClick={close}>Cancel</button><button className="btn btn-accent btn-sm" onClick={() => submit()} disabled={busy}>{busy ? 'Sending…' : 'Send proof'}</button></>}
    >
      {task && (
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          <p className="muted" style={{ fontSize: 14.5 }}>{task.description} · <b style={{ color: 'var(--fg)' }}>{task.points} pts</b></p>
          {task.instructions && <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{task.instructions}</p>}
          {task.sampleImageUrl && (
            <div className="field"><label>Example of good proof</label><a href={task.sampleImageUrl} target="_blank" rel="noopener noreferrer"><img src={task.sampleImageUrl} alt="Example proof" style={{ maxHeight: 200, borderRadius: 10, border: '1px solid var(--line2)' }} /></a></div>
          )}
          <Field id="pf-url" label="Proof link" value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder="https://…" />
          <Field id="pf-file" label="Screenshot (optional)">
            <input id="pf-file" type="file" accept="image/png,image/jpeg" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
          <Field id="pf-notes" label="Notes (optional)"><textarea id="pf-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} /></Field>
          {error && <p style={{ fontSize: 13.5, color: 'var(--red-soft)' }}>{error}</p>}
        </form>
      )}
    </Drawer>
  );
}

// ── Apply ───────────────────────────────────────────────────────────────────

function Apply() {
  const navigate = useNavigate();
  const { leaderStatus } = useLeader();
  const [lead, setLead] = useState(false);
  const ha = useQuery({ queryKey: ['ha-me'], queryFn: myRound.get, retry: (n, e) => (e as HAError).status !== 404 && n < 1 });
  const round = (ha.data?.colleges ?? []).find((c) => c.stage !== 'DECLINED');
  const lbl = leaderLabel(leaderStatus);
  const cards: { ic: ReactNode; h: string; p: string; status?: [string, string]; go: () => void }[] = [
    { ic: <I.school />, h: 'Campus Leader', p: 'Lead Ignite Room on your campus: events, tasks and points.', status: lbl ?? undefined, go: () => navigate(leaderStatus === 'APPROVED' ? `${BASE}/tasks` : '/campus-leaders/apply') },
    { ic: <I.trophy />, h: 'HackArena campus round', p: 'Host a HackArena 2027 campus round at your college.', status: round ? [STAGE_LABEL[round.stage], round.stage === 'APPLIED' ? 'pending' : 'approved'] : undefined, go: () => navigate(round ? '/app/hackarena' : '/hackarena-2027/apply') },
    { ic: <I.pin />, h: 'City Chapter Lead', p: "Run your city's chapter, its meetups and build days.", go: () => setLead(true) },
    { ic: <I.globe />, h: 'Start a city chapter', p: "Bring Ignite Room to a city that doesn't have a chapter yet.", go: () => navigate('/chapters') },
  ];
  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="applycards">
        {cards.map((c) => (
          <button key={c.h} className="applycard" onClick={c.go}>
            <span className="ic" style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--accent-soft)', color: 'var(--accent)' }}>{c.ic}</span>
            <h3>{c.h}</h3>
            <p>{c.p}</p>
            {c.status ? <span className={`st ${c.status[1]}`} style={{ justifySelf: 'start' }}>{c.status[0]}</span> : <span style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600 }}>Apply →</span>}
          </button>
        ))}
      </div>
      <EnquiryDrawer cfg={CHAPTER_LEAD} open={lead} onClose={() => setLead(false)} />
    </div>
  );
}

// ── Leaderboard (approved Campus Leaders) ───────────────────────────────────

function Board() {
  const { user } = useLeader();
  const q = useQuery({ queryKey: ['leaderboard'], queryFn: () => api.getLeaderboard(), retry: 1 });
  const rows = (q.data ?? []).slice(0, 50);
  return (
    <div className="dt">
      <div className="r h" style={{ gridTemplateColumns: '60px 1fr 120px 120px' }}><span>Rank</span><span>Campus Leader</span><span>Tasks</span><span style={{ textAlign: 'right' }}>Score</span></div>
      {q.isLoading ? <div className="r"><span className="muted">Loading…</span></div> : rows.map((r) => (
        <div key={r.ambassadorId} className="r" style={{ gridTemplateColumns: '60px 1fr 120px 120px', background: r.ambassadorId === user?.id ? 'var(--accent-soft)' : undefined }}>
          <span className="muted">#{r.rank}</span>
          <span className="who"><span className="avatar c2">{initials(r.ambassadorName)}</span><b>{r.ambassadorName}{r.ambassadorId === user?.id ? ' (you)' : ''}</b></span>
          <span>{r.verifiedTasks}</span>
          <span style={{ textAlign: 'right', fontWeight: 600 }}>{r.totalScore}</span>
        </div>
      ))}
    </div>
  );
}
