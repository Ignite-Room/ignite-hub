import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
    Mail, Users, HardDrive, ArrowLeft, Loader2, Inbox, Send, ShieldAlert,
    AlertTriangle, Network, UploadCloud, ScrollText, Search, ChevronRight,
    KeyRound, RefreshCw, Copy, Check, Monitor, Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
    mailAdminApi, mailConsoleApi, AdminMailbox, HierarchyNode, BulkRow, BulkResult, StepUp,
} from '@/lib/mail-api';
import { formatBytes, formatFullDate, initials, avatarColor } from '../mail/utils';
import MailWordmark from '../mail/components/MailWordmark';

/**
 * The mail administration console.
 *
 * One place to run the whole system: who has a mailbox, how much room they have,
 * where they sit in the org, and whether any of it is healthy. Everything that
 * changes state asks for a credential first — the same prompt regardless of which
 * factor the admin actually has.
 */

type Section = 'overview' | 'people' | 'bulk' | 'hierarchy';

export default function MailConsole() {
    const [section, setSection] = useState<Section>('overview');
    const [selected, setSelected] = useState<string | null>(null);

    useEffect(() => {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow, noarchive';
        document.head.appendChild(meta);
        const previousTitle = document.title;
        document.title = 'Mail admin · Ignite Mail';
        return () => { document.head.removeChild(meta); document.title = previousTitle; };
    }, []);

    const TABS: { value: Section; label: string; icon: typeof Mail }[] = [
        { value: 'overview', label: 'Overview', icon: Inbox },
        { value: 'people', label: 'Mailboxes', icon: Users },
        { value: 'bulk', label: 'Bulk add', icon: UploadCloud },
        { value: 'hierarchy', label: 'Hierarchy', icon: Network },
    ];

    return (
        <div className="mail-root min-h-screen bg-background">
            <header className="border-b border-border">
                <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
                    <MailWordmark size="sm" />
                    <span className="text-sm text-muted-foreground">Admin</span>
                    <Link
                        to="/"
                        className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to inbox
                    </Link>
                </div>
                <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 md:px-6">
                    {TABS.map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => { setSection(tab.value); setSelected(null); }}
                            className={cn(
                                'flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition',
                                section === tab.value
                                    ? 'border-primary font-medium text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <tab.icon className="h-4 w-4" /> {tab.label}
                        </button>
                    ))}
                </nav>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
                {selected
                    ? <MailboxDetail id={selected} onBack={() => setSelected(null)} />
                    : (
                        <>
                            {section === 'overview' && <Overview />}
                            {section === 'people' && <People onOpen={setSelected} />}
                            {section === 'bulk' && <BulkAdd />}
                            {section === 'hierarchy' && <Hierarchy onOpen={setSelected} />}
                        </>
                    )}
            </main>
        </div>
    );
}

// ---- Step-up prompt -------------------------------------------------------

/**
 * Collects the credential a write needs. Asked per action rather than cached: the
 * whole point is that it proves someone is still at the keyboard right now.
 */
function useStepUp() {
    return useMemo(() => () => {
        const value = window.prompt(
            'Confirm it is you.\n\nEnter your authenticator code, or your password if you have not set one up.',
        )?.trim();
        if (!value) return null;
        // A six-digit or backup-code-shaped value is a code; anything else is a
        // password. The server re-decides from the account either way, so guessing
        // wrong here costs a retry, never a downgrade in security.
        return /^\d{6}$/.test(value) || /^[a-z0-9]{5}-[a-z0-9]{5}$/i.test(value)
            ? ({ totpCode: value } as StepUp)
            : ({ password: value } as StepUp);
    }, []);
}

// ---- Overview -------------------------------------------------------------

