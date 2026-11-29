import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    Loader2, Plus, Trash2, ShieldOff, Monitor, LogOut, Upload, X,
    Sun, Moon, Laptop, Users, Crown, Mail as MailIcon, Check,
    User, PenLine, Palette, Plane, Tag as TagIcon, ShieldCheck, Star,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
    mailApi, MailboxDetail, MailLabel, MailTheme, MailDensity, MailReadingPane, MailGroup,
    MailSignature, MailPresence,
} from '@/lib/mail-api';
import { formatFullDate, initials, avatarColor } from '../utils';

interface MailSettingsDialogProps {
    open: boolean;
    mailbox: MailboxDetail;
    labels: MailLabel[];
    canWrite: boolean;
    onClose: () => void;
    onChanged: () => void;
}

const SECTIONS = [
    { value: 'general', label: 'General', icon: User, hint: 'Name, picture, status' },
    { value: 'signatures', label: 'Signatures', icon: PenLine, hint: 'What signs off your mail' },
    { value: 'appearance', label: 'Appearance', icon: Palette, hint: 'Theme, density, layout' },
    { value: 'vacation', label: 'Vacation', icon: Plane, hint: 'Auto-reply while away' },
    { value: 'groups', label: 'Groups', icon: Users, hint: 'Shared addresses' },
    { value: 'labels', label: 'Labels', icon: TagIcon, hint: 'Colour-coded filing' },
    { value: 'blocked', label: 'Blocked', icon: ShieldOff, hint: 'Senders sent to spam' },
    { value: 'security', label: 'Security', icon: ShieldCheck, hint: 'Devices and sessions' },
] as const;

export default function MailSettingsDialog({
    open, mailbox, labels, canWrite, onClose, onChanged,
}: MailSettingsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="mail-root flex max-h-[86vh] w-[min(56rem,95vw)] max-w-none flex-col overflow-hidden p-0">
                <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
                    <DialogTitle className="text-base">Settings</DialogTitle>
                    <p className="text-sm text-muted-foreground">{mailbox.address}</p>
                </DialogHeader>
                <SettingsBody mailbox={mailbox} labels={labels} canWrite={canWrite} onChanged={onChanged} />
            </DialogContent>
        </Dialog>
    );
}

