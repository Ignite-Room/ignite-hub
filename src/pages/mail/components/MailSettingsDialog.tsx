import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, Plus, Trash2, ShieldOff, Monitor, LogOut } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { mailApi, MailboxDetail, MailLabel } from '@/lib/mail-api';
import { formatFullDate } from '../utils';

interface MailSettingsDialogProps {
    open: boolean;
    mailbox: MailboxDetail;
    labels: MailLabel[];
    canWrite: boolean;
    onClose: () => void;
    onChanged: () => void;
}

export default function MailSettingsDialog({
    open, mailbox, labels, canWrite, onClose, onChanged,
}: MailSettingsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Mail settings</DialogTitle>
                    <p className="text-sm text-muted-foreground">{mailbox.address}</p>
                </DialogHeader>

                <Tabs defaultValue="general">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="general">General</TabsTrigger>
                        <TabsTrigger value="labels">Labels</TabsTrigger>
                        <TabsTrigger value="blocked">Blocked</TabsTrigger>
                        <TabsTrigger value="security">Security</TabsTrigger>
                    </TabsList>

                    <TabsContent value="general" className="pt-4">
                        <GeneralTab mailbox={mailbox} canWrite={canWrite} onChanged={onChanged} />
                    </TabsContent>
                    <TabsContent value="labels" className="pt-4">
                        <LabelsTab labels={labels} canWrite={canWrite} onChanged={onChanged} />
                    </TabsContent>
                    <TabsContent value="blocked" className="pt-4">
                        <BlockedTab canWrite={canWrite} />
                    </TabsContent>
                    <TabsContent value="security" className="pt-4">
                        <SecurityTab />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}

function GeneralTab({ mailbox, canWrite, onChanged }: { mailbox: MailboxDetail; canWrite: boolean; onChanged: () => void }) {
    const [displayName, setDisplayName] = useState(mailbox.displayName);
    const [loadRemoteImages, setLoadRemoteImages] = useState(mailbox.loadRemoteImages);
    const [autoReplyOn, setAutoReplyOn] = useState(mailbox.autoReplyOn);
    const [autoReplySubject, setAutoReplySubject] = useState(mailbox.autoReplySubject ?? '');
    const [autoReplyUntil, setAutoReplyUntil] = useState(mailbox.autoReplyUntil?.slice(0, 10) ?? '');
    const [saving, setSaving] = useState(false);

    const signatureRef = useRef<HTMLDivElement>(null);
    const autoReplyRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (signatureRef.current) signatureRef.current.innerHTML = mailbox.signatureHtml ?? '';
        if (autoReplyRef.current) autoReplyRef.current.innerHTML = mailbox.autoReplyBody ?? '';
    }, [mailbox.signatureHtml, mailbox.autoReplyBody]);

    const save = async () => {
        setSaving(true);
        try {
            await mailApi.updateSettings({
                displayName,
                signatureHtml: signatureRef.current?.innerHTML || null,
                loadRemoteImages,
                autoReplyOn,
                autoReplySubject: autoReplySubject || null,
                autoReplyBody: autoReplyRef.current?.innerHTML || null,
                // A date input gives a plain date; the API wants a full timestamp.
                autoReplyUntil: autoReplyUntil ? new Date(`${autoReplyUntil}T23:59:59`).toISOString() : null,
            });
            toast.success('Settings saved');
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not save settings');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <Label htmlFor="mail-display-name">Display name</Label>
                <Input
                    id="mail-display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={!canWrite}
                    className="mt-1.5"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                    Recipients see this next to {mailbox.address}.
                </p>
            </div>

            <div>
                <Label>Signature</Label>
                <div
                    ref={signatureRef}
                    contentEditable={canWrite}
                    suppressContentEditableWarning
                    className="mt-1.5 min-h-[100px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                    Appended to every new message you compose.
                </p>
            </div>

            <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
                <div>
                    <Label htmlFor="mail-remote-images">Always load remote images</Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Off is safer. Images hosted by the sender act as read receipts, so leaving this off means
                        nobody learns when — or whether — you opened their mail.
                    </p>
                </div>
                <Switch
                    id="mail-remote-images"
                    checked={loadRemoteImages}
                    onCheckedChange={setLoadRemoteImages}
                    disabled={!canWrite}
                />
            </div>

            <div className="space-y-3 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="mail-auto-reply">Vacation responder</Label>
                    <Switch id="mail-auto-reply" checked={autoReplyOn} onCheckedChange={setAutoReplyOn} disabled={!canWrite} />
                </div>

                {autoReplyOn && (
                    <div className="space-y-3 pt-1">
                        <Input
                            value={autoReplySubject}
                            onChange={(e) => setAutoReplySubject(e.target.value)}
                            placeholder="Subject (optional)"
                            disabled={!canWrite}
                        />
                        <div
                            ref={autoReplyRef}
                            contentEditable={canWrite}
                            suppressContentEditableWarning
                            className="min-h-[90px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                        />
                        <div>
                            <Label htmlFor="mail-auto-reply-until" className="text-xs">Stop replying after</Label>
                            <Input
                                id="mail-auto-reply-until"
                                type="date"
                                value={autoReplyUntil}
                                onChange={(e) => setAutoReplyUntil(e.target.value)}
                                disabled={!canWrite}
                                className="mt-1"
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Each sender gets at most one reply a day, and mailing lists and other auto-replies are
                            never answered, so this cannot start a loop.
                        </p>
                    </div>
                )}
            </div>

            <Button onClick={save} disabled={saving || !canWrite} className="gap-2 rounded-full">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save changes
            </Button>
        </div>
    );
}

function LabelsTab({ labels, canWrite, onChanged }: { labels: MailLabel[]; canWrite: boolean; onChanged: () => void }) {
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
        if (!window.confirm(`Delete the label "${labelName}"? Conversations keep their mail, they just lose the label.`)) return;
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
                            id="new-label"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && create()}
                            placeholder="e.g. Partners"
                            className="mt-1.5"
                        />
                    </div>
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        aria-label="Label colour"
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

    const remove = async (id: string) => {
        try {
            await mailApi.deleteBlock(id);
            void blocks.refetch();
        } catch {
            toast.error('Could not unblock that sender');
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
                            id="block-pattern"
                            value={pattern}
                            onChange={(e) => setPattern(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && add()}
                            placeholder="spammer@example.com or example.com"
                            className="mt-1.5"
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
                                onClick={() => remove(block.id)}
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
                Every device that has unlocked this mailbox holds its own short-lived session. Signing one out cuts
                its access immediately, without touching your Ignite Room login.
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
