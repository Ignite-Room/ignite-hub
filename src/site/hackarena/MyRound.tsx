import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSEO } from '@/hooks/use-seo';
import AppShell, { type ShellNavItem } from '../AppShell';
import { Countdown, Field, I, fmtD, fmtWhen, useCopy, useToast } from '../ui';
const HA_PATH = '/hackarena-2027';
const APPLY_PATH = '/hackarena-2027/apply';
const MY_ROUND_PATH = '/app/hackarena';
import { CHECKLIST, PUBLIC_STATUS, STAGES, STAGE_LABEL, myRound, needsFacultyCheck, stageIndex, type College } from './api';
import { haApplyState, missing } from '../data';

// The signed-in member's HackArena campus round, inside their own dashboard.
// Anyone can apply; there is no separate college login.

type View = 'overview' | 'setup' | 'shortlist' | 'reports' | 'resources' | 'messages';
const TITLES: Record<View, string> = {
  overview: 'Campus round', setup: 'Round setup', shortlist: 'Top teams', reports: 'Event report', resources: 'Resources', messages: 'Messages',
};

const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

function Stepper({ c }: { c: College }) {
  const i = stageIndex(c.stage);
  return (
    <div className="stepper">
      {STAGES.map((s, k) => (
        <div key={s} className={i > k ? 'done' : i === k ? 'cur' : ''}><i>{i > k ? '✓' : k + 1}</i><span>{STAGE_LABEL[s]}</span></div>
      ))}
    </div>
  );
}

export default function MyRound() {
  const { view: v } = useParams();
  const view = (v && v in TITLES ? v : 'overview') as View;
  useSEO({ title: `${TITLES[view]} · HackArena 2027 | Ignite Room`, description: 'Track your HackArena 2027 campus round.', noindex: true });
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['ha-me'], queryFn: myRound.get });
  const c = q.data?.colleges.find((x) => x.stage !== 'DECLINED') ?? q.data?.colleges[0];
  const go = (to: View) => navigate(to === 'overview' ? MY_ROUND_PATH : `${MY_ROUND_PATH}/${to}`);

  const nav: ShellNavItem[] = [
    { to: '/home', label: 'Home', icon: <I.home />, exact: true },
    { to: '/events', label: 'Events', icon: <I.cal />, exact: true },
    { to: MY_ROUND_PATH, label: 'Campus round', icon: <I.trophy />, exact: true },
    ...(c && c.stage !== 'DECLINED'
      ? [
          { to: `${MY_ROUND_PATH}/setup`, label: 'Round setup', icon: <I.cal /> },
          { to: `${MY_ROUND_PATH}/shortlist`, label: 'Top teams', icon: <I.people /> },
          { to: `${MY_ROUND_PATH}/reports`, label: 'Event report', icon: <I.form /> },
          { to: `${MY_ROUND_PATH}/resources`, label: 'Resources', icon: <I.link /> },
          { to: `${MY_ROUND_PATH}/messages`, label: 'Messages', icon: <I.bell /> },
        ]
      : []),
    { to: '/account', label: 'Account', icon: <I.user />, exact: true },
  ];

  let content: ReactNode;
  if (q.isLoading) content = <p className="muted">Loading…</p>;
  else if (q.isError && missing(q.error)) content = <NoApplication appsOpen={false} />;
  else if (q.isError) content = <div className="empty"><h3>Couldn't load your round</h3><p>{(q.error as Error).message}</p></div>;
  else if (!c) content = <NoApplication appsOpen={(q.data?.settings.appsOpen ?? true) && haApplyState() === 'open'} />;
  else if (c.stage === 'DECLINED') content = <Declined c={c} appsOpen={q.data?.settings.appsOpen ?? true} />;
  else if (view === 'setup') content = <Setup c={c} />;
  else if (view === 'shortlist') content = <Shortlist c={c} />;
  else if (view === 'reports') content = <Reports c={c} />;
  else if (view === 'resources') content = <Resources c={c} resources={q.data?.settings.resources ?? []} />;
  else if (view === 'messages') content = <Messages c={c} />;
  else content = <Overview c={c} go={go} />;

  return (
    <AppShell tag="MEMBER" title={c ? `${TITLES[view]}${view === 'overview' ? ` · ${c.collegeName}` : ''}` : 'Campus round'} nav={nav} siteLink={HA_PATH}>
      {content}
    </AppShell>
  );
}