function SettingsBody({ mailbox, labels, canWrite, onChanged }: {
    mailbox: MailboxDetail; labels: MailLabel[]; canWrite: boolean; onChanged: () => void;
}) {
    const [section, setSection] = useState<string>('general');
    const active = SECTIONS.find((s) => s.value === section) ?? SECTIONS[0];

    return (
        <div className="flex min-h-0 flex-1">
            {/* A rail rather than a row of tabs: eight destinations do not fit across
                the top without shrinking every label into an abbreviation. */}
            <nav className="hidden w-56 shrink-0 overflow-y-auto border-r border-border bg-muted/30 p-2 sm:block">
                {SECTIONS.map((item) => (
                    <button
                        key={item.value}
                        onClick={() => setSection(item.value)}
                        className={cn(
                            'flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition',
                            section === item.value
                                ? 'bg-primary/10 text-primary'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                    >
                        <item.icon className="mt-0.5 h-4 w-4 shrink-0" />
                        <span className="min-w-0">
                            <span className="block text-sm font-medium">{item.label}</span>
                            <span className="block truncate text-[11px] opacity-70">{item.hint}</span>
                        </span>
                    </button>
                ))}
            </nav>

            <div className="min-w-0 flex-1 overflow-y-auto">
                <div className="sm:hidden">
                    <select
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                        className="h-11 w-full border-b border-border bg-background px-4 text-sm"
                    >
                        {SECTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                </div>

                <div className="p-6">
                    <header className="mb-5">
                        <h2 className="text-base font-semibold text-foreground">{active.label}</h2>
                        <p className="text-xs text-muted-foreground">{active.hint}</p>
                    </header>

                    {section === 'general' && <GeneralTab mailbox={mailbox} canWrite={canWrite} onChanged={onChanged} />}
                    {section === 'signatures' && <SignaturesTab canWrite={canWrite} />}
                    {section === 'appearance' && <AppearanceTab mailbox={mailbox} canWrite={canWrite} onChanged={onChanged} />}
                    {section === 'vacation' && <VacationTab mailbox={mailbox} canWrite={canWrite} onChanged={onChanged} />}
                    {section === 'groups' && <GroupsTab mailbox={mailbox} />}
                    {section === 'labels' && <LabelsTab labels={labels} canWrite={canWrite} onChanged={onChanged} />}
                    {section === 'blocked' && <BlockedTab canWrite={canWrite} />}
                    {section === 'security' && <SecurityTab />}
                </div>
            </div>
        </div>
    );
}

const PRESENCE_CHOICES: { value: MailPresence; label: string; dot: string }[] = [
    { value: 'ONLINE', label: 'Available', dot: 'bg-emerald-500' },
    { value: 'BUSY', label: 'Busy', dot: 'bg-red-500' },
    { value: 'AWAY', label: 'Away', dot: 'bg-amber-500' },
    { value: 'OUT_OF_OFFICE', label: 'Out of office', dot: 'bg-violet-500' },
    { value: 'OFFLINE', label: 'Appear offline', dot: 'bg-muted-foreground/50' },
];

// General: who you are──

function GeneralTab({ mailbox, canWrite, onChanged }: {
    mailbox: MailboxDetail; canWrite: boolean; onChanged: () => void;
}) {
    const [displayName, setDisplayName] = useState(mailbox.displayName);
    const [autoReplyOn, setAutoReplyOn] = useState(mailbox.autoReplyOn);
    const [autoReplySubject, setAutoReplySubject] = useState(mailbox.autoReplySubject ?? '');
    const [autoReplyStart, setAutoReplyStart] = useState(mailbox.autoReplyStart?.slice(0, 10) ?? '');
    const [autoReplyUntil, setAutoReplyUntil] = useState(mailbox.autoReplyUntil?.slice(0, 10) ?? '');
    const [avatarUrl, setAvatarUrl] = useState(mailbox.avatarUrl);
    const [presence, setPresence] = useState<MailPresence>(mailbox.presence);
    const [presenceMessage, setPresenceMessage] = useState(mailbox.presenceMessage ?? '');
    const [presenceBusy, setPresenceBusy] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    const signatureRef = useRef<HTMLDivElement>(null);
    const autoReplyRef = useRef<HTMLDivElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (signatureRef.current) signatureRef.current.innerHTML = mailbox.signatureHtml ?? '';
        if (autoReplyRef.current) autoReplyRef.current.innerHTML = mailbox.autoReplyBody ?? '';
    }, [mailbox.signatureHtml, mailbox.autoReplyBody]);

    const save = async () => {
        setSaving(true);
        try {
            await mailApi.updateSettings({ displayName });
            toast.success('Saved');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not save');
        } finally {
            setSaving(false);
        }
    };

    const pickAvatar = async (file: File | undefined) => {
        if (!file) return;
        setUploading(true);
        try {
            const res = await mailApi.uploadAvatar(file);
            setAvatarUrl(res.mailbox.avatarUrl);
            toast.success('Picture updated');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not upload that picture');
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const applyPresence = async (next: MailPresence) => {
        setPresenceBusy(true);
        setPresence(next);
        try {
            await mailApi.setPresence({ presence: next, message: presenceMessage.trim() || null });
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not update your status');
        } finally {
            setPresenceBusy(false);
        }
    };

    const clearAvatar = async () => {
        try {
            await mailApi.removeAvatar();
            setAvatarUrl(null);
            onChanged();
        } catch {
            toast.error('Could not remove the picture');
        }
    };

    return (
        <div className="space-y-7">
            <section>
                <h3 className="mb-3 text-sm font-semibold text-foreground">Profile</h3>
                <div className="flex items-center gap-4">
                    {avatarUrl ? (
                        <img src={avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
                    ) : (
                        <span
                            className="flex h-16 w-16 items-center justify-center rounded-full text-lg font-bold text-white"
                            style={{ backgroundColor: avatarColor(mailbox.address) }}
                        >
                            {initials({ name: mailbox.displayName, address: mailbox.address })}
                        </span>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline" size="sm" className="gap-2 rounded-full"
                            disabled={!canWrite || uploading}
                            onClick={() => fileRef.current?.click()}
                        >
                            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                            {avatarUrl ? 'Change picture' : 'Add picture'}
                        </Button>
                        {avatarUrl && (
                            <Button
                                variant="ghost" size="sm" className="gap-2 rounded-full text-muted-foreground"
                                disabled={!canWrite} onClick={clearAvatar}
                            >
                                <X className="h-3.5 w-3.5" /> Remove
                            </Button>
                        )}
                        <input
                            ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => pickAvatar(e.target.files?.[0])}
                        />
                    </div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB. Cropped to a square.</p>
            </section>

            <section>
                <Label>Status</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                    {PRESENCE_CHOICES.map((choice) => (
                        <button
                            key={choice.value}
                            type="button"
                            disabled={!canWrite || presenceBusy}
                            onClick={() => void applyPresence(choice.value)}
                            className={cn(
                                'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition disabled:opacity-50',
                                presence === choice.value
                                    ? 'border-primary bg-primary/10 font-medium text-primary'
                                    : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
                            )}
                        >
                            <span className={cn('h-2 w-2 rounded-full', choice.dot)} />
                            {choice.label}
                        </button>
                    ))}
                </div>
                <Input
                    value={presenceMessage}
                    onChange={(e) => setPresenceMessage(e.target.value)}
                    onBlur={() => void applyPresence(presence)}
                    disabled={!canWrite}
                    maxLength={140}
                    placeholder="A short note colleagues will see"
                    className="mt-2.5"
                />
            </section>

            <section>
                <Label htmlFor="mail-display-name">Display name</Label>
                <Input
                    id="mail-display-name" value={displayName} disabled={!canWrite}
                    onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                    Recipients see this next to {mailbox.address}.
                </p>
            </section>


            <Button onClick={save} disabled={saving || !canWrite} className="gap-2 rounded-full">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save changes
            </Button>
        </div>
    );
}

// ── Appearance ──────────────────────────────────────────────────────────────

/** A labelled row of mutually exclusive choices — used for every appearance option. */
function ChoiceRow<T extends string>({ label, hint, value, options, disabled, onChange }: {
    label: string;
    hint?: string;
    value: T;
    options: { value: T; label: string; icon?: React.ReactNode }[];
    disabled?: boolean;
    onChange: (value: T) => void;
}) {
    return (
        <div className="space-y-2">
            <div>
                <Label>{label}</Label>
                {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition disabled:opacity-50',
                            value === option.value
                                ? 'border-primary bg-primary/10 font-medium text-primary'
                                : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
                        )}
                    >
                        {option.icon}
                        {option.label}
                        {value === option.value && <Check className="h-3.5 w-3.5" />}
                    </button>
                ))}
            </div>
        </div>
    );
}

function AppearanceTab({ mailbox, canWrite, onChanged }: {
    mailbox: MailboxDetail; canWrite: boolean; onChanged: () => void;
}) {
    const [pending, setPending] = useState<string | null>(null);

    /**
     * Appearance changes save immediately rather than behind a Save button. They are
     * instantly visible and trivially reversible, so a confirmation step would only be
     * in the way.
     */
    const apply = async (patch: Parameters<typeof mailApi.updateSettings>[0], key: string) => {
        setPending(key);
        try {
            await mailApi.updateSettings(patch);
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not save that');
        } finally {
            setPending(null);
        }
    };

    return (
        <div className="space-y-7">
            <ChoiceRow<MailTheme>
                label="Theme"
                hint="Follows your device unless you pick one."
                value={mailbox.theme}
                disabled={!canWrite || pending === 'theme'}
                onChange={(theme) => apply({ theme }, 'theme')}
                options={[
                    { value: 'SYSTEM', label: 'System', icon: <Laptop className="h-3.5 w-3.5" /> },
                    { value: 'LIGHT', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
                    { value: 'DARK', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
                ]}
            />

            <ChoiceRow<MailDensity>
                label="Density"
                hint="How much vertical space each conversation takes. Compact hides the preview line."
                value={mailbox.density}
                disabled={!canWrite || pending === 'density'}
                onChange={(density) => apply({ density }, 'density')}
                options={[
                    { value: 'COMFORTABLE', label: 'Comfortable' },
                    { value: 'COZY', label: 'Cozy' },
                    { value: 'COMPACT', label: 'Compact' },
                ]}
            />

            <ChoiceRow<MailReadingPane>
                label="Reading pane"
                hint="Where a conversation opens. Off gives it the full width."
                value={mailbox.readingPane}
                disabled={!canWrite || pending === 'readingPane'}
                onChange={(readingPane) => apply({ readingPane }, 'readingPane')}
                options={[
                    { value: 'RIGHT', label: 'Right of list' },
                    { value: 'BOTTOM', label: 'Below list' },
                    { value: 'OFF', label: 'Off' },
                ]}
            />

            <ChoiceRow<string>
                label="Undo send"
                hint="How long a message is held before it actually goes out."
                value={String(mailbox.undoSendSeconds)}
                disabled={!canWrite || pending === 'undo'}
                onChange={(v) => apply({ undoSendSeconds: Number(v) }, 'undo')}
                options={[5, 10, 15, 20, 30].map((n) => ({ value: String(n), label: `${n}s` }))}
            />

            <div className="space-y-4 rounded-lg border border-border p-4">
                <ToggleRow
                    label="Preview text"
                    hint="Show the first line of each message under its subject."
                    checked={mailbox.showSnippets}
                    disabled={!canWrite || pending === 'snippets'}
                    onChange={(showSnippets) => apply({ showSnippets }, 'snippets')}
                />
                <ToggleRow
                    label="Send and archive"
                    hint="Add a button that sends a reply and archives the conversation in one step."
                    checked={mailbox.sendAndArchive}
                    disabled={!canWrite || pending === 'sendArchive'}
                    onChange={(sendAndArchive) => apply({ sendAndArchive }, 'sendArchive')}
                />
                <ToggleRow
                    label="Always load remote images"
                    hint="Off is safer — images hosted by the sender act as read receipts."
                    checked={mailbox.loadRemoteImages}
                    disabled={!canWrite || pending === 'images'}
                    onChange={(loadRemoteImages) => apply({ loadRemoteImages }, 'images')}
                />
            </div>
        </div>
    );
}

function ToggleRow({ label, hint, checked, disabled, onChange }: {
    label: string; hint: string; checked: boolean; disabled?: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <Label>{label}</Label>
                <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
            </div>
            <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
        </div>
    );
}

// ── Groups ──────────────────────────────────────────────────────────────────

function GroupsTab({ mailbox }: { mailbox: MailboxDetail }) {
    const groups = useQuery({ queryKey: ['mail', 'groups'], queryFn: () => mailApi.listGroups() });
    const [creating, setCreating] = useState(false);
    const [localPart, setLocalPart] = useState('');
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);

    const create = async () => {
        setBusy(true);
        try {
            await mailApi.createGroup({ localPart: localPart.trim().toLowerCase(), name: name.trim() });
            toast.success('Group created');
            setCreating(false); setLocalPart(''); setName('');
            void groups.refetch();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not create the group');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                A group is one address that reaches everyone on it. Members with a mailbox here get a real
                copy they can reply to; anyone else is forwarded.
            </p>

            {groups.data?.canCreate && !creating && (
                <Button variant="outline" className="gap-2 rounded-full" onClick={() => setCreating(true)}>
                    <Plus className="h-4 w-4" /> New group
                </Button>
            )}

            {creating && (
                <div className="space-y-3 rounded-lg border border-border p-4">
                    <div>
                        <Label htmlFor="group-local">Address</Label>
                        <div className="mt-1.5 flex items-center gap-2">
                            <Input
                                id="group-local" value={localPart} placeholder="team"
                                onChange={(e) => setLocalPart(e.target.value.toLowerCase())}
                            />
                            <span className="shrink-0 text-sm text-muted-foreground">@{groups.data?.domain}</span>
                        </div>
                    </div>
                    <div>
                        <Label htmlFor="group-name">Name</Label>
                        <Input id="group-name" value={name} placeholder="Core Team"
                            onChange={(e) => setName(e.target.value)} className="mt-1.5" />
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={create} disabled={busy || !localPart.trim() || !name.trim()} className="gap-2 rounded-full">
                            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Create
                        </Button>
                        <Button variant="ghost" onClick={() => setCreating(false)}>Cancel</Button>
                    </div>
                </div>
            )}

            {groups.isLoading && (
                <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            )}

            {groups.data?.groups.length === 0 && !creating && (
                <p className="py-8 text-center text-sm text-muted-foreground">No groups yet.</p>
            )}

            <div className="space-y-3">
                {groups.data?.groups.map((group) => (
                    <GroupCard key={group.id} group={group} mailbox={mailbox} onChanged={() => void groups.refetch()} />
                ))}
            </div>
        </div>
    );
}

function GroupCard({ group, mailbox, onChanged }: {
    group: MailGroup; mailbox: MailboxDetail; onChanged: () => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const [newMember, setNewMember] = useState('');
    const [busy, setBusy] = useState(false);

    const addMember = async () => {
        if (!newMember.trim()) return;
        setBusy(true);
        try {
            await mailApi.addGroupMember(group.id, newMember.trim());
            setNewMember('');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not add that member');
        } finally {
            setBusy(false);
        }
    };

    const removeMember = async (memberId: string) => {
        try {
            await mailApi.removeGroupMember(group.id, memberId);
            onChanged();
        } catch {
            toast.error('Could not remove that member');
        }
    };

    const POLICY_LABEL: Record<string, string> = {
        ANYONE: 'Anyone can post',
        DOMAIN: 'Staff only',
        MEMBERS: 'Members only',
    };

    return (
        <div className="rounded-lg border border-border">
            <button
                onClick={() => setExpanded((v) => !v)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
            >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Users className="h-4 w-4 text-primary" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{group.name}</span>
                        {group.isMember && <Badge variant="secondary" className="text-[10px]">You are a member</Badge>}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                        {group.address} · {group.memberCount} member{group.memberCount === 1 ? '' : 's'} · {POLICY_LABEL[group.postPolicy]}
                    </span>
                </span>
            </button>

            {expanded && (
                <div className="space-y-3 border-t border-border px-4 py-3">
                    <ul className="space-y-1.5">
                        {group.members.map((member) => (
                            <li key={member.id} className="flex items-center gap-2.5 text-sm">
                                {member.avatarUrl ? (
                                    <img src={member.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                                ) : (
                                    <span
                                        className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                                        style={{ backgroundColor: avatarColor(member.address) }}
                                    >
                                        {initials({ name: member.displayName, address: member.address })}
                                    </span>
                                )}
                                <span className="min-w-0 flex-1 truncate text-foreground">
                                    {member.displayName || member.address}
                                </span>
                                {member.role === 'MANAGER' && (
                                    <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Manager" />
                                )}
                                {!member.isInternal && (
                                    <Badge variant="outline" className="shrink-0 text-[10px]">external</Badge>
                                )}
                                {group.canManage && (
                                    <button
                                        onClick={() => removeMember(member.id)}
                                        aria-label={`Remove ${member.address}`}
                                        className="shrink-0 rounded p-1 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </li>
                        ))}
                        {group.members.length === 0 && (
                            <li className="py-2 text-xs text-muted-foreground">
                                No members yet — mail to this address will go nowhere.
                            </li>
                        )}
                    </ul>

                    {group.canManage && (
                        <div className="flex gap-2">
                            <Input
                                value={newMember}
                                onChange={(e) => setNewMember(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && addMember()}
                                placeholder="name@igniteroom.in or an external address"
                                className="h-9"
                            />
                            <Button size="sm" onClick={addMember} disabled={busy || !newMember.trim()} className="gap-1.5">
                                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                                Add
                            </Button>
                        </div>
                    )}

                    <p className="text-xs text-muted-foreground">
                        <MailIcon className="mr-1 inline h-3 w-3" />
                        Write to <span className="font-medium text-foreground">{group.address}</span> to reach everyone here.
                        {mailbox.address === group.address && ' This mailbox is the group itself.'}
                    </p>
                </div>
            )}
        </div>
    );
}

// ── Labels ──────────────────────────────────────────────────────────────────

function LabelsTab({ labels, canWrite, onChanged }: {
    labels: MailLabel[]; canWrite: boolean; onChanged: () => void;
}) {
    const [name, setName] = useState('');
    const [color, setColor] = useState('#E10E43');
    const [busy, setBusy] = useState(false);

    const create = async () => {
        if (!name.trim()) return;
        setBusy(true);
        try {
            await mailApi.createLabel(name.trim(), color);
            setName('');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not create the label');
        } finally {
            setBusy(false);
        }
    };

    const remove = async (id: string, labelName: string) => {
        if (!window.confirm(`Delete "${labelName}"? Conversations keep their mail, they just lose the label.`)) return;
        try {
            await mailApi.deleteLabel(id);
            onChanged();
        } catch {
            toast.error('Could not delete that label');
        }
    };

    return (
        <div className="space-y-4">
            {canWrite && (
                <div className="flex items-end gap-2">
                    <div className="flex-1">
                        <Label htmlFor="new-label">New label</Label>
                        <Input
                            id="new-label" value={name} placeholder="e.g. Partners" className="mt-1.5"
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && create()}
                        />
                    </div>
                    <input
                        type="color" value={color} aria-label="Label colour"
                        onChange={(e) => setColor(e.target.value)}
                        className="h-10 w-12 cursor-pointer rounded border border-input bg-background"
                    />
                    <Button onClick={create} disabled={busy || !name.trim()} className="h-10 gap-1.5">
                        <Plus className="h-4 w-4" /> Add
                    </Button>
                </div>
            )}

            <ul className="divide-y divide-border rounded-lg border border-border">
                {labels.length === 0 && (
                    <li className="px-4 py-6 text-center text-sm text-muted-foreground">No labels yet.</li>
                )}
                {labels.map((label) => (
                    <li key={label.id} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: label.color }} />
                        <span className="flex-1 text-sm text-foreground">{label.name}</span>
                        {canWrite && (
                            <button
                                onClick={() => remove(label.id, label.name)}
                                aria-label={`Delete ${label.name}`}
                                className="rounded p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ── Blocked senders ─────────────────────────────────────────────────────────

function BlockedTab({ canWrite }: { canWrite: boolean }) {
    const [pattern, setPattern] = useState('');
    const blocks = useQuery({ queryKey: ['mail', 'blocks'], queryFn: () => mailApi.listBlocks() });

    const add = async () => {
        if (!pattern.trim()) return;
        try {
            await mailApi.createBlock(pattern.trim());
            setPattern('');
            void blocks.refetch();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not block that sender');
        }
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Mail from a blocked address — or from any address at a blocked domain — goes straight to Spam.
            </p>

            {canWrite && (
                <div className="flex items-end gap-2">
                    <div className="flex-1">
                        <Label htmlFor="block-pattern">Address or domain</Label>
                        <Input
                            id="block-pattern" value={pattern} className="mt-1.5"
                            placeholder="spammer@example.com or example.com"
                            onChange={(e) => setPattern(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && add()}
                        />
                    </div>
                    <Button onClick={add} disabled={!pattern.trim()} className="h-10 gap-1.5">
                        <ShieldOff className="h-4 w-4" /> Block
                    </Button>
                </div>
            )}

            <ul className="divide-y divide-border rounded-lg border border-border">
                {blocks.isLoading && (
                    <li className="flex justify-center px-4 py-6"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></li>
                )}
                {blocks.data?.blocks.length === 0 && (
                    <li className="px-4 py-6 text-center text-sm text-muted-foreground">Nothing blocked.</li>
                )}
                {blocks.data?.blocks.map((block) => (
                    <li key={block.id} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="flex-1 font-mono text-sm text-foreground">{block.pattern}</span>
                        {canWrite && (
                            <button
                                onClick={async () => {
                                    try { await mailApi.deleteBlock(block.id); void blocks.refetch(); }
                                    catch { toast.error('Could not unblock that sender'); }
                                }}
                                aria-label={`Unblock ${block.pattern}`}
                                className="rounded p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ── Security ────────────────────────────────────────────────────────────────

function SecurityTab() {
    const sessions = useQuery({ queryKey: ['mail', 'sessions'], queryFn: () => mailApi.listSessions() });
    const [busy, setBusy] = useState(false);

    const revokeOthers = async () => {
        setBusy(true);
        try {
            const res = await mailApi.revokeOtherSessions();
            toast.success(res.revoked > 0 ? `Signed out ${res.revoked} other session(s)` : 'No other sessions were open');
            void sessions.refetch();
        } catch {
            toast.error('Could not sign out other sessions');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Every device that has unlocked this mailbox holds its own short-lived session. Signing one out
                cuts its access immediately, without touching your Ignite Room login.
            </p>

            <ul className="divide-y divide-border rounded-lg border border-border">
                {sessions.isLoading && (
                    <li className="flex justify-center px-4 py-6"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></li>
                )}
                {sessions.data?.sessions.map((session) => (
                    <li key={session.id} className="flex items-start gap-3 px-4 py-3">
                        <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground">
                                {session.address}
                                {session.isCurrent && (
                                    <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                        This device
                                    </span>
                                )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {session.ip || 'unknown IP'} · last active {formatFullDate(session.lastSeenAt)}
                            </p>
                            <p className="text-xs text-muted-foreground">Expires {formatFullDate(session.expiresAt)}</p>
                        </div>
                    </li>
                ))}
            </ul>

            <Button onClick={revokeOthers} disabled={busy} variant="outline" className="gap-2 rounded-full">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                Sign out all other devices
            </Button>
        </div>
    );
}

// ---- Signatures ----------------------------------------------------------

function SignaturesTab({ canWrite }: { canWrite: boolean }) {
    const signatures = useQuery({ queryKey: ['mail', 'signatures'], queryFn: () => mailApi.listSignatures() });
    const [editing, setEditing] = useState<MailSignature | 'new' | null>(null);

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Keep as many as you need &mdash; one for new mail, a shorter one for replies. The
                composer can swap between them while you write.
            </p>

            {signatures.isLoading && (
                <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            )}

            <ul className="space-y-2">
                {signatures.data?.signatures.map((signature) => (
                    <li key={signature.id} className="rounded-lg border border-border">
                        <div className="flex items-center gap-2 px-4 py-2.5">
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-medium text-foreground">{signature.name}</span>
                                    {signature.isDefault && (
                                        <Badge variant="secondary" className="gap-1 text-[10px]">
                                            <Star className="h-2.5 w-2.5" /> New mail
                                        </Badge>
                                    )}
                                    {signature.isReplyDefault && (
                                        <Badge variant="outline" className="text-[10px]">Replies</Badge>
                                    )}
                                </span>
                            </span>
                            {canWrite && (
                                <>
                                    <Button variant="ghost" size="sm" onClick={() => setEditing(signature)}>Edit</Button>
                                    <button
                                        aria-label={`Delete ${signature.name}`}
                                        onClick={async () => {
                                            if (!window.confirm(`Delete the signature "${signature.name}"?`)) return;
                                            try { await mailApi.deleteSignature(signature.id); void signatures.refetch(); }
                                            catch { toast.error('Could not delete that signature'); }
                                        }}
                                        className="rounded p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </>
                            )}
                        </div>
                        <div
                            className="border-t border-border px-4 py-3 text-xs text-muted-foreground [&_a]:text-primary [&_a]:underline"
                            /* Already sanitised server-side, by the same allowlist inbound mail passes. */
                            dangerouslySetInnerHTML={{ __html: signature.html }}
                        />
                    </li>
                ))}
            </ul>

            {signatures.data?.signatures.length === 0 && !editing && (
                <p className="py-6 text-center text-sm text-muted-foreground">No signatures yet.</p>
            )}

            {canWrite && !editing && (
                <Button variant="outline" className="gap-2 rounded-full" onClick={() => setEditing('new')}>
                    <Plus className="h-4 w-4" /> New signature
                </Button>
            )}

            {editing && (
                <SignatureEditor
                    signature={editing === 'new' ? null : editing}
                    onDone={() => { setEditing(null); void signatures.refetch(); }}
                    onCancel={() => setEditing(null)}
                />
            )}
        </div>
    );
}

function SignatureEditor({ signature, onDone, onCancel }: {
    signature: MailSignature | null; onDone: () => void; onCancel: () => void;
}) {
    const [name, setName] = useState(signature?.name ?? '');
    const [isDefault, setIsDefault] = useState(signature?.isDefault ?? false);
    const [isReplyDefault, setIsReplyDefault] = useState(signature?.isReplyDefault ?? false);
    const [busy, setBusy] = useState(false);
    const bodyRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (bodyRef.current) bodyRef.current.innerHTML = signature?.html ?? '';
    }, [signature]);

    const save = async () => {
        setBusy(true);
        try {
            const payload = {
                name: name.trim(),
                html: bodyRef.current?.innerHTML ?? '',
                isDefault,
                isReplyDefault,
            };
            if (signature) await mailApi.updateSignature(signature.id, payload);
            else await mailApi.createSignature(payload);
            onDone();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not save that signature');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-4">
            <div>
                <Label htmlFor="sig-name">Name</Label>
                <Input
                    id="sig-name" value={name} autoFocus className="mt-1.5"
                    placeholder="e.g. Full, or Short reply"
                    onChange={(e) => setName(e.target.value)}
                />
                <p className="mt-1 text-xs text-muted-foreground">Only you see this &mdash; it is how you pick between them.</p>
            </div>

            <div>
                <Label>Signature</Label>
                <div
                    ref={bodyRef}
                    contentEditable
                    suppressContentEditableWarning
                    className="mt-1.5 min-h-[110px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring [&_a]:text-primary [&_a]:underline"
                />
            </div>

            <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm text-foreground">
                    <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
                    Use on new messages
                </label>
                <label className="flex items-center gap-2 text-sm text-foreground">
                    <input type="checkbox" checked={isReplyDefault} onChange={(e) => setIsReplyDefault(e.target.checked)} />
                    Use on replies and forwards
                </label>
            </div>

            <div className="flex gap-2">
                <Button onClick={save} disabled={busy || !name.trim()} className="gap-2 rounded-full">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
                </Button>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
            </div>
        </div>
    );
}

// ---- Vacation responder --------------------------------------------------

function VacationTab({ mailbox, canWrite, onChanged }: {
    mailbox: MailboxDetail; canWrite: boolean; onChanged: () => void;
}) {
    const [on, setOn] = useState(mailbox.autoReplyOn);
    const [subject, setSubject] = useState(mailbox.autoReplySubject ?? '');
    const [start, setStart] = useState(mailbox.autoReplyStart?.slice(0, 10) ?? '');
    const [until, setUntil] = useState(mailbox.autoReplyUntil?.slice(0, 10) ?? '');
    const [saving, setSaving] = useState(false);
    const bodyRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (bodyRef.current) bodyRef.current.innerHTML = mailbox.autoReplyBody ?? '';
    }, [mailbox.autoReplyBody]);

    const save = async () => {
        setSaving(true);
        try {
            await mailApi.updateSettings({
                autoReplyOn: on,
                autoReplySubject: subject || null,
                autoReplyBody: bodyRef.current?.innerHTML || null,
                // Date inputs give a plain date; the API stores a full timestamp.
                autoReplyStart: start ? new Date(`${start}T00:00:00`).toISOString() : null,
                autoReplyUntil: until ? new Date(`${until}T23:59:59`).toISOString() : null,
            });
            toast.success('Saved');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not save');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
                <div>
                    <Label htmlFor="vac-on">Vacation responder</Label>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        Answers once per sender per day. Mailing lists and other auto-replies are
                        never answered, so this cannot start a loop.
                    </p>
                </div>
                <Switch id="vac-on" checked={on} onCheckedChange={setOn} disabled={!canWrite} />
            </div>

            {on && (
                <>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="vac-start" className="text-xs">First day</Label>
                            <Input id="vac-start" type="date" value={start} disabled={!canWrite}
                                onChange={(e) => setStart(e.target.value)} className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="vac-end" className="text-xs">Last day (optional)</Label>
                            <Input id="vac-end" type="date" value={until} disabled={!canWrite}
                                onChange={(e) => setUntil(e.target.value)} className="mt-1" />
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="vac-subject">Subject</Label>
                        <Input
                            id="vac-subject" value={subject} disabled={!canWrite} className="mt-1.5"
                            placeholder="Out of office"
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    </div>

                    <div>
                        <Label>Message</Label>
                        <div
                            ref={bodyRef}
                            contentEditable={canWrite}
                            suppressContentEditableWarning
                            className="mt-1.5 min-h-[120px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                        />
                    </div>
                </>
            )}

            <Button onClick={save} disabled={saving || !canWrite} className="gap-2 rounded-full">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
            </Button>
        </div>
    );
}
