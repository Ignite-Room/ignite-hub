import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MailX, ShieldAlert, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { mailApi, getMailToken, clearMailToken, MailboxSummary } from '@/lib/mail-api';
import MailSignIn from './MailSignIn';
import MailLock from './MailLock';
import MailApp from './MailApp';

/**
 * Entry point for Ignite Mail.
 *
 * Three states, in order:
 *   1. signed out — the mail sign-in page, which is a front door of its own;
 *   2. signed in but locked — the mail token has gone (expired, idle, or locked by
 *      hand) while the account session is still good;
 *   3. open.
 *
 * Two-factor authentication is offered rather than required. A password alone opens
 * a mailbox unless its owner has enrolled an authenticator, which is a deliberate
 * trade of strength for the ability to hand someone credentials and have them work.
 *
 * The page is unlinked from the marketing site and tells search engines to stay away.
 */
export default function MailPage() {
    const { isAuthenticated, logout } = useAuth();
    const queryClient = useQueryClient();
    const [unlocked, setUnlocked] = useState(() => Boolean(getMailToken()));
    const [lockReason, setLockReason] = useState<string>();

    useEffect(() => {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow, noarchive';
        document.head.appendChild(meta);
        const previousTitle = document.title;
        document.title = 'Ignite Mail';
        return () => {
            document.head.removeChild(meta);
            document.title = previousTitle;
        };
    }, []);

    const { data: status, isLoading, error } = useQuery({
        queryKey: ['mail', 'status'],
        queryFn: () => mailApi.getStatus(),
        staleTime: 30_000,
        retry: false,
        enabled: isAuthenticated,
    });

    const handleLocked = useCallback((reason: string) => {
        clearMailToken();
        setLockReason(reason);
        setUnlocked(false);
    }, []);

    /** Ends everything: the mail token and the account session both go. */
    const handleSignOut = useCallback(async () => {
        try {
            await mailApi.lock();
        } catch {
            // A failed revoke must not strand the user on a page they asked to leave.
        }
        clearMailToken();
        logout();
        queryClient.clear();
        setUnlocked(false);
        setLockReason(undefined);
    }, [logout, queryClient]);

    if (!isAuthenticated) {
        return (
            <MailSignIn
                onSignedIn={() => {
                    queryClient.invalidateQueries({ queryKey: ['mail'] });
                    setLockReason(undefined);
                    setUnlocked(true);
                }}
            />
        );
    }

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        );
    }

    if (error || !status) {
        return (
            <Shell
                icon={<ShieldAlert className="h-7 w-7 text-destructive" />}
                title="Mail is unavailable"
                body="We could not reach the mail service. Try again in a moment."
                onSignOut={handleSignOut}
            />
        );
    }

    if (!status.hasMailbox) {
        return (
            <Shell
                icon={<MailX className="h-7 w-7 text-muted-foreground" />}
                title="No mailbox on this account"
                body="Ignite Mail is for staff addresses. Ask an administrator to provision a mailbox for you, then come back here."
                onSignOut={handleSignOut}
            />
        );
    }

    if (!unlocked) {
        return (
            <MailLock
                mailboxes={status.mailboxes}
                usesTotp={status.totpEnabled}
                reason={lockReason}
                onUnlocked={(_mailbox: MailboxSummary) => { setLockReason(undefined); setUnlocked(true); }}
                onSignOut={handleSignOut}
            />
        );
    }

    return <MailApp onLocked={handleLocked} onSignOut={handleSignOut} />;
}

function Shell({ icon, title, body, onSignOut }: {
    icon: React.ReactNode; title: string; body: string; onSignOut?: () => void;
}) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">{icon}</div>
                <h1 className="text-xl font-bold text-foreground">{title}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{body}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <Button asChild variant="outline" className="gap-2 rounded-full">
                        <Link to="/home"><ArrowLeft className="h-4 w-4" /> Back to Ignite Room</Link>
                    </Button>
                    {onSignOut && (
                        <Button variant="ghost" className="rounded-full" onClick={onSignOut}>Sign out</Button>
                    )}
                </div>
            </div>
        </div>
    );
}
