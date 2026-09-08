import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Loader2, ShieldCheck, KeyRound, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import OtpCodeInput from '@/components/OtpCodeInput';
import { mailApi, setMailToken, MailboxSummary } from '@/lib/mail-api';

interface MailLockProps {
    mailboxes: MailboxSummary[];
    /** Shown when a session ended on its own rather than the user arriving fresh. */
    reason?: string;
    onUnlocked: (mailbox: MailboxSummary) => void;
}

/**
 * The step-up screen for /mail.
 *
 * A valid site session is not enough to reach mail: this exchanges a live
 * authenticator code for a separate, short-lived mail token held only in
 * sessionStorage. Backup codes are accepted too, so a lost phone does not lock
 * someone out of their own inbox.
 */
export default function MailLock({ mailboxes, reason, onUnlocked }: MailLockProps) {
    const [code, setCode] = useState('');
    const [backupCode, setBackupCode] = useState('');
    const [useBackupCode, setUseBackupCode] = useState(false);
    const [mailboxId, setMailboxId] = useState(mailboxes[0]?.id);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const value = useBackupCode ? backupCode.trim() : code;
        if (!value || (!useBackupCode && value.length < 6)) return;

        setBusy(true);
        setError('');
        try {
            const res = await mailApi.unlock(value, mailboxId);
            setMailToken(res.token, res.expiresAt);
            onUnlocked(res.mailbox);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not unlock mail');
            setCode('');
            setBackupCode('');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-md"
            >
                <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
                    <div className="flex flex-col items-center text-center">
                        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                            <Lock className="h-7 w-7 text-primary" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Ignite Mail</h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {reason || 'Enter the code from your authenticator app to open your mailbox.'}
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
                        {useBackupCode ? (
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
                        )}

                        {error && (
                            <p className="text-center text-sm font-medium text-destructive" role="alert">{error}</p>
                        )}

                        <Button
                            type="submit"
                            className="h-11 w-full gap-2 rounded-full bg-primary font-semibold text-white hover:bg-primary/90"
                            disabled={busy || (useBackupCode ? !backupCode.trim() : code.length < 6)}
                        >
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                            {busy ? 'Verifying…' : 'Unlock mailbox'}
                        </Button>

                        <button
                            type="button"
                            onClick={() => { setUseBackupCode((v) => !v); setError(''); }}
                            className="mx-auto flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                        >
                            <KeyRound className="h-3.5 w-3.5" />
                            {useBackupCode ? 'Use authenticator code instead' : 'Use a backup code'}
                        </button>
                    </form>
                </div>

                <div className="mt-6 text-center">
                    <Link
                        to="/home"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to Ignite Room
                    </Link>
                </div>
            </motion.div>
        </div>
    );
}
