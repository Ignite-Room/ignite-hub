import { useCallback, useEffect, useRef, useState } from 'react';
import {
    X, Minus, Maximize2, Minimize2, Trash2, Paperclip, Send, Loader2, Archive,
    CalendarClock, Sparkles, AlertTriangle, PenLine, Check, WandSparkles,
    Bold, Italic, Underline, List, ListOrdered, Link2, Quote, Strikethrough, RemoveFormatting,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { mailApi, MailAddress, MailAttachment, MailMessage } from '@/lib/mail-api';
import { formatBytes } from '../utils';
import RecipientInput from './RecipientInput';
import ScheduleSendMenu from './ScheduleSendMenu';
import MentionPicker from './MentionPicker';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MailSignature, MailPerson } from '@/lib/mail-api';

export interface ComposerSeed {
    to?: MailAddress[];
    cc?: MailAddress[];
    subject?: string;
    htmlBody?: string;
    inReplyToMessageId?: string | null;
    /** The conversation being answered, so "send and archive" knows what to file away. */
    replyThreadId?: string | null;
    /** Set when reopening a saved draft rather than starting a new one. */
    existingDraft?: MailMessage;
}

interface ComposerProps {
    seed: ComposerSeed;
    fromAddress: string;
    /** Mailbox preference; only ever offered on a reply, never on a fresh message. */
    sendAndArchive: boolean;
    /** Signatures this mailbox owns, so one can be swapped in mid-compose. */
    signatures: MailSignature[];
    /** Whether the server has writing help configured. */
    assistAvailable: boolean;
    onClose: () => void;
    onSent: (messageId: string, undoWindowMs: number, archiveThreadId: string | null) => void;
}

type WindowState = 'normal' | 'minimized' | 'maximized';

/**
 * The floating composer.
 *
 * A draft row is created on the server as soon as the window opens, so autosave,
 * attachments and "send" all address the same object and nothing typed is ever held
 * only in browser memory. Closing the window keeps the draft; the bin discards it.
 */