function Overview() {
    const stats = useQuery({ queryKey: ['admin', 'mail', 'stats'], queryFn: () => mailConsoleApi.stats() });
    const [auditOpen, setAuditOpen] = useState(false);

    if (stats.isLoading) return <Spinner />;
    if (!stats.data) return <ErrorNote error={stats.error} />;

    const d = stats.data;
    const usedPct = d.storage.quotaBytes > 0
        ? Math.round((d.storage.usedBytes / d.storage.quotaBytes) * 100)
        : 0;

    return (
        <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Tile icon={Mail} label="Active mailboxes" value={String(d.mailboxes.active)}
                    hint={`${d.mailboxes.shared} shared · ${d.mailboxes.groups} groups`} />
                <Tile icon={Inbox} label="Received today" value={String(d.messages.receivedToday)}
                    hint={`${d.messages.receivedThisWeek} this week`} />
                <Tile icon={Send} label="Sent today" value={String(d.messages.sentToday)}
                    hint={`${d.messages.total.toLocaleString()} messages stored`} />
                <Tile icon={Monitor} label="Open sessions" value={String(d.activeSessions)}
                    hint="Devices with mail unlocked" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border p-4">
                    <div className="mb-2 flex items-center gap-2">
                        <HardDrive className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">Storage</span>
                    </div>
                    <p className="text-2xl font-semibold text-foreground">{formatBytes(d.storage.usedBytes)}</p>
                    <p className="text-xs text-muted-foreground">
                        of {formatBytes(d.storage.quotaBytes)} allocated across all mailboxes
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            className={cn('h-full rounded-full', usedPct > 85 ? 'bg-destructive' : 'bg-primary')}
                            style={{ width: `${Math.min(usedPct, 100)}%` }}
                        />
                    </div>
                </div>

                <div className="rounded-xl border border-border p-4">
                    <div className="mb-2 flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">This week</span>
                    </div>
                    <dl className="space-y-1.5 text-sm">
                        <Row label="Marked as spam" value={String(d.messages.spamThisWeek)} />
                        <Row label="Failed to send" value={String(d.messages.failedThisWeek)}
                            warn={d.messages.failedThisWeek > 0} />
                        <Row label="Suspended mailboxes" value={String(d.mailboxes.suspended)}
                            warn={d.mailboxes.suspended > 0} />
                    </dl>
                </div>
            </div>

            <Button variant="outline" onClick={() => setAuditOpen(true)} className="gap-2 rounded-full">
                <ScrollText className="h-4 w-4" /> Audit log
            </Button>

            <AuditDialog open={auditOpen} onClose={() => setAuditOpen(false)} />
        </div>
    );
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
    return (
        <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={cn('font-medium tabular-nums', warn ? 'text-destructive' : 'text-foreground')}>{value}</dd>
        </div>
    );
}

function Tile({ icon: Icon, label, value, hint }: {
    icon: typeof Mail; label: string; value: string; hint?: string;
}) {
    return (
        <div className="rounded-xl border border-border p-4">
            <div className="mb-1.5 flex items-center gap-2 text-muted-foreground">
                <Icon className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
            </div>
            <p className="text-2xl font-semibold text-foreground">{value}</p>
            {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
    );
}

// ---- Mailbox list ---------------------------------------------------------

function People({ onOpen }: { onOpen: (id: string) => void }) {
    const mailboxes = useQuery({ queryKey: ['admin', 'mailboxes'], queryFn: () => mailAdminApi.list() });
    const [q, setQ] = useState('');

    if (mailboxes.isLoading) return <Spinner />;
    if (!mailboxes.data) return <ErrorNote error={mailboxes.error} />;

    const term = q.trim().toLowerCase();
    const rows = mailboxes.data.mailboxes.filter((m) =>
        !term || m.address.toLowerCase().includes(term) || m.displayName.toLowerCase().includes(term));

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[240px] flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={q} onChange={(e) => setQ(e.target.value)}
                        placeholder="Search by address or name" className="pl-9"
                    />
                </div>
                <p className="text-sm text-muted-foreground">
                    {rows.length} of {mailboxes.data.mailboxes.length} on @{mailboxes.data.domain}
                </p>
            </div>

            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                {rows.map((mailbox) => <MailboxListRow key={mailbox.id} mailbox={mailbox} onOpen={onOpen} />)}
                {rows.length === 0 && (
                    <li className="px-4 py-10 text-center text-sm text-muted-foreground">No mailboxes match that.</li>
                )}
            </ul>
        </div>
    );
}

