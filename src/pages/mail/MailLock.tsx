import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Loader2, ShieldCheck, KeyRound, LogOut, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import OtpCodeInput from '@/components/OtpCodeInput';
import { mailApi, setMailToken, MailboxSummary } from '@/lib/mail-api';
import MailWordmark from './components/MailWordmark';

interface MailLockProps {
    mailboxes: MailboxSummary[];
    /** Which factor this account actually has; the server decides, we only ask for it. */
    usesTotp: boolean;
    /** Shown when a session ended on its own rather than the user arriving fresh. */
    reason?: string;
    onUnlocked: (mailbox: MailboxSummary) => void;
    onSignOut: () => void;
}

/**
 * The lock screen.
 *
 * The account session is still valid here — only the mail token has gone. Rather
 * than making someone sign in from scratch, it asks for the one factor that proves
 * they are still the person sitting there: an authenticator code where one is
 * enrolled, the account password otherwise.
 *
 * Signing out is always available. Someone who has forgotten which account they are
 * in, or who is on a machine that is not theirs, needs a way out that is not "guess
 * the code correctly first".
 */
export default function MailLock({ mailboxes, usesTotp, reason, onUnlocked, onSignOut }: MailLockProps) {
    const [code, setCode] = useState('');
    const [backupCode, setBackupCode] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [useBackupCode, setUseBackupCode] = useState(false);
    const [mailboxId, setMailboxId] = useState(mailboxes[0]?.id);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const ready = usesTotp
        ? (useBackupCode ? backupCode.trim().length > 0 : code.length >= 6)
        : password.length > 0;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!ready) return;

        setBusy(true);
        setError('');
        try {
            const res = usesTotp
                ? await mailApi.unlock({ code: useBackupCode ? backupCode.trim() : code, mailboxId })
                : await mailApi.unlock({ password, mailboxId });
            setMailToken(res.token, res.expiresAt);
            onUnlocked(res.mailbox);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not unlock mail');
            setCode('');
            setBackupCode('');
            setPassword('');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mail-root flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-[420px]"
            >
                <div className="mb-8 flex justify-center">
                    <MailWordmark size="lg" />
                </div>

                <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">
                    <div className="flex flex-col items-center text-center">
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                            <Lock className="h-5 w-5 text-primary" />
                        </div>
                        <h1 className="text-lg font-semibold tracking-tight text-foreground">Mailbox locked</h1>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            {reason || (usesTotp
                                ? 'Enter the code from your authenticator app to open it again.'
                                : 'Enter your password to open it again.')}
                        </p>
                    </div>

                    {mailboxes.length > 1 && (
                        <div className="mt-6">
                            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Mailbox
                            </label>
                            <select
                                value={mailboxId}
                                onChange={(e) => setMailboxId(e.target.value)}
                                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            >
                                {mailboxes.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.address}{m.isShared ? ' (shared)' : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <form onSubmit={submit} className="mt-6 space-y-5">
                        {!usesTotp && (
                            <div className="relative">
                                <Input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Password"
                                    autoComplete="current-password"
                                    autoFocus
                                    disabled={busy}
                                    className="h-11 pr-11"
                                />
                                <button
                                    type="button" onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        )}

                        {usesTotp && (useBackupCode ? (
                            <div>
                                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    Backup code
                                </label>
                                <Input
                                    value={backupCode}
                                    onChange={(e) => setBackupCode(e.target.value)}
                                    placeholder="XXXXX-XXXXX"
                                    autoFocus
                                    disabled={busy}
                                    className="h-11 text-center font-mono tracking-widest"
                                />
                            </div>
                        ) : (
                            <OtpCodeInput value={code} onChange={setCode} error={!!error} disabled={busy} autoFocus />
                        ))}

                        {error && (
                            <p className="text-center text-sm font-medium text-destructive" role="alert">{error}</p>
                        )}

                        <Button
                            type="submit"
                            className="h-11 w-full gap-2 rounded-full font-semibold"
                            disabled={busy || !ready}
                        >
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                            {busy ? 'Verifying…' : 'Unlock mailbox'}
                        </Button>

                        {usesTotp && (
                            <button
                                type="button"
                                onClick={() => { setUseBackupCode((v) => !v); setError(''); }}
                                className="mx-auto flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                            >
                                <KeyRound className="h-3.5 w-3.5" />
                                {useBackupCode ? 'Use authenticator code instead' : 'Use a backup code'}
                            </button>
                        )}
                    </form>
                </div>

                <div className="mt-6 text-center">
                    <button
                        onClick={onSignOut}
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out of this account
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
