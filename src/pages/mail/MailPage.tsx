import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MailX, ShieldAlert, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import TwoFactorSetup from '@/components/TwoFactorSetup';
import { mailApi, getMailToken, clearMailToken, MailboxSummary } from '@/lib/mail-api';
import MailLock from './MailLock';
import MailApp from './MailApp';

/**
 * Entry point for /mail.
 *
 * Three gates stand between a signed-in account and an inbox, in this order:
 *   1. a mailbox must exist for the account (admins provision them);
 *   2. authenticator 2FA must be enabled — mail is never protected by a password alone;
 *   3. a live step-up code must be exchanged for a short-lived mail token.
 *
 * The page is intentionally unlinked from the marketing site and the app nav. It is
 * reachable only by typing the URL, and it tells search engines to stay away.
 */
export default function MailPage() {
    const [unlocked, setUnlocked] = useState(() => Boolean(getMailToken()));
    const [lockReason, setLockReason] = useState<string>();

    // /mail must never be indexed. The tag is added on mount and removed on unmount so
    // it cannot leak onto the rest of the SPA.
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
    });

    const handleLocked = (reason: string) => {
        clearMailToken();
        setLockReason(reason);
        setUnlocked(false);
    };

    const handleUnlocked = (_mailbox: MailboxSummary) => {
        setLockReason(undefined);
        setUnlocked(true);
    };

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
            />
        );
    }

    if (!status.hasMailbox) {
        return (
            <Shell
                icon={<MailX className="h-7 w-7 text-muted-foreground" />}
                title="No mailbox on this account"
                body="Ignite Mail is for staff addresses. Ask an administrator to provision a mailbox for you, then come back here."
            />
        );
    }

    if (!status.totpEnabled) {
        return (
            <div className="min-h-screen bg-background px-4 py-12">
                <div className="mx-auto max-w-2xl">
                    <div className="mb-8 text-center">
                        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                            <ShieldAlert className="h-7 w-7 text-primary" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            Set up two-factor authentication
                        </h1>
                        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                            Your mailbox at <span className="font-medium text-foreground">{status.mailboxes[0]?.address}</span> is
                            ready, but Ignite Mail requires an authenticator app before it will open. This is what stops a stolen
                            password from becoming a read of your inbox.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-6">
                        <TwoFactorSetup />
                    </div>

                    <p className="mt-6 text-center text-sm text-muted-foreground">
                        Once it is enabled, <button onClick={() => window.location.reload()} className="font-medium text-primary underline-offset-4 hover:underline">reload this page</button> to open your mail.
                    </p>
                </div>
            </div>
        );
    }

    if (!unlocked) {
        return <MailLock mailboxes={status.mailboxes} reason={lockReason} onUnlocked={handleUnlocked} />;
    }

    return <MailApp onLocked={handleLocked} />;
}

function Shell({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">{icon}</div>
                <h1 className="text-xl font-bold text-foreground">{title}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{body}</p>
                <Button asChild variant="outline" className="mt-6 gap-2 rounded-full">
                    <Link to="/home"><ArrowLeft className="h-4 w-4" /> Back to Ignite Room</Link>
                </Button>
            </div>
        </div>
    );
}