export default function Composer({
    seed, fromAddress, sendAndArchive, signatures, assistAvailable, onClose, onSent,
}: ComposerProps) {
    const [draftId, setDraftId] = useState<string | null>(seed.existingDraft?.id ?? null);
    const [windowState, setWindowState] = useState<WindowState>('normal');
    const [to, setTo] = useState<MailAddress[]>(seed.existingDraft?.to ?? seed.to ?? []);
    const [cc, setCc] = useState<MailAddress[]>(seed.existingDraft?.cc ?? seed.cc ?? []);
    const [bcc, setBcc] = useState<MailAddress[]>(seed.existingDraft?.bcc ?? []);
    const [showCc, setShowCc] = useState((seed.cc?.length ?? 0) > 0 || (seed.existingDraft?.cc.length ?? 0) > 0);
    const [showBcc, setShowBcc] = useState((seed.existingDraft?.bcc.length ?? 0) > 0);
    const [subject, setSubject] = useState(seed.existingDraft?.subject ?? seed.subject ?? '');
    const [attachments, setAttachments] = useState<MailAttachment[]>(
        seed.existingDraft?.attachments.filter((a) => !a.isInline) ?? [],
    );
    const [saving, setSaving] = useState(false);
    const [sending, setSending] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [ready, setReady] = useState(Boolean(seed.existingDraft));
    const [suggestion, setSuggestion] = useState<string | null>(null);
    const [proofreading, setProofreading] = useState(false);
    // Non-null while an "@" is being typed; holds what follows it.
    const [mentionQuery, setMentionQuery] = useState<string | null>(null);

    const bodyRef = useRef<HTMLDivElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const saveTimer = useRef<number>();
    // Tracks whether the user has typed since the last save, so autosave does not fire
    // on a draft that has not changed.
    const dirty = useRef(false);

    // ── Draft lifecycle ───────────────────────────────────────────────────
    useEffect(() => {
        if (draftId) {
            if (bodyRef.current && seed.existingDraft?.htmlBody) {
                bodyRef.current.innerHTML = seed.existingDraft.htmlBody;
            }
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const res = await mailApi.createDraft({
                    to: seed.to, cc: seed.cc, subject: seed.subject,
                    htmlBody: seed.htmlBody, inReplyToMessageId: seed.inReplyToMessageId,
                });
                if (cancelled) return;
                setDraftId(res.draft.id);
                setSubject((current) => current || res.draft.subject);
                // The server composes the quoted reply and appends the signature, so the
                // editor is seeded from its response rather than from local state.
                if (bodyRef.current) bodyRef.current.innerHTML = res.draft.htmlBody || '';
                setReady(true);
            } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Could not start a draft');
                onClose();
            }
        })();
        return () => { cancelled = true; };
        // Intentionally runs once: the seed is a snapshot of what opened this composer.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const save = useCallback(async () => {
        if (!draftId || !dirty.current) return;
        dirty.current = false;
        setSaving(true);
        try {
            await mailApi.saveDraft(draftId, {
                to, cc, bcc, subject, htmlBody: bodyRef.current?.innerHTML ?? '',
            });
        } catch {
            // Autosave failing is not worth a toast on every keystroke; the send path
            // sends the current body anyway, so nothing is lost.
        } finally {
            setSaving(false);
        }
    }, [draftId, to, cc, bcc, subject]);

    const scheduleSave = useCallback(() => {
        dirty.current = true;
        window.clearTimeout(saveTimer.current);
        saveTimer.current = window.setTimeout(save, 1200);
    }, [save]);

    useEffect(() => {
        if (ready) scheduleSave();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [to, cc, bcc, subject]);

    // A last save on unmount keeps whatever was typed in the final second.
    useEffect(() => () => {
        window.clearTimeout(saveTimer.current);
        if (dirty.current && draftId) {
            void mailApi.saveDraft(draftId, { to, cc, bcc, subject, htmlBody: bodyRef.current?.innerHTML ?? '' });
        }
    }, [draftId, to, cc, bcc, subject]);

    // ── Actions ───────────────────────────────────────────────────────────
    const canArchiveOnSend = sendAndArchive && Boolean(seed.replyThreadId);

    /**
     * Recipients outside our own domain. Computed rather than flagged per-address so
     * that adding someone at the last moment cannot slip past the warning.
     */
    const domain = fromAddress.split('@')[1]?.toLowerCase() ?? '';
    const externalRecipients = [...to, ...cc, ...bcc]
        .filter((r) => !r.address.toLowerCase().endsWith(`@${domain}`));

    const send = async (archiveAfter = false, sendAt?: string) => {
        if (!draftId) return;
        if (to.length + cc.length + bcc.length === 0) {
            toast.error('Add at least one recipient.');
            return;
        }

        setSending(true);
        try {
            window.clearTimeout(saveTimer.current);
            await mailApi.saveDraft(draftId, { to, cc, bcc, subject, htmlBody: bodyRef.current?.innerHTML ?? '' });

            const allowEmptySubject = subject.trim().length > 0
                || window.confirm('Send this message without a subject?');
            if (!allowEmptySubject) {
                setSending(false);
                return;
            }

            const res = await mailApi.sendDraft(draftId, true, sendAt);
            if (res.scheduledAt) {
                toast.success(`Scheduled for ${new Date(res.scheduledAt).toLocaleString(undefined, {
                    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
                })}`);
            }
            onSent(res.messageId, res.undoWindowMs, archiveAfter ? seed.replyThreadId ?? null : null);
            onClose();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not send');
            setSending(false);
        }
    };

    const discard = async () => {
        if (!draftId) { onClose(); return; }
        window.clearTimeout(saveTimer.current);
        dirty.current = false;
        try {
            await mailApi.discardDraft(draftId);
            toast.success('Draft discarded');
        } catch {
            toast.error('Could not discard the draft');
        }
        onClose();
    };

    const attach = async (files: FileList | null) => {
        if (!files?.length || !draftId) return;
        setUploading(true);
        for (const file of Array.from(files)) {
            try {
                const res = await mailApi.uploadAttachment(draftId, file);
                setAttachments((prev) => [...prev, res.attachment]);
            } catch (e) {
                toast.error(`${file.name}: ${e instanceof Error ? e.message : 'upload failed'}`);
            }
        }
        setUploading(false);
        if (fileRef.current) fileRef.current.value = '';
    };

    const removeAttachment = async (attachmentId: string) => {
        if (!draftId) return;
        try {
            await mailApi.removeAttachment(draftId, attachmentId);
            setAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
        } catch {
            toast.error('Could not remove that attachment');
        }
    };

    /**
     * execCommand is formally deprecated but is still the only thing every browser
     * implements for contentEditable rich text, and it is what an editor library would
     * fall back to anyway. Adding one for this is not worth the bundle.
     */

    /**
     * Detects an in-progress "@handle" immediately before the caret.
     *
     * Reads the caret's own text node rather than the whole body, so an "@" that
     * appears earlier in the message — or inside a quoted reply — is not mistaken for
     * one being typed now.
     */
    const detectMention = useCallback(() => {
        const selection = window.getSelection();
        if (!selection || !selection.isCollapsed || selection.rangeCount === 0) {
            setMentionQuery(null);
            return;
        }
        const node = selection.anchorNode;
        if (!node || node.nodeType !== Node.TEXT_NODE) {
            setMentionQuery(null);
            return;
        }
        const upToCaret = (node.textContent ?? '').slice(0, selection.anchorOffset);
        // An "@" that starts a word, followed by no whitespace.
        const match = /(?:^|\s)@([\w.-]*)$/.exec(upToCaret);
        setMentionQuery(match ? match[1] : null);
    }, []);

    /** Replaces the "@partial" before the caret with a real, linked mention. */
    const insertMention = useCallback((person: MailPerson) => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        const node = selection.anchorNode;
        if (!node || node.nodeType !== Node.TEXT_NODE) return;

        const upToCaret = (node.textContent ?? '').slice(0, selection.anchorOffset);
        const match = /(?:^|\s)(@[\w.-]*)$/.exec(upToCaret);
        if (!match) return;

        // Select the partial handle so the insert below replaces rather than appends.
        const range = document.createRange();
        range.setStart(node, selection.anchorOffset - match[1].length);
        range.setEnd(node, selection.anchorOffset);
        selection.removeAllRanges();
        selection.addRange(range);

        // data-mention-address is what the server reads to record the mention; the
        // visible text is just the person's name.
        document.execCommand(
            'insertHTML', false,
            `<a href="mailto:${person.address}" data-mention-address="${person.address}">@${person.displayName}</a>&nbsp;`,
        );
        setMentionQuery(null);
        scheduleSave();
    }, [scheduleSave]);

    /**
     * Asks for a continuation of whatever sentence is in progress. Debounced by the
     * caller; the suggestion is offered as a chip rather than ghost text inside the
     * editor, because injecting nodes into a contentEditable moves the caret and
     * fights the browser's own undo stack.
     */
    const requestSuggestion = useCallback(async () => {
        if (!assistAvailable) return;
        const text = bodyRef.current?.innerText ?? '';
        // Only ever mid-sentence: completing after a full stop is noise.
        if (!text.trim() || /[.!?]\s*$/.test(text)) { setSuggestion(null); return; }
        try {
            const res = await mailApi.complete({ text: text.slice(-1200), subject });
            setSuggestion(res.suggestion);
        } catch {
            setSuggestion(null);
        }
    }, [assistAvailable, subject]);

    const acceptSuggestion = () => {
        if (!suggestion || !bodyRef.current) return;
        bodyRef.current.focus();
        const needsSpace = !/\s$/.test(bodyRef.current.innerText ?? '');
        document.execCommand('insertText', false, `${needsSpace ? ' ' : ''}${suggestion}`);
        setSuggestion(null);
        scheduleSave();
    };

    const proofread = async () => {
        const text = bodyRef.current?.innerText ?? '';
        if (!text.trim()) return;
        setProofreading(true);
        try {
            const res = await mailApi.proofread(text);
            if (!res.changed) {
                toast.success('No corrections needed.');
                return;
            }
            // Replaces plain text only. A body with formatting or a quoted reply keeps
            // its markup, so this is offered as a confirmation rather than applied.
            if (window.confirm(`Replace the message with the corrected version?

${res.corrected.slice(0, 400)}${res.corrected.length > 400 ? '…' : ''}`)) {
                if (bodyRef.current) {
                    bodyRef.current.innerText = res.corrected;
                    scheduleSave();
                }
            }
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not check that just now.');
        } finally {
            setProofreading(false);
        }
    };

    /** Swaps the signature block at the end of the body for another one. */
    const applySignature = (signature: MailSignature) => {
        if (!bodyRef.current) return;
        const html = bodyRef.current.innerHTML;
        const marker = '<div data-ignite-signature';
        const index = html.indexOf(marker);
        const withoutOld = index >= 0 ? html.slice(0, index) : html;
        bodyRef.current.innerHTML =
            `${withoutOld}<div data-ignite-signature="${signature.id}"><br>${signature.html}</div>`;
        scheduleSave();
    };

    const format = (command: string, value?: string) => {
        bodyRef.current?.focus();
        document.execCommand(command, false, value);
        scheduleSave();
    };

    const insertLink = () => {
        const url = window.prompt('Link URL');
        if (!url) return;
        // Only http(s) — a javascript: URL here would be a self-inflicted XSS.
        if (!/^https?:\/\//i.test(url)) {
            toast.error('Links must start with http:// or https://');
            return;
        }
        format('createLink', url);
    };

    // ── Rendering ─────────────────────────────────────────────────────────
    if (windowState === 'minimized') {
        return (
            <div className="fixed bottom-0 right-6 z-40 w-72 rounded-t-lg border border-border bg-card shadow-2xl">
                <div className="flex items-center gap-2 px-3 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                        {subject || 'New message'}
                    </span>
                    <button onClick={() => setWindowState('normal')} aria-label="Expand" className="rounded p-1 hover:bg-muted">
                        <Maximize2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                    <button onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-muted">
                        <X className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                </div>
            </div>
        );
    }

    const maximized = windowState === 'maximized';

    return (
        <div
            className={cn(
                'fixed z-40 flex flex-col overflow-hidden border border-border bg-card shadow-2xl',
                maximized
                    ? 'inset-4 rounded-xl md:inset-10'
                    : 'bottom-0 right-6 h-[min(620px,85vh)] w-[min(640px,calc(100vw-3rem))] rounded-t-lg',
            )}
            role="dialog"
            aria-label="Compose message"
        >
            <header className="flex items-center gap-2 bg-muted/60 px-4 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                    {subject || 'New message'}
                </span>
                {saving && <span className="text-[11px] text-muted-foreground">Saving…</span>}
                <button onClick={() => setWindowState('minimized')} aria-label="Minimize" className="rounded p-1 hover:bg-background">
                    <Minus className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
                <button
                    onClick={() => setWindowState(maximized ? 'normal' : 'maximized')}
                    aria-label={maximized ? 'Restore' : 'Maximize'}
                    className="rounded p-1 hover:bg-background"
                >
                    {maximized ? <Minimize2 className="h-3.5 w-3.5 text-muted-foreground" /> : <Maximize2 className="h-3.5 w-3.5 text-muted-foreground" />}
                </button>
                <button onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-background">
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
            </header>

            <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
                <span className="font-medium">From</span>
                <span className="text-foreground">{fromAddress}</span>
            </div>

            <RecipientInput label="To" value={to} onChange={setTo} autoFocus={!seed.inReplyToMessageId} />
            {showCc && <RecipientInput label="Cc" value={cc} onChange={setCc} />}
            {showBcc && <RecipientInput label="Bcc" value={bcc} onChange={setBcc} />}

            <div className="flex items-center gap-2 border-b border-border px-4 py-2">
                <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject"
                    aria-label="Subject"
                    className="flex-1 bg-transparent text-sm font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
                />
                {!showCc && (
                    <button onClick={() => setShowCc(true)} className="text-xs font-medium text-muted-foreground hover:text-foreground">
                        Cc
                    </button>
                )}
                {!showBcc && (
                    <button onClick={() => setShowBcc(true)} className="text-xs font-medium text-muted-foreground hover:text-foreground">
                        Bcc
                    </button>
                )}
            </div>

            {externalRecipients.length > 0 && (
                <div className="flex items-start gap-2.5 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-500" />
                    <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                        <span className="font-semibold">
                            {externalRecipients.length === 1 ? 'One recipient is' : `${externalRecipients.length} recipients are`} outside {domain}.
                        </span>{' '}
                        {externalRecipients.slice(0, 3).map((r) => r.address).join(', ')}
                        {externalRecipients.length > 3 && ` and ${externalRecipients.length - 3} more`}.
                        Take care with anything confidential or with attachments.
                    </p>
                </div>
            )}

            <div
                ref={bodyRef}
                contentEditable={ready}
                suppressContentEditableWarning
                onInput={() => { scheduleSave(); setSuggestion(null); detectMention(); }}
                onKeyDown={(e) => {
                    // The mention picker owns the arrow keys, Enter and Tab while it is
                    // open; it listens in capture phase, so nothing here should fight it.
                    if (mentionQuery !== null) return;
                    // Tab accepts a pending suggestion, the way every editor that offers
                    // inline completion behaves. Without one, Tab does its normal thing.
                    if (e.key === 'Tab' && suggestion) {
                        e.preventDefault();
                        acceptSuggestion();
                    } else if (e.key === 'Escape' && suggestion) {
                        setSuggestion(null);
                    }
                }}
                onKeyUp={(e) => {
                    detectMention();
                    // Asking after a space is the natural pause in a sentence, and keeps
                    // this to roughly one call per word rather than one per keystroke.
                    if (e.key === ' ') void requestSuggestion();
                }}
                onBlur={() => setMentionQuery(null)}
                role="textbox"
                aria-multiline="true"
                aria-label="Message body"
                className="flex-1 overflow-y-auto px-4 py-3 text-sm leading-relaxed text-foreground outline-none [&_a]:text-primary [&_a]:underline [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
            />

            {suggestion && (
                <button
                    onClick={acceptSuggestion}
                    className="flex w-full items-center gap-2 border-t border-border bg-primary/5 px-4 py-2 text-left text-xs text-muted-foreground transition hover:bg-primary/10"
                >
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate italic text-foreground">…{suggestion}</span>
                    <kbd className="shrink-0 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium">Tab</kbd>
                </button>
            )}

            {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-border px-4 py-2">
                    {attachments.map((attachment) => (
                        <span key={attachment.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs">
                            <Paperclip className="h-3 w-3 text-muted-foreground" />
                            <span className="max-w-[160px] truncate text-foreground">{attachment.filename}</span>
                            <span className="text-muted-foreground">{formatBytes(attachment.sizeBytes)}</span>
                            <button
                                onClick={() => removeAttachment(attachment.id)}
                                aria-label={`Remove ${attachment.filename}`}
                                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            <footer className="relative flex items-center gap-1 border-t border-border px-3 py-2.5">
                {mentionQuery !== null && (
                    <MentionPicker
                        query={mentionQuery}
                        onPick={insertMention}
                        onDismiss={() => setMentionQuery(null)}
                    />
                )}

                <Button
                    onClick={() => send(false)}
                    disabled={sending || !ready}
                    className="h-9 gap-2 rounded-full bg-primary px-5 font-semibold text-white hover:bg-primary/90"
                >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send
                </Button>

                {canArchiveOnSend && (
                    <Button
                        onClick={() => send(true)}
                        disabled={sending || !ready}
                        variant="outline"
                        title="Send this reply and archive the conversation"
                        className="h-9 gap-2 rounded-full px-4"
                    >
                        <Archive className="h-4 w-4" />
                        <span className="hidden sm:inline">&amp; archive</span>
                    </Button>
                )}

                <ScheduleSendMenu
                    disabled={sending || !ready}
                    onSchedule={(isoTime) => void send(false, isoTime)}
                />

                <div className="mx-1 flex items-center gap-0.5">
                    <ToolbarButton icon={Bold} label="Bold" onClick={() => format('bold')} />
                    <ToolbarButton icon={Italic} label="Italic" onClick={() => format('italic')} />
                    <ToolbarButton icon={Underline} label="Underline" onClick={() => format('underline')} />
                    <ToolbarButton icon={Strikethrough} label="Strikethrough" onClick={() => format('strikeThrough')} />
                    <ToolbarButton icon={List} label="Bulleted list" onClick={() => format('insertUnorderedList')} />
                    <ToolbarButton icon={ListOrdered} label="Numbered list" onClick={() => format('insertOrderedList')} />
                    <ToolbarButton icon={Quote} label="Quote" onClick={() => format('formatBlock', '<blockquote>')} />
                    <ToolbarButton icon={Link2} label="Insert link" onClick={insertLink} />
                    <ToolbarButton icon={RemoveFormatting} label="Clear formatting" onClick={() => format('removeFormat')} />
                </div>

                <ToolbarButton
                    icon={uploading ? Loader2 : Paperclip}
                    label="Attach files"
                    spinning={uploading}
                    onClick={() => fileRef.current?.click()}
                />
                <input ref={fileRef} type="file" multiple hidden onChange={(e) => attach(e.target.files)} />

                {signatures.length > 0 && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                title="Insert signature"
                                aria-label="Insert signature"
                                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                            >
                                <PenLine className="h-4 w-4" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                            <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
                                Signature
                            </DropdownMenuLabel>
                            {signatures.map((signature) => (
                                <DropdownMenuItem
                                    key={signature.id}
                                    onClick={() => applySignature(signature)}
                                    className="justify-between gap-3"
                                >
                                    <span className="truncate">{signature.name}</span>
                                    {signature.isDefault && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}

                {assistAvailable && (
                    <ToolbarButton
                        icon={proofreading ? Loader2 : WandSparkles}
                        label="Check spelling and grammar"
                        spinning={proofreading}
                        onClick={() => void proofread()}
                    />
                )}

                <div className="ml-auto">
                    <ToolbarButton icon={Trash2} label="Discard draft" onClick={discard} />
                </div>
            </footer>
        </div>
    );
}

function ToolbarButton({ icon: Icon, label, onClick, spinning }: {
    icon: typeof Bold; label: string; onClick: () => void; spinning?: boolean;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            // Keeps the caret and selection in the editor when the button is pressed.
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
            className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
            <Icon className={cn('h-4 w-4', spinning && 'animate-spin')} />
        </button>
    );
}
