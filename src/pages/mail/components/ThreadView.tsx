import { useEffect, useState } from 'react';
import {
    Reply, ReplyAll, Forward, Paperclip, Download, ShieldAlert, ImageOff,
    ChevronDown, MoreVertical, Loader2, AlertTriangle, RotateCw, FileCode2, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { mailApi, MailMessage, MailThread, MailAttachment } from '@/lib/mail-api';
import { formatFullDate, formatBytes, initials, avatarColor, displayName } from '../utils';
import { AtSign } from 'lucide-react';
import MessageBody, { hasQuotedHistory } from './MessageBody';

interface ThreadViewProps {
    thread: MailThread;
    messages: MailMessage[];
    selfAddress: string;
    isDark: boolean;
    canWrite: boolean;
    onReply: (message: MailMessage, mode: 'reply' | 'replyAll' | 'forward') => void;
    onClose: () => void;
    onMessageUpdated: (message: MailMessage) => void;
}

export default function ThreadView({
    thread, messages, selfAddress, isDark, canWrite, onReply, onClose, onMessageUpdated,
}: ThreadViewProps) {
    // Everything except the newest message starts collapsed — a long thread should open
    // on what is new, not on a wall of history.
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set(messages.slice(-1).map((m) => m.id)));

    useEffect(() => {
        setExpanded(new Set(messages.slice(-1).map((m) => m.id)));
    }, [thread.id, messages.length]);

    const allExpanded = messages.length > 0 && messages.every((m) => expanded.has(m.id));

    const toggleAll = () => {
        setExpanded(allExpanded ? new Set() : new Set(messages.map((m) => m.id)));
    };

    /**
     * Whether this mailbox is named in the conversation. Read from the markup the
     * composer writes, so it matches exactly what the server files as a mention
     * rather than being a second, subtly different rule.
     */
    const mentionsMe = messages.some((m) =>
        (m.htmlBody ?? '').includes(`data-mention-address="${selfAddress}"`)
        || (m.textBody ?? '').includes(`@${selfAddress}`));

    const toggle = (id: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    return (
        <div className="flex h-full flex-col">
            <div className="sticky top-0 z-10 flex items-start gap-3 border-b border-border bg-card/95 px-6 py-4 backdrop-blur">
                <div className="min-w-0 flex-1">
                    <h1 className="text-xl font-semibold leading-snug text-foreground">
                        {thread.subject || '(no subject)'}
                    </h1>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>{messages.length} message{messages.length === 1 ? '' : 's'}</span>
                        {thread.labelIds.length > 0 && <span aria-hidden>·</span>}
                        {mentionsMe && (
                            <>
                                <span aria-hidden>·</span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
                                    <AtSign className="h-3 w-3" /> mentions you
                                </span>
                            </>
                        )}
                    </p>
                </div>

                {messages.length > 1 && (
                    <button
                        onClick={toggleAll}
                        className="shrink-0 rounded-full px-2.5 py-1 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        {allExpanded ? 'Collapse all' : 'Expand all'}
                    </button>
                )}

                <button
                    onClick={onClose}
                    aria-label="Close conversation"
                    className="shrink-0 rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            <div className="mail-message-body flex-1 overflow-y-auto px-6 py-4">
                <div className="space-y-3">
                    {messages.map((message, index) => (
                        <MessageCard
                            key={message.id}
                            message={message}
                            selfAddress={selfAddress}
                            isDark={isDark}
                            canWrite={canWrite}
                            expanded={expanded.has(message.id)}
                            isLast={index === messages.length - 1}
                            onToggle={() => toggle(message.id)}
                            onReply={onReply}
                            onMessageUpdated={onMessageUpdated}
                        />
                    ))}
                </div>

                {canWrite && messages.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2 pb-6">
                        <Button
                            variant="outline"
                            className="gap-2 rounded-full"
                            onClick={() => onReply(messages[messages.length - 1], 'reply')}
                        >
                            <Reply className="h-4 w-4" /> Reply
                        </Button>
                        <Button
                            variant="outline"
                            className="gap-2 rounded-full"
                            onClick={() => onReply(messages[messages.length - 1], 'replyAll')}
                        >
                            <ReplyAll className="h-4 w-4" /> Reply all
                        </Button>
                        <Button
                            variant="outline"
                            className="gap-2 rounded-full"
                            onClick={() => onReply(messages[messages.length - 1], 'forward')}
                        >
                            <Forward className="h-4 w-4" /> Forward
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}

interface MessageCardProps {
    message: MailMessage;
    selfAddress: string;
    isDark: boolean;
    canWrite: boolean;
    expanded: boolean;
    isLast: boolean;
    onToggle: () => void;
    onReply: (message: MailMessage, mode: 'reply' | 'replyAll' | 'forward') => void;
    onMessageUpdated: (message: MailMessage) => void;
}

function MessageCard({
    message, selfAddress, isDark, canWrite, expanded, onToggle, onReply, onMessageUpdated,
}: MessageCardProps) {
    const [showQuoted, setShowQuoted] = useState(false);
    const [loadingImages, setLoadingImages] = useState(false);
    const [retrying, setRetrying] = useState(false);

    const showImages = async () => {
        setLoadingImages(true);
        try {
            const res = await mailApi.showImages(message.id);
            onMessageUpdated(res.message);
        } catch {
            toast.error('Could not load the images in this message.');
        } finally {
            setLoadingImages(false);
        }
    };

    const retry = async () => {
        setRetrying(true);
        try {
            await mailApi.retrySend(message.id);
            toast.success('Message queued for another attempt.');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not retry');
        } finally {
            setRetrying(false);
        }
    };

    const openOriginal = async () => {
        try {
            const { url } = await mailApi.rawUrl(message.id);
            window.open(url, '_blank', 'noopener,noreferrer');
        } catch {
            toast.error('No original is stored for this message.');
        }
    };

    const authFailed = message.direction === 'INBOUND'
        && Object.values(message.authentication).some((v) => v && /fail/i.test(v));

    if (!expanded) {
        return (
            <button
                onClick={onToggle}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition hover:bg-muted/50"
            >
                <Avatar address={message.from} />
                <span className="shrink-0 text-sm font-semibold text-foreground">{displayName(message.from)}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{message.snippet}</span>
                {message.attachments.some((a) => !a.isInline) && (
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                )}
                <span className="shrink-0 text-xs text-muted-foreground">{formatFullDate(message.date)}</span>
            </button>
        );
    }

    return (
        <article className="rounded-xl border border-border bg-card">
            <header className="flex items-start gap-3 px-4 pt-4">
                <Avatar address={message.from} />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-semibold text-foreground">{displayName(message.from)}</span>
                        <span className="text-xs text-muted-foreground">&lt;{message.from.address}&gt;</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        to {message.to.map((a) => (a.address === selfAddress ? 'me' : displayName(a))).join(', ') || '—'}
                        {message.cc.length > 0 && `, cc ${message.cc.map(displayName).join(', ')}`}
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                    <span className="text-xs text-muted-foreground">{formatFullDate(message.date)}</span>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground">
                                <MoreVertical className="h-4 w-4" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                            {canWrite && (
                                <>
                                    <DropdownMenuItem onClick={() => onReply(message, 'reply')}>
                                        <Reply className="mr-2 h-4 w-4" /> Reply
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => onReply(message, 'replyAll')}>
                                        <ReplyAll className="mr-2 h-4 w-4" /> Reply all
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => onReply(message, 'forward')}>
                                        <Forward className="mr-2 h-4 w-4" /> Forward
                                    </DropdownMenuItem>
                                </>
                            )}
                            <DropdownMenuItem onClick={openOriginal}>
                                <FileCode2 className="mr-2 h-4 w-4" /> Show original
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <button
                        onClick={onToggle}
                        aria-label="Collapse message"
                        className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted"
                    >
                        <ChevronDown className="h-4 w-4" />
                    </button>
                </div>
            </header>

            {/* Banners sit between the header and the body, where they are impossible to
                miss but cannot be confused with the sender's own content. */}
            {message.direction === 'INBOUND' && message.spamScore >= 5 && (
                <Banner tone="danger" icon={ShieldAlert}>
                    This message was classified as spam. Be careful with links and attachments.
                </Banner>
            )}
            {authFailed && (
                <Banner tone="warning" icon={AlertTriangle}>
                    The sender could not be verified (SPF {message.authentication.spf || 'none'},
                    DKIM {message.authentication.dkim || 'none'},
                    DMARC {message.authentication.dmarc || 'none'}). It may be impersonating someone.
                </Banner>
            )}
            {message.hasBlockedImages && (
                <Banner tone="muted" icon={ImageOff}>
                    <span className="flex flex-wrap items-center gap-2">
                        Images are blocked to stop the sender tracking when you read this.
                        <button
                            onClick={showImages}
                            disabled={loadingImages}
                            className="font-semibold text-primary underline-offset-4 hover:underline"
                        >
                            {loadingImages ? 'Loading…' : 'Show images'}
                        </button>
                    </span>
                </Banner>
            )}
            {message.status === 'FAILED' && (
                <Banner tone="danger" icon={AlertTriangle}>
                    <span className="flex flex-wrap items-center gap-2">
                        Delivery failed: {message.deliveryError || 'unknown error'}.
                        {canWrite && (
                            <button
                                onClick={retry}
                                disabled={retrying}
                                className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
                            >
                                {retrying ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCw className="h-3 w-3" />}
                                Try again
                            </button>
                        )}
                    </span>
                </Banner>
            )}

            <div className="px-4 pb-2 pt-3">
                <MessageBody html={message.htmlBody} text={message.textBody} isDark={isDark} showQuoted={showQuoted} />

                {hasQuotedHistory(message.htmlBody) && (
                    <button
                        onClick={() => setShowQuoted((v) => !v)}
                        title={showQuoted ? 'Hide quoted text' : 'Show quoted text'}
                        className="mt-1 rounded bg-muted px-2 py-0.5 text-xs font-bold leading-none text-muted-foreground transition hover:bg-muted/70"
                    >
                        •••
                    </button>
                )}
            </div>

            <AttachmentStrip attachments={message.attachments.filter((a) => !a.isInline)} />
        </article>
    );
}

function Avatar({ address }: { address: { name: string | null; address: string } }) {
    return (
        <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: avatarColor(address.address) }}
            aria-hidden
        >
            {initials(address)}
        </div>
    );
}