function NoApplication({ appsOpen }: { appsOpen: boolean }) {
  const navigate = useNavigate();
  return (
    <>
      <div className="welcome">
        <div style={{ display: 'grid', gap: 10 }}>
          <span className="eyebrow">HackArena 2027 · Campus Edition</span>
          <h2>Bring HackArena <em>to your campus.</em></h2>
          <p>Faculty or student, anyone can apply to host a campus round between 10 Feb and 25 Apr 2027. We confirm a Dean, HOD or faculty coordinator backs it before approving.</p>
        </div>
        {appsOpen ? <button className="btn btn-accent" onClick={() => navigate(APPLY_PATH)}>Apply for a campus round</button> : haApplyState() === 'soon' && <span className="tag-s">Applications open soon</span>}
      </div>
      <div className="panel">
        <header><h2>How it works</h2></header>
        <div className="check">
          {['Apply with your college details', 'Ignite Room reviews it and confirms faculty backing', 'Confirm your date, download banners, create your Nymble page', 'Hold the round, then submit your top 20 teams', 'Send the reels, event report and feedback form'].map((x, i) => (
            <div key={x}><span className="tick">{i + 1}</span><span>{x}</span><span /></div>
          ))}
        </div>
      </div>
    </>
  );
}

function Declined({ c, appsOpen }: { c: College; appsOpen: boolean }) {
  const navigate = useNavigate();
  return (
    <div className="panel">
      <header><h2>{c.collegeName}</h2><span className="st rejected">not approved</span></header>
      <p className="muted">We couldn't take this campus round forward for HackArena 2027.{c.decisionNote ? '' : ' Reply to our email if you have questions.'}</p>
      {c.decisionNote && <div className="msg" style={{ maxWidth: 'none' }}><small>Ignite Room</small><span>{c.decisionNote}</span></div>}
      {appsOpen && <div><button className="btn btn-ghost btn-sm" onClick={() => navigate(APPLY_PATH)}>Apply again</button></div>}
    </div>
  );
}

