import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
    Mail, Plus, Users, ShieldAlert, Trash2, Pause, Play, Loader2,
    Copy, Check, AtSign, HardDrive, ScrollText, UserPlus,
} from 'lucide-react';
import StatTile, { StatTileGrid } from '@/components/StatTile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { mailAdminApi, AdminMailbox } from '@/lib/mail-api';
import { formatBytes, formatFullDate } from '../mail/utils';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * Mailbox administration lives on the mail hostname, not inside the ambassador
 * dashboard — provisioning staff mail has nothing to do with the campus ambassador
 * programme, and mixing them made both harder to reason about. This is a deliberately
 * plain shell so the page reads as part of Ignite Mail.
 */
function MailAdminShell({ children }: { children: React.ReactNode }) {
    // The whole mail hostname stays out of search results.
    useEffect(() => {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow, noarchive';
        document.head.appendChild(meta);
        const previousTitle = document.title;
        document.title = 'Mailboxes · Ignite Mail';
        return () => { document.head.removeChild(meta); document.title = previousTitle; };
    }, []);

    return (
        <div className="min-h-screen bg-background">
            <header className="border-b border-border">
                <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
                    <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold tracking-tight text-primary">Ignite</span>
                        <span className="text-lg font-semibold text-foreground">Mail</span>
                    </div>
                    <span className="text-sm text-muted-foreground">Mailboxes</span>
                    <Link
                        to="/"
                        className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to inbox
                    </Link>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">{children}</main>
        </div>
    );
}

/**
 * Staff mailbox provisioning.
 *
 * Every mutation here needs a live authenticator code on top of the admin session:
 * creating a mailbox is functionally the ability to read someone's mail, so the code
 * prompt is not a formality and is asked for on each action rather than cached.
 */
export default function MailboxAdmin() {
    const [createOpen, setCreateOpen] = useState(false);
    const [auditOpen, setAuditOpen] = useState(false);

    const mailboxes = useQuery({ queryKey: ['admin', 'mailboxes'], queryFn: () => mailAdminApi.list() });

    const rows = mailboxes.data?.mailboxes ?? [];
    const active = rows.filter((m) => m.status === 'ACTIVE').length;
    const totalUsed = rows.reduce((sum, m) => sum + m.usedBytes, 0);

    return (
        <MailAdminShell>
            {mailboxes.isLoading && (
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            )}

            {mailboxes.error && (
                <p className="py-10 text-center text-destructive">
                    {mailboxes.error instanceof Error ? mailboxes.error.message : 'Could not load mailboxes'}
                </p>
            )}

            {mailboxes.data && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    <StatTileGrid cols={3}>
                        <StatTile icon={<Mail className="h-4 w-4" />} label="Mailboxes" value={String(rows.length)} />
                        <StatTile icon={<Users className="h-4 w-4" />} label="Active" value={String(active)} />
                        <StatTile icon={<HardDrive className="h-4 w-4" />} label="Storage used" value={formatBytes(totalUsed)} />
                    </StatTileGrid>

                    <div className="flex flex-wrap items-center gap-3">
                        <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-full">
                            <Plus className="h-4 w-4" /> New mailbox
                        </Button>
                        <Button variant="outline" onClick={() => setAuditOpen(true)} className="gap-2 rounded-full">
                            <ScrollText className="h-4 w-4" /> Audit log
                        </Button>
                        <p className="text-sm text-muted-foreground">
                            Addresses are provisioned under <span className="font-medium text-foreground">@{mailboxes.data.domain}</span>
                        </p>
                    </div>

                    <div className="space-y-3">
                        {rows.length === 0 && (
                            <p className="py-10 text-center text-muted-foreground">
                                No mailboxes yet. Create the first one to start using Ignite Mail.
                            </p>
                        )}
                        {rows.map((mailbox) => (
                            <MailboxRow key={mailbox.id} mailbox={mailbox} onChanged={() => void mailboxes.refetch()} />
                        ))}
                    </div>
                </motion.div>
            )}

            <CreateMailboxDialog
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                domain={mailboxes.data?.domain ?? ''}
                onCreated={() => { setCreateOpen(false); void mailboxes.refetch(); }}
            />

            <AuditDialog open={auditOpen} onClose={() => setAuditOpen(false)} />
        </MailAdminShell>
    );
}

