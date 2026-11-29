import { useRef } from 'react';
import { Star, Paperclip, Archive, Trash2, MailOpen, Mail, Clock, Loader2, Inbox } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { MailThread, MailLabel, MailView, MailDensity } from '@/lib/mail-api';
import { formatListDate, summarizeParticipants, initials, avatarColor, FOLDER_LABELS } from '../utils';

interface ThreadListProps {
    threads: MailThread[];
    labels: MailLabel[];
    selfAddress: string;
    view: MailView;
    activeThreadId: string | null;
    selectedIds: Set<string>;
    /** Index the keyboard cursor sits on, which is not the same as the open thread. */
    cursorIndex: number;
    /** Row spacing, mirroring the three densities a mail client conventionally offers. */
    density: MailDensity;
    /** When off, rows show only the subject — more conversations per screen. */
    showSnippets: boolean;
    loading: boolean;
    loadingMore: boolean;
    hasMore: boolean;
    canWrite: boolean;
    emptyHint?: string;
    onOpen: (thread: MailThread, index: number) => void;
    onToggleSelect: (threadId: string, index: number, shiftKey: boolean) => void;
    onToggleSelectAll: () => void;
    onStar: (thread: MailThread) => void;
    onQuickAction: (thread: MailThread, action: 'archive' | 'trash' | 'read' | 'unread' | 'snooze') => void;
    onLoadMore: () => void;
}

/**
 * Row metrics per density. Only vertical rhythm changes — the information in a row is
 * the same at every density, so scanning habits survive switching.
 */
const DENSITY: Record<MailDensity, { row: string; gap: string; snippet: boolean; avatar: string; avatarText: string }> = {
    COMFORTABLE: { row: 'py-2.5', gap: 'gap-3', snippet: true, avatar: 'h-8 w-8', avatarText: 'text-[11px]' },
    COZY: { row: 'py-1.5', gap: 'gap-2.5', snippet: true, avatar: 'h-7 w-7', avatarText: 'text-[10px]' },
    // Compact drops the snippet line entirely; that is what makes it compact.
    COMPACT: { row: 'py-1', gap: 'gap-2', snippet: false, avatar: 'h-6 w-6', avatarText: 'text-[9px]' },
};