function Overview({ c, go }: { c: College; go: (v: View) => void }) {
  const i = stageIndex(c.stage);
  const p = c.publicStatus ? PUBLIC_STATUS[c.publicStatus][0] : 'Not on the website yet';
  const roundDay = !!c.roundDate && todayIST() >= c.roundDate;
  const todo: [boolean, string, View | null][] = [
    [i === 0 && needsFacultyCheck(c), 'We’re confirming faculty backing with your college. Reply to our email if we reach out.', null],
    [i === 0, 'Wait for Ignite Room to review your application', null],
    [i >= 1 && i < 3 && !c.dateConfirmed, 'Confirm your round date and venue', 'setup'],
    [i >= 1 && i < 3, 'Download the banners and poster templates', 'resources'],
    [i >= 1 && i < 3 && !c.nymbleUrl, 'Create your event on Nymble as an organizer and paste the link', 'setup'],
    [!!c.nymbleUrl && !c.linkLive && i < 3, 'Wait for Ignite Room to verify your Nymble link', null],
    [i === 2 && !roundDay, 'Share your campus page with students', 'resources'],
    [i === 2 && roundDay, 'Submit your top teams on Nymble and here, the same day', 'shortlist'],
    [i === 3 && !c.reportsAt, 'Send reels, the event report and feedback within 2 days', 'reports'],
  ];
  const items = todo.filter((t) => t[0]);
  const last = c.messages?.filter((m) => m.fromAdmin).slice(-1)[0];
  return (
    <>
      <div className="welcome">
        <div style={{ display: 'grid', gap: 10 }}>
          <span className="eyebrow">HackArena 2027 · Campus round</span>
          <h2>{i >= 1 ? <>Approved. <em>Let's set up your round.</em></> : <>Application <em>under review.</em></>}</h2>
          <p>
            Round date: <b style={{ color: 'var(--fg)' }}>{c.roundDate ? fmtD(c.roundDate) : 'not set'}</b>{c.roundDate && !c.dateConfirmed ? ' (tentative)' : ''} · Website card: <b style={{ color: 'var(--fg)' }}>{p}</b>
          </p>
        </div>
        {c.roundDate && i >= 1 && i < 3 && (
          <div className="cdcard" style={{ padding: 16, minWidth: 280 }}><span className="eyebrow">Your round in</span><Countdown to={`${c.roundDate}T09:00:00+05:30`} /></div>
        )}
      </div>
      <div className="panel"><header><h2>Progress</h2></header><Stepper c={c} /></div>
      <div className="g21">
        <div className="panel">
          <header><h2>What you need to do</h2></header>
          <div className="check">
            {items.length ? items.map((t) => (
              <div key={t[1]}>
                <span className="tick" />
                <span>{t[1]}</span>
                {t[2] ? <button className="mini-btn pri" onClick={() => go(t[2]!)}>Do it</button> : <span className="st pending">waiting</span>}
              </div>
            )) : <p className="muted">Nothing pending. 🎉</p>}
          </div>
        </div>
        <div className="panel">
          <header><h2>From Ignite Room</h2><button className="mini-btn" onClick={() => go('messages')}>All messages</button></header>
          {last ? <div className="msg" style={{ maxWidth: 'none' }}><small>{last.authorName} · {fmtWhen(last.createdAt)}</small><span>{last.body}</span></div> : <p className="muted">No messages yet.</p>}
        </div>
      </div>
      <div className="panel">
        <header><h2>Full checklist</h2></header>
        <div className="check">
          {CHECKLIST.map((k, n) => (
            <div key={k}><span className={`tick${c.checklist[n] ? ' y' : ''}`}>{c.checklist[n] ? '✓' : ''}</span><span>{c.checklist[n] ? <s>{k}</s> : k}</span><span /></div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Saves through one of the myRound endpoints and refreshes the cache. */
function useSave() {
  const qc = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    run: async (fn: () => Promise<{ college: College }>, ok: string) => {
      setBusy(true);
      try {
        const { college } = await fn();
        qc.setQueryData(['ha-me'], (d: { colleges: College[] } | undefined) => (d ? { ...d, colleges: d.colleges.map((x) => (x.id === college.id ? college : x)) } : d));
        toast(ok);
        return true;
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Something went wrong');
        return false;
      } finally {
        setBusy(false);
      }
    },
  };
}

function Locked({ children }: { children: ReactNode }) {
  return <div className="hint"><I.shield size={18} /><span>{children}</span></div>;
}

function Setup({ c }: { c: College }) {
  const i = stageIndex(c.stage);
  const save = useSave();
  const [date, setDate] = useState(c.roundDate || '');
  const [venue, setVenue] = useState(c.venue);
  const [teams, setTeams] = useState(String(c.expectedTeams));
  const [link, setLink] = useState(c.nymbleUrl || '');
  const open = i >= 1 && i < 3;
  const linkChip = c.linkLive ? <span className="linkst live">● Live</span> : c.nymbleUrl ? <span className="linkst wait">● Submitted · we're verifying</span> : <span className="linkst none">○ Not set</span>;

  return (
    <>
      {!open && <Locked>{i < 1 ? 'Round setup opens once your application is approved.' : 'Your round has happened, so these details are locked.'}</Locked>}
      <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); save.run(() => myRound.setup(c.id, { roundDate: date, venue, expectedTeams: Number(teams) }), 'Date confirmed. Ignite Room has been notified.'); }}>
        <header><h2>Round details</h2><span className={`st ${c.dateConfirmed ? 'approved' : 'pending'}`}>{c.dateConfirmed ? 'date confirmed' : 'date tentative'}</span></header>
        <div className="fgrid">
          <Field id="pdate" label="Round date (10 Feb – 25 Apr 2027)" type="date" min="2027-02-10" max="2027-04-25" value={date} onChange={(e) => setDate(e.target.value)} disabled={!open} />
          <Field id="venue" label="Venue" value={venue} onChange={(e) => setVenue(e.target.value)} disabled={!open} maxLength={160} />
          <Field id="teams" label="Expected teams" type="number" min={20} value={teams} onChange={(e) => setTeams(e.target.value)} disabled={!open} />
        </div>
        <div><button className="btn btn-accent btn-sm" type="submit" disabled={!open || save.busy}>Confirm date &amp; venue</button></div>
      </form>
      <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); save.run(() => myRound.link(c.id, link.trim()), "Link submitted. We'll verify it and switch on Register."); }}>
        <header><h2>Nymble registration page</h2>{linkChip}</header>
        <div className="check">
          {[
            `Sign up on Nymble as an organizer and create a private event named “HackArena 2027 · ${c.collegeName}”`,
            'Set team size 2–5 and limit it to students of your college',
            'Turn on check-in for the round day',
            'Paste the link below. We approve it on Nymble, verify it, and switch on Register on the website.',
          ].map((x, k) => (
            <div key={x}><span className={`tick${(k < 3 && c.nymbleUrl) || (k === 3 && c.linkLive) ? ' y' : ''}`}>{k + 1}</span><span>{x}</span><span /></div>
          ))}
        </div>
        <Field id="plink" label="Nymble link" type="url" placeholder="https://nymble.app/e/…" value={link} onChange={(e) => setLink(e.target.value)} disabled={!open} />
        <div><button className="btn btn-accent btn-sm" type="submit" disabled={!open || save.busy || !link.trim()}>{c.nymbleUrl ? 'Update link' : 'Submit for verification'}</button></div>
      </form>
    </>
  );
}