function Banner({ tone, icon: Icon, children }: {
    tone: 'danger' | 'warning' | 'muted';
    icon: typeof ShieldAlert;
    children: React.ReactNode;
}) {
    const tones = {
        danger: 'bg-destructive/10 text-destructive border-destructive/25',
        warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
        muted: 'bg-muted text-muted-foreground border-border',
    };
    return (
        <div className={cn('mx-4 mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs', tones[tone])}>
            <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="flex-1">{children}</div>
        </div>
    );
}

function AttachmentStrip({ attachments }: { attachments: MailAttachment[] }) {
    if (attachments.length === 0) return null;

    const download = async (attachment: MailAttachment) => {
        try {
            const { url } = await mailApi.attachmentUrl(attachment.id);
            // The signed URL points at private storage and expires in a couple of
            // minutes, so it is opened immediately rather than rendered as a link.
            window.open(url, '_blank', 'noopener,noreferrer');
        } catch {
            toast.error('Could not prepare that download.');
        }
    };

    return (
        <div className="border-t border-border px-4 py-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Paperclip className="h-3 w-3" />
                {attachments.length} attachment{attachments.length === 1 ? '' : 's'}
            </p>
            <div className="flex flex-wrap gap-2">
                {attachments.map((attachment) => (
                    <button
                        key={attachment.id}
                        onClick={() => download(attachment)}
                        className="group flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-left transition hover:border-primary/40 hover:bg-muted/50"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded bg-primary/10">
                            <Paperclip className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div className="min-w-0">
                            <p className="max-w-[200px] truncate text-xs font-medium text-foreground">{attachment.filename}</p>
                            <p className="text-[11px] text-muted-foreground">{formatBytes(attachment.sizeBytes)}</p>
                        </div>
                        <Download className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
                    </button>
                ))}
            </div>
        </div>
    );
}
