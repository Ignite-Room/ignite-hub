import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { redirectPathForUser, useAuth } from '@/lib/auth-context';
import { Field } from '../ui';
import { Page } from './parts';

// Free attendee account, in the same layout as the sign-in screen.

export default function SignupPage() {
  useSEO({ title: 'Create your account', description: 'Create a free Ignite Room account to register for events and HackArena.', noindex: true });
  const { registerGeneral, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;

  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    if (done && user) {
      const t = setTimeout(() => navigate(returnTo || redirectPathForUser(user), { replace: true }), 600);
      return () => clearTimeout(t);
    }
  }, [done, user, navigate, returnTo]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (f.name.trim().length < 2) x.name = 'Enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) x.email = 'Enter a valid email';
    if (f.password.length < 8) x.password = 'At least 8 characters';
    if (f.confirm !== f.password) x.confirm = "Passwords don't match";
    setErr(x);
    if (Object.keys(x).length) return;
    setError('');
    setBusy(true);
    try {
      await registerGeneral({ name: f.name.trim(), email: f.email.trim(), password: f.password });
      setDone(true);
    } catch (x2) {
      setError(x2 instanceof Error ? x2.message : 'Sign up failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  let card;
  if (done || (isAuthenticated && user)) {
    card = (
      <div className="auth-card">
        <h1>You&apos;re <em>in.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>{done ? 'Account created. Taking you in…' : `Signed in as ${user?.email}.`}</p>
        {!done && user && <button className="btn btn-accent" style={{ justifyContent: 'center' }} onClick={() => navigate(returnTo || redirectPathForUser(user))}>Continue →</button>}
      </div>
    );
  } else {
    card = (
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Join <em>the room.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>A free account to register for events, HackArena and campus programs.</p>
        {error && <p role="alert" style={{ fontSize: 14, color: 'var(--red-soft)', padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,90,90,.3)', background: 'rgba(255,90,90,.08)' }}>{error}</p>}
        <Field id="su-name" label="Name" value={f.name} onChange={set('name')} error={err.name} autoComplete="name" maxLength={100} />
        <Field id="su-email" label="Email" type="email" value={f.email} onChange={set('email')} error={err.email} placeholder="you@college.edu" autoComplete="email" />
        <div className="two">
          <Field id="su-pass" label="Password" type="password" value={f.password} onChange={set('password')} error={err.password} placeholder="8+ characters" autoComplete="new-password" />
          <Field id="su-confirm" label="Confirm password" type="password" value={f.confirm} onChange={set('confirm')} error={err.confirm} autoComplete="new-password" />
        </div>
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} type="submit" disabled={busy}>{busy ? 'Creating your account…' : 'Create account →'}</button>
        <p className="muted" style={{ fontSize: 14 }}>
          Already have an account? <Link to="/login" state={location.state} style={{ color: 'var(--fg)', fontWeight: 600 }}>Sign in</Link>
        </p>
      </form>
    );
  }

  return (
    <Page>
      <section className="auth">
        <div className="auth-art">
          <img src="/site/photos/hackathon-building.jpg" alt="" />
          <div style={{ display: 'grid', gap: 14 }}>
            <span className="eyebrow" style={{ color: '#ffb3c3' }}>Ignite Room</span>
            <h2>Pull up a <em>chair.</em></h2>
            <p className="muted" style={{ maxWidth: '42ch' }}>Events, HackArena and your campus programs, all from one free account.</p>
          </div>
        </div>
        <div className="auth-form">{card}</div>
      </section>
    </Page>
  );
}