function Shortlist({ c }: { c: College }) {
  const save = useSave();
  const [checked, setChecked] = useState(c.checkedInTeams ? String(c.checkedInTeams) : '');
  const [teams, setTeams] = useState(c.shortlist.join('\n'));
  const n = Number(checked) || 0;
  const allowed = n < 20 ? 0 : Math.min(20, Math.floor(n * 0.2));
  const names = teams.split('\n').map((t) => t.trim()).filter(Boolean);
  const roundDay = !!c.roundDate && todayIST() >= c.roundDate;
  const open = (c.stage === 'LIVE' || c.stage === 'ROUND_DONE') && roundDay;
  return (
    <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); save.run(() => myRound.shortlist(c.id, { checkedInTeams: n, teams: names }), 'Top teams submitted'); }}>
      <header><h2>Top teams after your round</h2><span className={`st ${c.shortlist.length ? 'approved' : open ? 'open' : 'closed'}`}>{c.shortlist.length ? 'submitted' : open ? 'open' : 'opens on round day'}</span></header>
      <div className="hint"><I.trophy size={18} /><span>Shortlist <b>20% of checked-in teams, up to 20</b>, and announce it the same day. A round needs at least <b>20 checked-in teams</b> to be valid. Shortlist the same teams on <b>Nymble</b> so they can submit their prototypes.</span></div>
      <div className="fgrid">
        <Field id="checked" label="Teams checked in" type="number" min={20} value={checked} onChange={(e) => setChecked(e.target.value)} disabled={!open} />
        <Field id="allowed" label="You can shortlist" value={n ? (n < 20 ? 'Needs 20+ checked-in teams' : `${allowed} teams`) : '—'} readOnly />
        <Field id="teams2" full label={`Shortlisted team names, one per line (${names.length}${allowed ? ` of ${allowed}` : ''})`}>
          <textarea id="teams2" value={teams} onChange={(e) => setTeams(e.target.value)} placeholder={'Team Ember\nByte Brigade'} disabled={!open} style={{ minHeight: 220 }} />
        </Field>
      </div>
      <div><button className="btn btn-accent btn-sm" type="submit" disabled={!open || save.busy || !names.length || n < 20 || names.length > allowed}>{c.shortlist.length ? 'Update top teams' : 'Submit top teams'}</button></div>
    </form>
  );
}

