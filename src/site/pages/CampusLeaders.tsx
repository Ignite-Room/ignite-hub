import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useSEO } from '@/hooks/use-seo';
import { useAuth } from '@/lib/auth-context';
import { req } from '../hackarena/api';
import { Field, useLifts } from '../ui';
import { Arrow, ICON, Page, PageHero } from './parts';

// Campus Leaders (formerly the Campus Ambassador Program), in the new design.
// No separate login: people sign in with their normal Ignite Room account,
// then apply here; once approved they get the campus leader dashboard.

export const LEADERS_PATH = '/campus-leaders';
const APPLY_PATH = `${LEADERS_PATH}/apply`;
const DASHBOARD = '/ambassador/dashboard';

interface PublicTask { id: string; title: string; description: string; points: number }

const PERKS = [
  { ic: ICON.flag, h: 'Lead your campus', p: 'Run Ignite Room on your campus: events, workshops and the community around them.' },
  { ic: ICON.star, h: 'Earn points for real work', p: 'Every task carries points. Verified work moves you up, and top leaders get rewards and recognition.' },
  { ic: ICON.people, h: 'Build your network', p: 'Work with builders, mentors and teams across campuses and city chapters.' },
  { ic: ICON.tag, h: 'Perks and certificates', p: 'Merch, certificates, and early access to Ignite Room events like HackArena.' },
];

const STEPS = [
  ['Sign in', 'Use your Ignite Room account, or create one for free.'],
  ['Apply', 'Tell us your college. It takes a minute.'],
  ['Get approved', 'We review applications and email you when you are in.'],
  ['Do tasks', 'Some you do yourself and send proof; others you share with your campus.'],
  ['Climb', 'Verified tasks add points. Keep going, and lead your campus.'],
];

const FAQ: [string, string][] = [
  ['Who can be a Campus Leader?', 'Any college student in India who wants to build the tech community on their campus. No prior experience needed.'],
  ['Do I need a separate account?', 'No. Sign in with your normal Ignite Room account and apply from this page. Your campus leader dashboard appears once you are approved.'],
  ['How do points work?', 'Each task has its own points. Self tasks (like opening a campus chapter) you complete yourself and send proof; referral tasks are completed by people through your link. Points count once we verify them.'],
  ['Is there a cost?', 'No. It is free to apply and free to take part.'],
];