function MailboxListRow({ mailbox, onOpen }: { mailbox: AdminMailbox; onOpen: (id: string) => void }) {
    const pct = mailbox.quotaBytes > 0 ? Math.round((mailbox.usedBytes / mailbox.quotaBytes) * 100) : 0;

    return (
        <li>
            <button
                onClick={() => onOpen(mailbox.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-muted/50"
            >
                <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: avatarColor(mailbox.address) }}
                >
                    {initials({ name: mailbox.displayName, address: mailbox.address })}
                </span>

                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-foreground">{mailbox.address}</span>
                        {mailbox.isShared && <Badge variant="secondary" className="text-[10px]">shared</Badge>}
                        {mailbox.status !== 'ACTIVE' && <Badge variant="destructive" className="text-[10px]">suspended</Badge>}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{mailbox.displayName}</span>
                </span>

                <span className="hidden w-40 shrink-0 sm:block">
                    <span className="mb-1 block text-right text-[11px] text-muted-foreground">
                        {formatBytes(mailbox.usedBytes)} / {formatBytes(mailbox.quotaBytes)}
                    </span>
                    <span className="block h-1 overflow-hidden rounded-full bg-muted">
                        <span
                            className={cn('block h-full rounded-full', pct > 85 ? 'bg-destructive' : 'bg-primary')}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                    </span>
                </span>

                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
        </li>
    );
}

// ---- One mailbox ----------------------------------------------------------