function Reports({ c }: { c: College }) {
  const save = useSave();
  const [f, setF] = useState({ reelsUrl: c.reelsUrl || '', reportUrl: c.reportUrl || '', photosUrl: c.photosUrl || '', reportNotes: c.reportNotes || '', feedbackShared: c.feedbackShared });
  const open = stageIndex(c.stage) >= 3;
  return (
    <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); save.run(() => myRound.reports(c.id, f), 'Report submitted. Thank you!'); }}>
      <header><h2>Due within 2 days of your round</h2><span className={`st ${c.reportsAt ? 'approved' : 'pending'}`}>{c.reportsAt ? 'received' : 'not yet'}</span></header>
      {!open && <Locked>The report opens once you've submitted your top teams.</Locked>}
      <div className="fgrid">
        <Field id="reels" full label="Recap reels (Instagram or Drive link)" type="url" value={f.reelsUrl} onChange={(e) => setF({ ...f, reelsUrl: e.target.value })} disabled={!open} />
        <Field id="report" full label="Event report (Drive or PDF link)" type="url" value={f.reportUrl} onChange={(e) => setF({ ...f, reportUrl: e.target.value })} disabled={!open} />
        <Field id="photos" full label="Photos folder (optional)" type="url" value={f.photosUrl} onChange={(e) => setF({ ...f, photosUrl: e.target.value })} disabled={!open} />
        <Field id="notes" full label="Anything to add? (optional)">
          <textarea id="notes" value={f.reportNotes} onChange={(e) => setF({ ...f, reportNotes: e.target.value })} disabled={!open} />
        </Field>
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5 }}>
        <input type="checkbox" checked={f.feedbackShared} onChange={(e) => setF({ ...f, feedbackShared: e.target.checked })} disabled={!open} style={{ accentColor: 'var(--accent)', width: 18, height: 18 }} /> We've shared the participant feedback form
      </label>
      <div><button className="btn btn-accent btn-sm" type="submit" disabled={!open || save.busy}>{c.reportsAt ? 'Update report' : 'Submit report'}</button></div>
    </form>
  );
}

function Resources({ c, resources }: { c: College; resources: { title: string; desc: string; url: string }[] }) {
  const copy = useCopy();
  const navigate = useNavigate();
  const url = `${window.location.origin}/hackarena-2027/campus/${c.slug}`;
  return (
    <>
      {stageIndex(c.stage) < 1 && <Locked>Banners and templates are here for you once your round is approved.</Locked>}
      <div className="applycards">
        {resources.map((r) => (
          <a key={r.title} className="applycard" href={stageIndex(c.stage) >= 1 ? r.url : undefined} target="_blank" rel="noopener noreferrer" style={{ opacity: stageIndex(c.stage) >= 1 ? 1 : 0.5 }}>
            <span className="ic" style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--accent-soft)', color: 'var(--accent)' }}><I.form size={20} /></span>
            <h3>{r.title}</h3>
            <p>{r.desc}</p>
            <span style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600 }}>Download →</span>
          </a>
        ))}
        {!resources.length && <p className="muted">Resources are being uploaded. Check back soon.</p>}
      </div>
      <div className="panel">
        <header><h2>Your public page</h2></header>
        <p className="muted">Share this in college WhatsApp groups once registrations are open.</p>
        <span className="copy" style={{ justifySelf: 'start' }}>{url.replace(/^https?:\/\//, '')} <button type="button" onClick={() => copy(url)}>Copy</button></span>
        {c.publicStatus && <button className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }} onClick={() => navigate(`/hackarena-2027/campus/${c.slug}`)}>Preview page</button>}
      </div>
    </>
  );
}

function Messages({ c }: { c: College }) {
  const save = useSave();
  const [m, setM] = useState('');
  const msgs = c.messages ?? [];
  useEffect(() => {
    document.querySelector('.ir .msgs')?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [msgs.length]);
  return (
    <div className="panel">
      <div className="msgs">
        {msgs.length ? msgs.map((x) => (
          <div key={x.id} className={`msg${x.fromAdmin ? '' : ' me'}`}><small>{x.authorName} · {fmtWhen(x.createdAt)}</small><span style={{ whiteSpace: 'pre-wrap' }}>{x.body}</span></div>
        )) : <p className="muted">No messages yet.</p>}
      </div>
      <form
        style={{ display: 'grid', gap: 10, borderTop: '1px solid var(--line)', paddingTop: 16 }}
        onSubmit={async (e: FormEvent) => { e.preventDefault(); if (m.trim() && (await save.run(() => myRound.message(c.id, m.trim()), 'Message sent'))) setM(''); }}
      >
        <Field id="pm" label="Message Ignite Room"><textarea id="pm" value={m} onChange={(e) => setM(e.target.value)} placeholder="Ask anything about your round" maxLength={4000} /></Field>
        <div><button className="btn btn-accent btn-sm" type="submit" disabled={save.busy || !m.trim()}>Send</button></div>
      </form>
    </div>
  );
}
