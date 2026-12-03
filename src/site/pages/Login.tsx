import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { redirectPathForUser, useAuth, type LoginOutcome, type User } from '@/lib/auth-context';
import { maskEmail } from '@/lib/utils';
import { Field } from '../ui';
import { Page } from './parts';

// Sign-in screen from the design: photo panel on the left, the form on the right.
// Same flow as before: email + password, then the emailed code or the authenticator code.

const RESEND_COOLDOWN = 45;

export default function LoginPage({ variant = 'general' }: { variant?: 'general' | 'staff' }) {
  useSEO({ title: variant === 'staff' ? 'Team & Admin sign in' : 'Sign in', description: 'Sign in to your Ignite Room account.', noindex: true });
  const { login, completeOtpLogin, completeTotpLogin, resendLoginOtp, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;

  const [tab, setTab] = useState<'member' | 'staff'>(variant === 'staff' ? 'staff' : 'member');
  const [step, setStep] = useState<'credentials' | 'otp' | 'totp' | 'done'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [otpEmail, setOtpEmail] = useState('');
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const go = (u: User) => navigate(from || redirectPathForUser(u), { replace: true });

  const onOutcome = (o: LoginOutcome) => {
    if (o.otpRequired) {
      setOtpEmail(o.email);
      setCode('');
      setBackup(false);
      setError('');
      setStep(o.method === 'totp' ? 'totp' : 'otp');
      if (o.method !== 'totp') setCooldown(RESEND_COOLDOWN);
      return;
    }
    setStep('done');
    const signedIn = (o as { user: User }).user;
    setTimeout(() => go(signedIn), 500);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email');
    if (!password) return setError('Enter your password');
    setError('');
    setBusy(true);
    try {
      onOutcome(await login(email.trim(), password, remember));
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Sign in failed');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim();
    if (c.length < 6) return setError(step === 'otp' ? 'Enter the 6-digit code from your email' : backup ? 'Enter a backup code' : 'Enter the 6-digit code from your app');
    setError('');
    setBusy(true);
    try {
      const u = step === 'otp' ? await completeOtpLogin(otpEmail, c, remember) : await completeTotpLogin(otpEmail, c, remember);
      setStep('done');
      setTimeout(() => go(u), 500);
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (cooldown > 0 || busy) return;
    setError('');
    try {
      await resendLoginOtp(otpEmail);
      setCooldown(RESEND_COOLDOWN);
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Could not resend the code');
    }
  };

  const m = tab === 'member';
  const errBox = error && <p role="alert" style={{ fontSize: 14, color: 'var(--red-soft)', padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,90,90,.3)', background: 'rgba(255,90,90,.08)' }}>{error}</p>;

  let card;
  if (isAuthenticated && user && step === 'credentials') {
    card = (
      <div className="auth-card">
        <h1>You&apos;re <em>signed in.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>Signed in as {user.email}.</p>
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} onClick={() => go(user)}>Continue →</button>
      </div>
    );
  } else if (step === 'done') {
    card = (
      <div className="auth-card">
        <h1>Welcome <em>in.</em></h1>
        <p className="muted" style={{ marginTop: -8 }}>Taking you to your dashboard…</p>
      </div>
    );
  } else if (step === 'otp' || step === 'totp') {
    card = (
      <form className="auth-card" onSubmit={verify} noValidate>
        <button type="button" className="btn-link" style={{ padding: 0, justifySelf: 'start', color: 'var(--muted)', fontSize: 14 }} onClick={() => { setStep('credentials'); setError(''); }}>← Back</button>
        <h1>{step === 'otp' ? <>Check your <em>email.</em></> : <>Two-step <em>check.</em></>}</h1>
        <p className="muted" style={{ marginTop: -8 }}>
          {step === 'otp' ? <>We sent a 6-digit code to <b style={{ color: 'var(--fg)' }}>{maskEmail(otpEmail)}</b>.</> : backup ? 'Enter one of your saved backup codes.' : 'Enter the 6-digit code from your authenticator app.'}
        </p>
        {errBox}
        <Field
          id="lg-code"
          label={backup ? 'Backup code' : 'Code'}
          value={code}
          onChange={(e) => setCode(backup ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode={backup ? 'text' : 'numeric'}
          autoComplete="one-time-code"
          autoFocus
          placeholder={backup ? 'XXXXX-XXXXX' : '000000'}
          style={{ fontFamily: 'var(--mono)', fontSize: 22, letterSpacing: '.35em', textAlign: 'center' }}
        />
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} type="submit" disabled={busy}>{busy ? 'Checking…' : 'Verify and sign in →'}</button>
        {step === 'otp' ? (
          <button type="button" className="btn-link" style={{ padding: 0, color: cooldown ? 'var(--dim)' : 'var(--fg)', fontSize: 14 }} onClick={resend} disabled={cooldown > 0}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
        ) : (
          <button type="button" className="btn-link" style={{ padding: 0, color: 'var(--fg)', fontSize: 14 }} onClick={() => { setBackup((b) => !b); setCode(''); setError(''); }}>
            {backup ? 'Use my authenticator app instead' : 'Use a backup code instead'}
          </button>
        )}
      </form>
    );
  } else {
    card = (
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="tabs2">
          <button type="button" aria-pressed={m} onClick={() => setTab('member')}>Member</button>
          <button type="button" aria-pressed={!m} onClick={() => setTab('staff')}>Team &amp; Admin</button>
        </div>
        <h1>{m ? <>Welcome <em>back.</em></> : <>Team <em>sign in.</em></>}</h1>
        <p className="muted" style={{ marginTop: -8 }}>{m ? 'Sign in to your Ignite Room account.' : 'For the Ignite Room team and admins.'}</p>
        {errBox}
        <Field id="lg-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" autoComplete="email" />
        <Field id="lg-pass" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 13.5, color: 'var(--muted)' }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={remember} onChange={() => setRemember((r) => !r)} style={{ accentColor: 'var(--accent)' }} /> Remember me for 30 days
          </label>
          <Link to="/forgot-password" style={{ color: 'var(--muted)' }}>Forgot password?</Link>
        </div>
        <button className="btn btn-accent" style={{ justifyContent: 'center' }} type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Enter the room →'}</button>
        {m && (
          <p className="muted" style={{ fontSize: 14 }}>
            New here? <Link to="/signup" state={location.state} style={{ color: 'var(--fg)', fontWeight: 600 }}>Create a free account</Link>
          </p>
        )}
      </form>
    );
  }

  return (
    <Page>
      <section className="auth">
        <div className="auth-art">
          <img src="/site/photos/hackarena-finale.jpg" alt="" />
          <div style={{ display: 'grid', gap: 14 }}>
            <span className="eyebrow" style={{ color: '#ffb3c3' }}>Ignite Room</span>
            <h2>Walk back into <em>the room.</em></h2>
            <p className="muted" style={{ maxWidth: '42ch' }}>Your events, applications and HackArena campus round, all in one place.</p>
          </div>
        </div>
        <div className="auth-form">{card}</div>
      </section>
    </Page>
  );
}