export default function CampusLeadersPage() {
  useSEO({ title: 'Campus Leaders · Ignite Room', description: 'Lead Ignite Room at your college. Sign in, apply, complete tasks and earn points as a Campus Leader.', path: LEADERS_PATH });
  const navigate = useNavigate();
  const { user } = useAuth();
  const tasks = useQuery({ queryKey: ['public-tasks'], queryFn: () => req<PublicTask[]>('/tasks'), staleTime: 60_000, retry: 1 });
  useLifts(tasks.data?.length);
  const approved = user?.role === 'AMBASSADOR' && user.accountStatus === 'APPROVED';

  return (
    <Page>
      <PageHero
        eyebrow="Campus Leaders"
        title={<>Lead Ignite Room <em>at your campus</em>.</>}
        lede="Bring Ignite Room to your college. Run events, grow the builder community on campus, complete tasks and earn points for it."
      >
        <div className="hero-ctas" style={{ justifyContent: 'flex-start' }}>
          {approved ? (
            <button className="btn btn-accent" onClick={() => navigate(DASHBOARD)}>Open your dashboard <Arrow /></button>
          ) : (
            <button className="btn btn-accent" onClick={() => navigate(APPLY_PATH)}>Apply as a Campus Leader <Arrow /></button>
          )}
          {!user && <button className="btn btn-ghost" onClick={() => navigate('/login', { state: { from: { pathname: APPLY_PATH } } })}>Sign in</button>}
        </div>
      </PageHero>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Why lead</span><h2>More than a <em>title</em>.</h2></div>
          <div className="promise">{PERKS.map((x) => <div key={x.h}>{x.ic}<h4>{x.h}</h4><p>{x.p}</p></div>)}</div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">How it works</span><h2>From sign-in to <em>leading your campus</em>.</h2></div>
          <div className="steps">
            {STEPS.map(([h, p], i) => <div key={h} className={`step${i === 1 ? ' hl' : ''}`}><span className="n">0{i + 1}</span><h4>{h}</h4><p>{p}</p></div>)}
          </div>
        </div>
      </section>

      {(tasks.data?.length ?? 0) > 0 && (
        <section className="block" style={{ paddingTop: 10 }}>
          <div className="wrap">
            <div className="sec-head lift"><span className="eyebrow">Open tasks</span><h2>What leaders are <em>working on</em>.</h2><p className="lede">A few of the tasks open right now. Approved leaders see every task, with points, in their dashboard.</p></div>
            <div className="prog-grid">
              {tasks.data!.slice(0, 6).map((t) => (
                <article key={t.id} className="card prog lift">
                  <div className="ic">{ICON.check}</div>
                  <h3>{t.title}</h3>
                  <p>{t.description}</p>
                  <div className="foot"><span className="muted">Task</span><span className="tag-s g">{t.points} pt{t.points === 1 ? '' : 's'}</span></div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap" style={{ maxWidth: 900 }}>
          <div className="sec-head"><span className="eyebrow">FAQ</span><h2>Questions <em>leaders ask</em>.</h2></div>
          {FAQ.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="cta-band">
            <span className="eyebrow">Campus Leaders</span>
            <h2 style={{ marginTop: 18 }}>Ready to <em>lead your campus</em>?</h2>
            <p className="lede" style={{ margin: '0 auto 30px' }}>Sign in with your Ignite Room account and apply. It takes a minute.</p>
            <div className="hero-ctas">
              <button className="btn btn-primary" onClick={() => navigate(approved ? DASHBOARD : APPLY_PATH)}>{approved ? 'Open your dashboard' : 'Apply as a Campus Leader'}</button>
            </div>
          </div>
        </div>
      </section>
    </Page>
  );
}

// ── Apply (inside the site, after signing in) ────────────────────────────────

export function CampusLeaderApply() {
  useSEO({ title: 'Apply as a Campus Leader · Ignite Room', description: 'Apply to lead Ignite Room at your college.', path: APPLY_PATH, noindex: true });
  const { user, loading, applyAmbassador } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [f, setF] = useState({ college: user?.college ?? '', enrollmentId: '', phone: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (f.college.trim().length < 2) x.college = 'Enter your college';
    if (f.enrollmentId.trim().length < 2) x.enrollmentId = 'Enter your enrollment or roll number';
    if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10))) x.phone = 'Enter a valid 10-digit mobile number';
    setErr(x);
    if (Object.keys(x).length) return;
    setError('');
    setBusy(true);
    try {
      await applyAmbassador({ college: f.college.trim(), enrollmentId: f.enrollmentId.trim(), phone: f.phone.replace(/\D/g, '').slice(-10) });
    } catch (x2) {
      setError(x2 instanceof Error ? x2.message : 'Could not submit. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  let card;
  if (loading) {
    card = <p className="muted">Loading…</p>;
  } else if (!user) {
    card = (
      <div className="auth-card">
        <h1>Sign in <em>to apply.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>Campus Leaders use their normal Ignite Room account. Sign in, or create one for free, and you&apos;ll come straight back here.</p>
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} onClick={() => navigate('/login', { state: { from: { pathname: location.pathname } } })}>Sign in →</button>
        <p className="muted" style={{ fontSize: 14 }}>New here? <Link to="/signup" state={{ from: { pathname: location.pathname } }} style={{ color: 'var(--fg)', fontWeight: 600 }}>Create a free account</Link></p>
      </div>
    );
  } else if (user.role === 'ADMIN') {
    card = (
      <div className="auth-card">
        <h1>You&apos;re an <em>admin.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>Admin accounts already have full access, including the campus leader tools.</p>
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} onClick={() => navigate('/ambassador/admin')}>Open admin →</button>
      </div>
    );
  } else if (user.role === 'AMBASSADOR' && user.accountStatus === 'APPROVED') {
    card = (
      <div className="auth-card">
        <h1>You&apos;re a <em>Campus Leader.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>Your tasks, points and referral link are in your dashboard.</p>
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} onClick={() => navigate(DASHBOARD)}>Open your dashboard →</button>
      </div>
    );
  } else if (user.role === 'AMBASSADOR' && user.accountStatus === 'PENDING') {
    card = (
      <div className="auth-card">
        <h1>Application <em>received.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>We&apos;re reviewing it and will email {user.email} once you&apos;re approved. Your dashboard unlocks then.</p>
        <button className="btn btn-ghost" style={{ justifyContent: 'center' }} onClick={() => navigate(LEADERS_PATH)}>Back to Campus Leaders</button>
      </div>
    );
  } else {
    const rejected = user.role === 'AMBASSADOR' && user.accountStatus === 'REJECTED';
    card = (
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Lead your <em>campus.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>
          {rejected ? 'Your last application wasn’t approved. You can apply again.' : `Applying as ${user.name} (${user.email}).`}
        </p>
        {error && <p role="alert" style={{ fontSize: 14, color: 'var(--red-soft)', padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,90,90,.3)', background: 'rgba(255,90,90,.08)' }}>{error}</p>}
        <Field id="cl-college" label="College" value={f.college} onChange={set('college')} error={err.college} placeholder="Full name of your college" maxLength={160} />
        <Field id="cl-roll" label="Enrollment / roll number" value={f.enrollmentId} onChange={set('enrollmentId')} error={err.enrollmentId} maxLength={60} />
        <Field id="cl-phone" label="Mobile number" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} error={err.phone} placeholder="10-digit mobile" maxLength={16} />
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} type="submit" disabled={busy}>{busy ? 'Sending…' : 'Apply as a Campus Leader →'}</button>
      </form>
    );
  }

  return (
    <Page>
      <section className="auth">
        <div className="auth-art">
          <img src="/site/photos/masters-union-session.jpg" alt="" style={{ objectPosition: 'center 60%' }} />
          <div style={{ display: 'grid', gap: 14 }}>
            <span className="eyebrow" style={{ color: '#ffb3c3' }}>Campus Leaders</span>
            <h2>Lead Ignite Room <em>at your campus.</em></h2>
            <p className="muted" style={{ maxWidth: '42ch' }}>Run events, grow the community, complete tasks and earn points.</p>
          </div>
        </div>
        <div className="auth-form">{card}</div>
      </section>
    </Page>
  );
}