export default function ThreadList({
    threads, labels, selfAddress, view, activeThreadId, selectedIds, cursorIndex,
    density, showSnippets, loading, loadingMore, hasMore, canWrite, emptyHint,
    onOpen, onToggleSelect, onToggleSelectAll, onStar, onQuickAction, onLoadMore,
}: ThreadListProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const labelById = new Map(labels.map((l) => [l.id, l]));
    const metrics = DENSITY[density] ?? DENSITY.COMFORTABLE;
    const allSelected = threads.length > 0 && threads.every((t) => selectedIds.has(t.id));

    /** Loads the next page once the sentinel row is close to the viewport. */
    const handleScroll = () => {
        const el = scrollRef.current;
        if (!el || !hasMore || loadingMore) return;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 400) onLoadMore();
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (threads.length === 0) {
        return (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                    <Inbox className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                    {emptyHint || `Nothing in ${FOLDER_LABELS[view] || 'this view'}`}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    {view === 'INBOX' ? 'New mail will appear here.' : 'Try a different folder or search.'}
                </p>
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center gap-3 border-b border-border px-4 py-2">
                <Checkbox
                    checked={allSelected}
                    onCheckedChange={onToggleSelectAll}
                    disabled={!canWrite}
                    aria-label="Select all conversations"
                />
                <span className="text-xs text-muted-foreground">
                    {selectedIds.size > 0 ? `${selectedIds.size} selected` : `${threads.length} conversation${threads.length === 1 ? '' : 's'}`}
                </span>
            </div>

            <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto">
                {threads.map((thread, index) => {
                    const unread = thread.unreadCount > 0;
                    const selected = selectedIds.has(thread.id);
                    const active = activeThreadId === thread.id;
                    const threadLabels = thread.labelIds.map((id) => labelById.get(id)).filter(Boolean) as MailLabel[];
                    const counterpart = thread.participants.find((p) => p.address !== selfAddress)
                        ?? thread.participants[0]
                        ?? null;

                    return (
                        <div
                            key={thread.id}
                            onClick={() => onOpen(thread, index)}
                            className={cn(
                                'group relative flex cursor-pointer items-start border-b border-border/60 px-4 transition',
                                metrics.row,
                                metrics.gap,
                                active ? 'bg-primary/8' : selected ? 'bg-primary/5' : 'hover:bg-muted/60',
                                // The keyboard cursor is shown as a rail so j/k navigation is
                                // visible even when nothing has been opened yet.
                                cursorIndex === index && 'before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary',
                            )}
                        >
                            <div className="flex items-center gap-2 pt-0.5" onClick={(e) => e.stopPropagation()}>
                                <Checkbox
                                    checked={selected}
                                    disabled={!canWrite}
                                    onClick={(e) => onToggleSelect(thread.id, index, (e as React.MouseEvent).shiftKey)}
                                    aria-label={`Select ${thread.subject}`}
                                />
                                <button
                                    onClick={() => onStar(thread)}
                                    disabled={!canWrite}
                                    aria-label={thread.isStarred ? 'Remove star' : 'Add star'}
                                    className="rounded p-0.5 transition hover:scale-110 disabled:opacity-40"
                                >
                                    <Star
                                        className={cn(
                                            'h-4 w-4',
                                            thread.isStarred ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/50',
                                        )}
                                    />
                                </button>
                            </div>

                            {/* The person on the other side of the conversation. Drafts have
                                nobody yet, so they get no avatar rather than a placeholder. */}
                            {counterpart ? (
                                <span
                                    className={cn(
                                        'flex shrink-0 items-center justify-center rounded-full font-bold text-white',
                                        metrics.avatar, metrics.avatarText,
                                    )}
                                    style={{ backgroundColor: avatarColor(counterpart.address) }}
                                    aria-hidden
                                >
                                    {initials(counterpart)}
                                </span>
                            ) : (
                                <span className={cn('shrink-0', metrics.avatar)} aria-hidden />
                            )}

                            <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2">
                                    <span className={cn(
                                        'truncate text-sm',
                                        unread ? 'font-bold text-foreground' : 'font-medium text-foreground/80',
                                    )}>
                                        {/* Participants are the people on the other side of the
                                            conversation — recipients for mail we sent, senders for
                                            mail we received — so one summary works for every view.
                                            An empty draft has nobody in it yet. */}
                                        {thread.participants.length === 0 && view === 'DRAFTS'
                                            ? <span className="italic text-muted-foreground">No recipients</span>
                                            : summarizeParticipants(thread.participants, selfAddress, thread.messageCount)}
                                    </span>
                                    <span className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground">
                                        {formatListDate(thread.lastMessageAt)}
                                    </span>
                                </div>

                                <div className="mt-0.5 flex items-center gap-1.5">
                                    {threadLabels.map((label) => (
                                        <span
                                            key={label.id}
                                            className="shrink-0 rounded px-1.5 py-px text-[10px] font-semibold"
                                            style={{ backgroundColor: `${label.color}22`, color: label.color }}
                                        >
                                            {label.name}
                                        </span>
                                    ))}
                                    <span className={cn(
                                        'truncate text-sm',
                                        unread ? 'font-semibold text-foreground' : 'text-foreground/70',
                                    )}>
                                        {thread.subject || '(no subject)'}
                                    </span>
                                    {thread.hasAttachments && <Paperclip className="h-3 w-3 shrink-0 text-muted-foreground" />}
                                </div>

                                {metrics.snippet && showSnippets && (
                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{thread.snippet}</p>
                                )}
                            </div>

                            {/* Row actions replace the timestamp on hover, exactly like Gmail. */}
                            {canWrite && (
                                <div
                                    className="absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded-lg bg-card px-1 py-1 shadow-md group-hover:flex"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <RowAction
                                        icon={Archive} label="Archive"
                                        onClick={() => onQuickAction(thread, 'archive')}
                                    />
                                    <RowAction
                                        icon={Trash2} label="Delete"
                                        onClick={() => onQuickAction(thread, 'trash')}
                                    />
                                    <RowAction
                                        icon={unread ? MailOpen : Mail}
                                        label={unread ? 'Mark as read' : 'Mark as unread'}
                                        onClick={() => onQuickAction(thread, unread ? 'read' : 'unread')}
                                    />
                                    <RowAction
                                        icon={Clock} label="Snooze"
                                        onClick={() => onQuickAction(thread, 'snooze')}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}

                {loadingMore && (
                    <div className="flex justify-center py-6">
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                )}
            </div>
        </div>
    );
}

function RowAction({ icon: Icon, label, onClick }: { icon: typeof Archive; label: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            title={label}
            aria-label={label}
            className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
            <Icon className="h-4 w-4" />
        </button>
    );
}
