import { useState } from 'react';
import { Loader2, Eye, EyeOff, ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api';
import { mailAuth, MailSignInResult, MailSignInSession, setMailToken } from '@/lib/mail-api';
import { useAuth } from '@/lib/auth-context';
import MailWordmark from './components/MailWordmark';

interface MailSignInProps {
    onSignedIn: (session: MailSignInSession) => void;
}

type Stage =
    | { name: 'credentials' }
    | { name: 'totp'; challenge: string; email: string }
    | { name: 'new-password'; challenge: string; email: string };

/**
 * The front door.
 *
 * An employee is given an address and a password; that is the whole of what they
 * need to know. Everything else — the site account underneath, the separate mail
 * token, the step-up session — is machinery they never have to see.
 */
export default function MailSignIn({ onSignedIn }: MailSignInProps) {
    const { adoptSession } = useAuth();
    const [stage, setStage] = useState<Stage>({ name: 'credentials' });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();

    const handle = (result: MailSignInResult) => {
        if (result.status === 'ok') {
            // Both credentials land at once: the site token for the account, the mail
            // token for this browser's mail session.
            adoptSession(result.token, result.user as never, false);
            setMailToken(result.mailToken, result.expiresAt);
            onSignedIn(result);
            return;
        }
        if (result.status === 'totp_required') {
            setStage({ name: 'totp', challenge: result.challenge, email: result.email });
            return;
        }
        setStage({ name: 'new-password', challenge: result.challenge, email: result.email });
    };

    const run = async (fn: () => Promise<MailSignInResult>) => {
        setBusy(true);
        setError(undefined);
        try {
            handle(await fn());
        } catch (e) {
            setError(e instanceof ApiError || e instanceof Error ? e.message : 'Could not sign in.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mail-root flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
            <div className="w-full max-w-[420px]">
                <div className="mb-8 flex justify-center">
                    <MailWordmark size="lg" />
                </div>

                <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">
                    {stage.name === 'credentials' && (
                        <CredentialsStep
                            busy={busy}
                            error={error}
                            onSubmit={(email, password) => run(() => mailAuth.signIn(email, password))}
                        />
                    )}

                    {stage.name === 'totp' && (
                        <TotpStep
                            email={stage.email}
                            busy={busy}
                            error={error}
                            onBack={() => { setStage({ name: 'credentials' }); setError(undefined); }}
                            onSubmit={(code) => run(() => mailAuth.verifyTotp(stage.challenge, code))}
                        />
                    )}

                    {stage.name === 'new-password' && (
                        <NewPasswordStep
                            email={stage.email}
                            busy={busy}
                            error={error}
                            onSubmit={(password) => run(() => mailAuth.setPassword(stage.challenge, password))}
                        />
                    )}
                </div>

                <p className="mt-6 text-center text-xs text-muted-foreground">
                    Ignite Mail is for staff addresses. If you do not have one, ask an administrator.
                </p>
            </div>
        </div>
    );
}

// ── Step 1 ─────────────────────────────────────────────────────────────────

function CredentialsStep({ busy, error, onSubmit }: {
    busy: boolean; error?: string; onSubmit: (email: string, password: string) => void;
}) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [show, setShow] = useState(false);

    return (
        <form
            onSubmit={(e) => { e.preventDefault(); onSubmit(email.trim(), password); }}
            className="space-y-4"
        >
            <div>
                <h1 className="text-xl font-semibold tracking-tight text-foreground">Sign in</h1>
                <p className="mt-1 text-sm text-muted-foreground">to continue to your mailbox</p>
            </div>

            <div>
                <Label htmlFor="mail-email">Email</Label>
                <Input
                    id="mail-email" type="email" autoComplete="username" autoFocus required
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com" className="mt-1.5 h-11"
                />
            </div>

            <div>
                <Label htmlFor="mail-password">Password</Label>
                <div className="relative mt-1.5">
                    <Input
                        id="mail-password" type={show ? 'text' : 'password'} required
                        autoComplete="current-password"
                        value={password} onChange={(e) => setPassword(e.target.value)}
                        className="h-11 pr-11"
                    />
                    <button
                        type="button" onClick={() => setShow((v) => !v)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                    >
                        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            {error && <ErrorNote>{error}</ErrorNote>}

            <Button type="submit" disabled={busy || !email || !password} className="h-11 w-full gap-2 rounded-full text-sm font-semibold">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign in
            </Button>

            <p className="text-center text-xs text-muted-foreground">
                Forgot your password? An administrator can issue you a new one.
            </p>
        </form>
    );
}

// ── Step 2a ────────────────────────────────────────────────────────────────

function TotpStep({ email, busy, error, onBack, onSubmit }: {
    email: string; busy: boolean; error?: string; onBack: () => void; onSubmit: (code: string) => void;
}) {
    const [code, setCode] = useState('');

    return (
        <form onSubmit={(e) => { e.preventDefault(); onSubmit(code.trim()); }} className="space-y-4">
            <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                </span>
                <div>
                    <h1 className="text-lg font-semibold tracking-tight text-foreground">Two-step verification</h1>
                    <p className="mt-0.5 break-all text-sm text-muted-foreground">{email}</p>
                </div>
            </div>

            <div>
                <Label htmlFor="mail-totp">Authenticator code</Label>
                <Input
                    id="mail-totp" autoFocus required inputMode="numeric" autoComplete="one-time-code"
                    value={code} onChange={(e) => setCode(e.target.value)}
                    placeholder="123456" maxLength={11}
                    className="mt-1.5 h-11 text-center text-lg tracking-[0.4em]"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                    From your authenticator app. A backup code works too.
                </p>
            </div>

            {error && <ErrorNote>{error}</ErrorNote>}

            <Button type="submit" disabled={busy || code.trim().length < 6} className="h-11 w-full gap-2 rounded-full text-sm font-semibold">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify
            </Button>

            <button type="button" onClick={onBack} className="mx-auto flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Use a different account
            </button>
        </form>
    );
}

// ── Step 2b ────────────────────────────────────────────────────────────────

function NewPasswordStep({ email, busy, error, onSubmit }: {
    email: string; busy: boolean; error?: string; onSubmit: (password: string) => void;
}) {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');

    const tooShort = password.length > 0 && password.length < 10;
    const mismatch = confirm.length > 0 && password !== confirm;
    const ready = password.length >= 10 && password === confirm;

    return (
        <form onSubmit={(e) => { e.preventDefault(); if (ready) onSubmit(password); }} className="space-y-4">
            <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <KeyRound className="h-4 w-4 text-primary" />
                </span>
                <div>
                    <h1 className="text-lg font-semibold tracking-tight text-foreground">Choose your password</h1>
                    <p className="mt-0.5 break-all text-sm text-muted-foreground">{email}</p>
                </div>
            </div>

            <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
                You signed in with a password an administrator created. Pick your own before
                going any further — they cannot see what you choose here.
            </p>

            <div>
                <Label htmlFor="new-password">New password</Label>
                <Input
                    id="new-password" type="password" autoFocus required autoComplete="new-password"
                    value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-11"
                />
                <p className={`mt-1 text-xs ${tooShort ? 'text-destructive' : 'text-muted-foreground'}`}>
                    At least 10 characters.
                </p>
            </div>

            <div>
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input
                    id="confirm-password" type="password" required autoComplete="new-password"
                    value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1.5 h-11"
                />
                {mismatch && <p className="mt-1 text-xs text-destructive">These do not match.</p>}
            </div>

            {error && <ErrorNote>{error}</ErrorNote>}

            <Button type="submit" disabled={busy || !ready} className="h-11 w-full gap-2 rounded-full text-sm font-semibold">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Save and continue
            </Button>
        </form>
    );
}

function ErrorNote({ children }: { children: React.ReactNode }) {
    return (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5 text-sm text-destructive">
            {children}
        </p>
    );
}