function MailboxRow({ mailbox, onChanged }: { mailbox: AdminMailbox; onChanged: () => void }) {
    const [busy, setBusy] = useState(false);

    const withCode = (prompt: string) => window.prompt(prompt)?.trim() || '';

    const toggleStatus = async () => {
        const next = mailbox.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        const code = withCode(`Authenticator code to ${next === 'SUSPENDED' ? 'suspend' : 'reactivate'} ${mailbox.address}:`);
        if (!code) return;
        setBusy(true);
        try {
            await mailAdminApi.update(mailbox.id, { status: next, totpCode: code });
            toast.success(next === 'SUSPENDED' ? 'Mailbox suspended' : 'Mailbox reactivated');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not update the mailbox');
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        // Deliberately two confirmations: the typed address and a fresh 2FA code. This
        // is the only action in the product that destroys someone else's mail.
        const typed = window.prompt(`Permanently delete ${mailbox.address} and every message in it?\n\nType the full address to confirm:`);
        if (typed?.trim().toLowerCase() !== mailbox.address) {
            if (typed !== null) toast.error('The address did not match — nothing was deleted.');
            return;
        }
        const code = withCode('Authenticator code to confirm deletion:');
        if (!code) return;

        setBusy(true);
        try {
            await mailAdminApi.remove(mailbox.id, mailbox.address, code);
            toast.success(`${mailbox.address} deleted`);
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not delete the mailbox');
        } finally {
            setBusy(false);
        }
    };

    const addAlias = async () => {
        const localPart = window.prompt(`New alias for ${mailbox.address} (the part before the @):`)?.trim();
        if (!localPart) return;
        const code = withCode('Authenticator code:');
        if (!code) return;

        setBusy(true);
        try {
            await mailAdminApi.addAlias(mailbox.id, localPart.toLowerCase(), code);
            toast.success('Alias added');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not add the alias');
        } finally {
            setBusy(false);
        }
    };

    const usedPercent = mailbox.quotaBytes > 0 ? Math.min((mailbox.usedBytes / mailbox.quotaBytes) * 100, 100) : 0;

    return (
        <div className="rounded-md border border-border/50 bg-card p-4">
            <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">{mailbox.address}</span>
                        {mailbox.isShared && <Badge variant="secondary">Shared</Badge>}
                        {mailbox.status === 'SUSPENDED' && <Badge variant="destructive">Suspended</Badge>}
                        {mailbox.owner && !mailbox.owner.totpEnabled && (
                            <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400">
                                <ShieldAlert className="h-3 w-3" /> 2FA not set up
                            </Badge>
                        )}
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                        {mailbox.displayName}
                        {mailbox.owner && <> · owned by {mailbox.owner.name} ({mailbox.owner.email})</>}
                        {!mailbox.owner && !mailbox.isShared && <> · <span className="text-amber-600 dark:text-amber-400">no owner</span></>}
                    </p>

                    {mailbox.aliases.length > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            Aliases: {mailbox.aliases.map((a) => a.address).join(', ')}
                        </p>
                    )}
                    {mailbox.access.length > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            Delegated to: {mailbox.access.map((g) => `${g.user.email} (${g.level.toLowerCase()})`).join(', ')}
                        </p>
                    )}

                    <div className="mt-2.5 max-w-xs">
                        <div className="mb-1 text-[11px] text-muted-foreground">
                            {formatBytes(mailbox.usedBytes)} of {formatBytes(mailbox.quotaBytes)} · {mailbox.messageCount} messages
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className={usedPercent > 90 ? 'h-full bg-destructive' : 'h-full bg-primary'}
                                style={{ width: `${usedPercent}%` }}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    {busy && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                    <button
                        onClick={addAlias}
                        disabled={busy}
                        title="Add alias"
                        className="rounded-md p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        <AtSign className="h-4 w-4" />
                    </button>
                    <button
                        onClick={toggleStatus}
                        disabled={busy}
                        title={mailbox.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                        className="rounded-md p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        {mailbox.status === 'ACTIVE' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                        onClick={remove}
                        disabled={busy}
                        title="Delete mailbox"
                        className="rounded-md p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}

function CreateMailboxDialog({ open, onClose, domain, onCreated }: {
    open: boolean; onClose: () => void; domain: string; onCreated: () => void;
}) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>New mailbox</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="staff">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="staff">New employee</TabsTrigger>
                        <TabsTrigger value="existing">Existing account</TabsTrigger>
                        <TabsTrigger value="shared">Shared</TabsTrigger>
                    </TabsList>

                    <TabsContent value="staff" className="pt-4">
                        <NewStaffForm domain={domain} onCreated={onCreated} />
                    </TabsContent>
                    <TabsContent value="existing" className="pt-4">
                        <ExistingAccountForm domain={domain} onCreated={onCreated} />
                    </TabsContent>
                    <TabsContent value="shared" className="pt-4">
                        <SharedMailboxForm domain={domain} onCreated={onCreated} />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}

function NewStaffForm({ domain, onCreated }: { domain: string; onCreated: () => void }) {
    const [name, setName] = useState('');
    const [loginEmail, setLoginEmail] = useState('');
    const [localPart, setLocalPart] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{ address: string; loginEmail: string; password: string } | null>(null);
    const [copied, setCopied] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        try {
            const res = await mailAdminApi.createStaff({
                name: name.trim(),
                loginEmail: loginEmail.trim(),
                localPart: localPart.trim().toLowerCase(),
                displayName: name.trim(),
                totpCode: totpCode.trim(),
            });
            setResult({
                address: res.mailbox.address,
                loginEmail: res.account.loginEmail,
                password: res.temporaryPassword,
            });
            onCreated();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not create the account');
        } finally {
            setBusy(false);
        }
    };

    if (result) {
        const handover = `Ignite Room account\nSign in at: https://igniteroom.in/login\nEmail: ${result.loginEmail}\nTemporary password: ${result.password}\n\nYour mailbox: ${result.address}\nOpen it at https://igniteroom.in/mail after setting up an authenticator app at https://igniteroom.in/account`;
        return (
            <div className="space-y-4">
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <p className="text-sm font-semibold text-foreground">{result.address} is ready</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        This password is shown once and is not stored anywhere in readable form. Hand it over now —
                        if it is lost, they must use the password-reset flow instead.
                    </p>
                    <pre className="mt-3 whitespace-pre-wrap rounded bg-background p-3 font-mono text-xs text-foreground">
                        {handover}
                    </pre>
                    <Button
                        variant="outline"
                        className="mt-3 gap-2 rounded-full"
                        onClick={() => {
                            void navigator.clipboard.writeText(handover);
                            setCopied(true);
                            window.setTimeout(() => setCopied(false), 2000);
                        }}
                    >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? 'Copied' : 'Copy handover note'}
                    </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                    They cannot open mail until they enable an authenticator app on their account page — that is
                    enforced, not advisory.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Creates an Ignite Room account and its mailbox together. Sign-in uses their personal address, because
                they cannot read the new mailbox until they can log in.
            </p>

            <div>
                <Label htmlFor="staff-name">Full name</Label>
                <Input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} required className="mt-1.5" />
            </div>

            <div>
                <Label htmlFor="staff-login">Personal email (for sign-in)</Label>
                <Input
                    id="staff-login" type="email" value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="them@gmail.com" required className="mt-1.5"
                />
            </div>

            <div>
                <Label htmlFor="staff-local">Mailbox address</Label>
                <div className="mt-1.5 flex items-center gap-2">
                    <Input
                        id="staff-local" value={localPart}
                        onChange={(e) => setLocalPart(e.target.value.toLowerCase())}
                        placeholder="firstname" required pattern="[a-z0-9]([a-z0-9._-]*[a-z0-9])?"
                    />
                    <span className="shrink-0 text-sm text-muted-foreground">@{domain}</span>
                </div>
            </div>

            <div>
                <Label htmlFor="staff-totp">Your authenticator code</Label>
                <Input
                    id="staff-totp" value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="000000" required className="mt-1.5 font-mono" autoComplete="one-time-code"
                />
            </div>

            <Button type="submit" disabled={busy} className="w-full gap-2 rounded-full">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                Create account and mailbox
            </Button>
        </form>
    );
}