function MailboxDetail({ id, onBack }: { id: string; onBack: () => void }) {
    const stepUp = useStepUp();
    const detail = useQuery({ queryKey: ['admin', 'mailbox', id], queryFn: () => mailConsoleApi.detail(id) });
    const all = useQuery({ queryKey: ['admin', 'mailboxes'], queryFn: () => mailAdminApi.list() });
    const [busy, setBusy] = useState(false);
    const [issued, setIssued] = useState<{ loginEmail: string; password: string } | null>(null);

    if (detail.isLoading) return <Spinner />;
    if (!detail.data) return <ErrorNote error={detail.error} />;

    const d = detail.data;
    const m = d.mailbox;
    const pct = m.quotaBytes > 0 ? Math.round((m.usedBytes / m.quotaBytes) * 100) : 0;

    const guarded = async (label: string, fn: (credential: StepUp) => Promise<void>) => {
        const credential = stepUp();
        if (!credential) return;
        setBusy(true);
        try {
            await fn(credential);
            void detail.refetch();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : `Could not ${label}`);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-6">
            <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> All mailboxes
            </button>

            <div className="flex flex-wrap items-start gap-4">
                {m.avatarUrl ? (
                    <img src={m.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
                ) : (
                    <span
                        className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white"
                        style={{ backgroundColor: avatarColor(m.address) }}
                    >
                        {initials({ name: m.displayName, address: m.address })}
                    </span>
                )}
                <div className="min-w-0 flex-1">
                    <h1 className="text-lg font-semibold text-foreground">{m.displayName}</h1>
                    <p className="text-sm text-muted-foreground">{m.address}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {m.jobTitle && <Badge variant="outline" className="text-[10px]">{m.jobTitle}</Badge>}
                        {m.department && <Badge variant="outline" className="text-[10px]">{m.department}</Badge>}
                        {m.isShared && <Badge variant="secondary" className="text-[10px]">shared</Badge>}
                        {m.status !== 'ACTIVE' && <Badge variant="destructive" className="text-[10px]">suspended</Badge>}
                    </div>
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Tile icon={Inbox} label="Received today" value={String(d.counts.receivedToday)} />
                <Tile icon={Send} label="Sent today" value={String(d.counts.sentToday)} />
                <Tile icon={Mail} label="Conversations" value={d.counts.threads.toLocaleString()} />
                <Tile icon={Monitor} label="Open sessions" value={String(d.sessions.length)} />
            </div>

            {/* Storage */}
            <Panel title="Storage" icon={HardDrive}>
                <div className="mb-3">
                    <p className="text-sm text-foreground">
                        {formatBytes(m.usedBytes)} used of {formatBytes(m.quotaBytes)} ({pct}%)
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            className={cn('h-full rounded-full', pct > 85 ? 'bg-destructive' : 'bg-primary')}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                    </div>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                    <QuotaControl
                        currentGb={Math.round((m.quotaBytes / 1024 ** 3) * 10) / 10}
                        disabled={busy}
                        onApply={(gb) => guarded('change the quota', async (c) => {
                            await mailConsoleApi.setQuota(id, gb, c);
                            toast.success('Quota updated');
                        })}
                    />
                    <Button
                        variant="outline" size="sm" disabled={busy} className="gap-2 rounded-full"
                        onClick={() => guarded('recalculate usage', async (c) => {
                            await mailConsoleApi.recalculateUsage(id, c);
                            toast.success('Usage recalculated');
                        })}
                    >
                        <RefreshCw className="h-3.5 w-3.5" /> Recalculate
                    </Button>
                </div>
            </Panel>

            {/* Org placement */}
            <Panel title="Place in the organisation" icon={Network}>
                <OrgControl
                    detail={d}
                    options={(all.data?.mailboxes ?? []).filter((x) => x.id !== id && !x.isShared)}
                    disabled={busy}
                    onApply={(payload) => guarded('update the org details', async (c) => {
                        await mailConsoleApi.setOrg(id, payload, c);
                        toast.success('Saved');
                    })}
                />
                {m.reports.length > 0 && (
                    <div className="mt-4">
                        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Direct reports</p>
                        <ul className="flex flex-wrap gap-1.5">
                            {m.reports.map((r) => (
                                <li key={r.id}>
                                    <Badge variant="outline" className="text-[11px]">{r.address}</Badge>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </Panel>

            {/* Account */}
            <Panel title="Account" icon={KeyRound}>
                {d.account ? (
                    <div className="space-y-3">
                        <dl className="space-y-1.5 text-sm">
                            <Row label="Signs in as" value={d.account.email} />
                            <Row label="Role" value={d.account.role} />
                            <Row label="Authenticator 2FA" value={d.account.totpEnabled ? 'Enabled' : 'Not set up'}
                                warn={!d.account.totpEnabled} />
                            <Row label="Must change password" value={d.account.mustChangePassword ? 'Yes' : 'No'} />
                            <Row label="Last activity"
                                value={d.lastActivityAt ? formatFullDate(d.lastActivityAt) : 'Never'} />
                        </dl>

                        <Button
                            variant="outline" size="sm" disabled={busy} className="gap-2 rounded-full"
                            onClick={() => guarded('reset the password', async (c) => {
                                const res = await mailConsoleApi.resetPassword(id, c);
                                setIssued({ loginEmail: res.loginEmail, password: res.temporaryPassword });
                                toast.success(`Password reset. ${res.revokedSessions} session(s) signed out.`);
                            })}
                        >
                            <KeyRound className="h-3.5 w-3.5" /> Issue a new password
                        </Button>
                        <p className="text-xs text-muted-foreground">
                            Signs every device out and forces a new password at the next sign-in. You can
                            reset a password, never read one.
                        </p>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        A shared mailbox has no account of its own — access comes from the grants below.
                    </p>
                )}
            </Panel>

            {d.access.length > 0 && (
                <Panel title="Delegated access" icon={Users}>
                    <ul className="space-y-1.5 text-sm">
                        {d.access.map((a) => (
                            <li key={a.userId} className="flex items-center gap-2">
                                <span className="min-w-0 flex-1 truncate text-foreground">{a.name} · {a.email}</span>
                                <Badge variant="outline" className="text-[10px]">{a.level}</Badge>
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}

            {d.groups.length > 0 && (
                <Panel title="Groups" icon={Mail}>
                    <ul className="flex flex-wrap gap-1.5">
                        {d.groups.map((g) => (
                            <li key={g.id} className="flex items-center gap-1">
                                <Badge variant="outline" className="text-[11px]">{g.address}</Badge>
                                {g.role === 'MANAGER' && <Crown className="h-3 w-3 text-amber-500" />}
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}

            <CredentialDialog issued={issued} onClose={() => setIssued(null)} />
        </div>
    );
}

function QuotaControl({ currentGb, disabled, onApply }: {
    currentGb: number; disabled?: boolean; onApply: (gb: number) => void;
}) {
    const [value, setValue] = useState(String(currentGb));
    return (
        <div>
            <Label htmlFor="quota" className="text-xs">Quota (GB)</Label>
            <div className="mt-1 flex gap-2">
                <Input
                    id="quota" type="number" min={1} max={500} value={value}
                    onChange={(e) => setValue(e.target.value)} className="h-9 w-28"
                />
                <Button
                    size="sm" disabled={disabled || !value || Number(value) === currentGb}
                    onClick={() => onApply(Number(value))} className="rounded-full"
                >
                    Apply
                </Button>
            </div>
        </div>
    );
}

function OrgControl({ detail, options, disabled, onApply }: {
    detail: { mailbox: { jobTitle: string | null; department: string | null; manager: { id: string } | null } };
    options: AdminMailbox[];
    disabled?: boolean;
    onApply: (payload: { jobTitle: string | null; department: string | null; managerMailboxId: string | null }) => void;
}) {
    const [jobTitle, setJobTitle] = useState(detail.mailbox.jobTitle ?? '');
    const [department, setDepartment] = useState(detail.mailbox.department ?? '');
    const [manager, setManager] = useState(detail.mailbox.manager?.id ?? '');

    return (
        <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="job-title" className="text-xs">Job title</Label>
                    <Input id="job-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="e.g. Operations Lead" className="mt-1 h-9" />
                </div>
                <div>
                    <Label htmlFor="department" className="text-xs">Department</Label>
                    <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Operations" className="mt-1 h-9" />
                </div>
            </div>

            <div>
                <Label htmlFor="manager" className="text-xs">Reports to</Label>
                <select
                    id="manager" value={manager} onChange={(e) => setManager(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                    <option value="">— nobody —</option>
                    {options.map((o) => <option key={o.id} value={o.id}>{o.address}</option>)}
                </select>
            </div>

            <Button
                size="sm" disabled={disabled} className="rounded-full"
                onClick={() => onApply({
                    jobTitle: jobTitle.trim() || null,
                    department: department.trim() || null,
                    managerMailboxId: manager || null,
                })}
            >
                Save
            </Button>
        </div>
    );
}

// ---- Bulk onboarding ------------------------------------------------------

const BULK_PLACEHOLDER = `Priya Sharma, priya, priya.sharma@gmail.com
Arjun Rao, arjun, arjun.rao@outlook.com`;

function BulkAdd() {
    const stepUp = useStepUp();
    const [text, setText] = useState('');
    const [result, setResult] = useState<BulkResult | null>(null);
    const [busy, setBusy] = useState(false);

    /** name, local part, personal sign-in address — one person per line. */
    const parse = (): { rows: BulkRow[]; bad: string[] } => {
        const rows: BulkRow[] = [];
        const bad: string[] = [];
        for (const line of text.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            const parts = trimmed.split(',').map((p) => p.trim());
            if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) { bad.push(trimmed); continue; }
            rows.push({
                name: parts[0], localPart: parts[1].toLowerCase(), loginEmail: parts[2],
                jobTitle: parts[3] || undefined, department: parts[4] || undefined,
            });
        }
        return { rows, bad };
    };

    const run = async (commit: boolean) => {
        const { rows, bad } = parse();
        if (bad.length) { toast.error(`${bad.length} line(s) are not in the expected shape.`); return; }
        if (rows.length === 0) { toast.error('Nothing to add.'); return; }

        const credential = stepUp();
        if (!credential) return;

        setBusy(true);
        try {
            setResult(await mailConsoleApi.bulk(rows, commit, credential));
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Bulk add failed');
        } finally {
            setBusy(false);
        }
    };

    const copyAll = () => {
        const text = (result?.results ?? [])
            .filter((r) => r.temporaryPassword)
            .map((r) => `${r.address}\t${r.loginEmail}\t${r.temporaryPassword}`)
            .join('\n');
        void navigator.clipboard.writeText(text);
        toast.success('Credentials copied');
    };

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border p-4">
                <Label htmlFor="bulk">People to add</Label>
                <p className="mb-2 mt-0.5 text-xs text-muted-foreground">
                    One per line: <span className="font-mono">Full name, mailbox, sign-in email</span>.
                    Job title and department may follow, also comma-separated. The sign-in email is
                    their own personal address — they cannot read the new mailbox until they can log in.
                </p>
                <textarea
                    id="bulk"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={BULK_PLACEHOLDER}
                    rows={8}
                    className="w-full rounded-lg border border-input bg-background p-3 font-mono text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" disabled={busy} onClick={() => void run(false)} className="gap-2 rounded-full">
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Check first
                    </Button>
                    <Button disabled={busy} onClick={() => void run(true)} className="gap-2 rounded-full">
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} Create mailboxes
                    </Button>
                </div>
            </div>

            {result && (
                <div className="rounded-xl border border-border">
                    <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
                        <p className="text-sm font-medium text-foreground">
                            {result.committed ? `${result.created} created` : `${result.created} ready`}
                            {result.failed > 0 && `, ${result.failed} rejected`}
                        </p>
                        {result.results.some((r) => r.temporaryPassword) && (
                            <Button size="sm" variant="outline" onClick={copyAll} className="ml-auto gap-2 rounded-full">
                                <Copy className="h-3.5 w-3.5" /> Copy all credentials
                            </Button>
                        )}
                    </div>

                    {result.results.some((r) => r.temporaryPassword) && (
                        <p className="flex items-start gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            These passwords are shown once and are not stored. Copy them now — each person
                            must replace theirs at first sign-in.
                        </p>
                    )}

                    <ul className="divide-y divide-border">
                        {result.results.map((r) => (
                            <li key={r.address} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm">
                                <span className={cn('h-2 w-2 shrink-0 rounded-full',
                                    r.status === 'ok' ? 'bg-emerald-500' : 'bg-destructive')} />
                                <span className="min-w-0 flex-1 truncate text-foreground">{r.address}</span>
                                {r.temporaryPassword
                                    ? <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs">{r.temporaryPassword}</code>
                                    : <span className="text-xs text-muted-foreground">{r.message}</span>}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

// ---- Hierarchy ------------------------------------------------------------

function Hierarchy({ onOpen }: { onOpen: (id: string) => void }) {
    const tree = useQuery({ queryKey: ['admin', 'mail', 'hierarchy'], queryFn: () => mailConsoleApi.hierarchy() });

    if (tree.isLoading) return <Spinner />;
    if (!tree.data) return <ErrorNote error={tree.error} />;

    const nodes = tree.data.mailboxes;
    const byManager = new Map<string | null, HierarchyNode[]>();
    for (const node of nodes) {
        const key = node.managerMailboxId ?? null;
        byManager.set(key, [...(byManager.get(key) ?? []), node]);
    }

    // The server guarantees the graph is acyclic, so a plain recursive render is safe.
    const render = (managerId: string | null, depth: number): React.ReactNode => (
        (byManager.get(managerId) ?? []).map((node) => (
            <li key={node.id}>
                <button
                    onClick={() => onOpen(node.id)}
                    style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
                    className="flex w-full items-center gap-2.5 py-2 pr-3 text-left transition hover:bg-muted/50"
                >
                    <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: avatarColor(node.address) }}
                    >
                        {initials({ name: node.displayName, address: node.address })}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-foreground">{node.displayName}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                            {node.jobTitle ? `${node.jobTitle} · ` : ''}{node.address}
                        </span>
                    </span>
                </button>
                {(byManager.get(node.id)?.length ?? 0) > 0 && (
                    <ul className="border-l border-border">{render(node.id, depth + 1)}</ul>
                )}
            </li>
        ))
    );

    const rootCount = byManager.get(null)?.length ?? 0;

    return (
        <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
                Set who reports to whom on each mailbox. Everyone without a manager sits at the top.
            </p>
            {rootCount === nodes.length && nodes.length > 1 && (
                <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                    Nobody has a manager set yet, so this is a flat list. Open a mailbox and set
                    &ldquo;Reports to&rdquo; to build the tree.
                </p>
            )}
            <ul className="overflow-hidden rounded-xl border border-border">{render(null, 0)}</ul>
        </div>
    );
}

// ---- Shared bits ----------------------------------------------------------

function Panel({ title, icon: Icon, children }: {
    title: string; icon: typeof Mail; children: React.ReactNode;
}) {
    return (
        <section className="rounded-xl border border-border p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Icon className="h-4 w-4 text-muted-foreground" /> {title}
            </h2>
            {children}
        </section>
    );
}

function Spinner() {
    return (
        <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
    );
}

function ErrorNote({ error }: { error: unknown }) {
    return (
        <p className="py-10 text-center text-destructive">
            {error instanceof Error ? error.message : 'Could not load that.'}
        </p>
    );
}

function CredentialDialog({ issued, onClose }: {
    issued: { loginEmail: string; password: string } | null; onClose: () => void;
}) {
    const [copied, setCopied] = useState(false);

    return (
        <Dialog open={Boolean(issued)} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="mail-root max-w-md">
                <DialogHeader>
                    <DialogTitle>New password issued</DialogTitle>
                </DialogHeader>
                {issued && (
                    <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Hand these over directly. This is the only time the password is shown —
                            it is not stored anywhere it can be read back.
                        </p>
                        <dl className="space-y-2 rounded-lg border border-border p-3 text-sm">
                            <div>
                                <dt className="text-xs text-muted-foreground">Sign in with</dt>
                                <dd className="font-medium text-foreground">{issued.loginEmail}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted-foreground">Temporary password</dt>
                                <dd className="font-mono text-foreground">{issued.password}</dd>
                            </div>
                        </dl>
                        <Button
                            variant="outline" className="w-full gap-2 rounded-full"
                            onClick={() => {
                                void navigator.clipboard.writeText(`${issued.loginEmail}\n${issued.password}`);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 2000);
                            }}
                        >
                            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copied ? 'Copied' : 'Copy both'}
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

function AuditDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const audit = useQuery({
        queryKey: ['admin', 'mail', 'audit'],
        queryFn: () => mailAdminApi.audit(),
        enabled: open,
    });

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="mail-root max-h-[80vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Mail audit log</DialogTitle>
                </DialogHeader>
                {audit.isLoading && <Spinner />}
                <ul className="divide-y divide-border text-sm">
                    {audit.data?.logs.map((entry) => (
                        <li key={entry.id} className="py-2.5">
                            <p className="font-medium text-foreground">{entry.action}</p>
                            <p className="text-xs text-muted-foreground">
                                {entry.actorEmail || 'system'}
                                {entry.targetAddress ? ` → ${entry.targetAddress}` : ''}
                                {' · '}{formatFullDate(entry.createdAt)}
                                {entry.ip ? ` · ${entry.ip}` : ''}
                            </p>
                        </li>
                    ))}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