function ExistingAccountForm({ domain, onCreated }: { domain: string; onCreated: () => void }) {
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<{ id: string; name: string; email: string } | null>(null);
    const [localPart, setLocalPart] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [busy, setBusy] = useState(false);

    const users = useQuery({
        queryKey: ['admin', 'mailbox-users', query],
        queryFn: () => mailAdminApi.searchUsers(query),
        enabled: query.trim().length >= 2,
    });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selected) return;
        setBusy(true);
        try {
            await mailAdminApi.create({
                localPart: localPart.trim().toLowerCase(),
                displayName: displayName.trim() || selected.name,
                userId: selected.id,
                totpCode: totpCode.trim(),
            });
            toast.success('Mailbox created');
            onCreated();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not create the mailbox');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div>
                <Label htmlFor="existing-search">Find the account</Label>
                <Input
                    id="existing-search" value={query} onChange={(e) => { setQuery(e.target.value); setSelected(null); }}
                    placeholder="Name or email" className="mt-1.5"
                />
                {!selected && users.data && users.data.users.length > 0 && (
                    <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                        {users.data.users.map((user) => (
                            <li key={user.id}>
                                <button
                                    type="button"
                                    disabled={Boolean(user.mailbox)}
                                    onClick={() => { setSelected(user); setDisplayName(user.name); }}
                                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition hover:bg-muted disabled:opacity-50"
                                >
                                    <span>
                                        <span className="block text-foreground">{user.name}</span>
                                        <span className="block text-xs text-muted-foreground">{user.email}</span>
                                    </span>
                                    {user.mailbox && (
                                        <span className="shrink-0 text-xs text-muted-foreground">has {user.mailbox.address}</span>
                                    )}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {selected && (
                    <p className="mt-2 text-sm text-foreground">
                        Selected: <span className="font-medium">{selected.name}</span>{' '}
                        <span className="text-muted-foreground">({selected.email})</span>
                    </p>
                )}
            </div>

            <div>
                <Label htmlFor="existing-local">Mailbox address</Label>
                <div className="mt-1.5 flex items-center gap-2">
                    <Input
                        id="existing-local" value={localPart}
                        onChange={(e) => setLocalPart(e.target.value.toLowerCase())}
                        placeholder="firstname" required
                    />
                    <span className="shrink-0 text-sm text-muted-foreground">@{domain}</span>
                </div>
            </div>

            <div>
                <Label htmlFor="existing-display">Display name</Label>
                <Input id="existing-display" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5" />
            </div>

            <div>
                <Label htmlFor="existing-totp">Your authenticator code</Label>
                <Input
                    id="existing-totp" value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="000000" required className="mt-1.5 font-mono" autoComplete="one-time-code"
                />
            </div>

            <Button type="submit" disabled={busy || !selected} className="w-full gap-2 rounded-full">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Create mailbox
            </Button>
        </form>
    );
}

function SharedMailboxForm({ domain, onCreated }: { domain: string; onCreated: () => void }) {
    const [localPart, setLocalPart] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        try {
            await mailAdminApi.create({
                localPart: localPart.trim().toLowerCase(),
                displayName: displayName.trim(),
                isShared: true,
                totpCode: totpCode.trim(),
            });
            toast.success('Shared mailbox created');
            onCreated();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not create the mailbox');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
                A shared mailbox has no single owner — grant colleagues access to it afterwards from the mailbox row.
                Good for support@, careers@ and partners@.
            </p>

            <div>
                <Label htmlFor="shared-local">Address</Label>
                <div className="mt-1.5 flex items-center gap-2">
                    <Input
                        id="shared-local" value={localPart}
                        onChange={(e) => setLocalPart(e.target.value.toLowerCase())}
                        placeholder="support" required
                    />
                    <span className="shrink-0 text-sm text-muted-foreground">@{domain}</span>
                </div>
            </div>

            <div>
                <Label htmlFor="shared-display">Display name</Label>
                <Input
                    id="shared-display" value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ignite Room Support" required className="mt-1.5"
                />
            </div>

            <div>
                <Label htmlFor="shared-totp">Your authenticator code</Label>
                <Input
                    id="shared-totp" value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="000000" required className="mt-1.5 font-mono" autoComplete="one-time-code"
                />
            </div>

            <Button type="submit" disabled={busy} className="w-full gap-2 rounded-full">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Create shared mailbox
            </Button>
        </form>
    );
}

function AuditDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const audit = useQuery({
        queryKey: ['admin', 'mailbox-audit'],
        queryFn: () => mailAdminApi.audit(),
        enabled: open,
    });

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-h-[80vh] max-w-3xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Mail audit log</DialogTitle>
                    <p className="text-sm text-muted-foreground">
                        Every mailbox change and every mail unlock, newest first.
                    </p>
                </DialogHeader>

                {audit.isLoading && (
                    <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                )}

                <ul className="divide-y divide-border">
                    {audit.data?.logs.map((log) => (
                        <li key={log.id} className="py-2.5">
                            <div className="flex flex-wrap items-baseline gap-2">
                                <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground">{log.action}</code>
                                {log.targetAddress && <span className="text-sm text-foreground">{log.targetAddress}</span>}
                                <span className="ml-auto text-xs text-muted-foreground">{formatFullDate(log.createdAt)}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {log.actorEmail || 'unknown actor'}{log.ip && ` · ${log.ip}`}
                            </p>
                        </li>
                    ))}
                    {audit.data?.logs.length === 0 && (
                        <li className="py-8 text-center text-sm text-muted-foreground">Nothing recorded yet.</li>
                    )}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
