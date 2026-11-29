import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import {
    Search, X, Lock, RefreshCw, Archive, Trash2, MailOpen, Mail, Clock,
    Tag, ShieldAlert, ShieldCheck, ArchiveRestore, Keyboard, ChevronDown, Loader2, Menu, Settings2, LogOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { Link } from 'react-router-dom';
import {
    mailApi, clearMailToken, MailLockedError, setMailToken,
    MailThread, MailMessage, MailView, ThreadAction,
} from '@/lib/mail-api';
import { snoozeOptions, FOLDER_LABELS, initials, avatarColor } from './utils';
import MailSidebar from './components/MailSidebar';
import MailWordmark from './components/MailWordmark';
import PresenceMenu from './components/PresenceMenu';
import ThreadList from './components/ThreadList';
import ThreadView from './components/ThreadView';
import Composer, { ComposerSeed } from './components/Composer';
import MailSettingsDialog from './components/MailSettingsDialog';
import ShortcutsDialog from './components/ShortcutsDialog';

interface MailAppProps {
    onLocked: (reason: string) => void;
    /** Ends the account session too, not just the mail token. */
    onSignOut: () => void;
}

const PAGE_SIZE = 50;

export default function MailApp({ onLocked, onSignOut }: MailAppProps) {
    const queryClient = useQueryClient();
    const { user, isAdmin } = useAuth();
    const { resolvedTheme, setTheme } = useTheme();
    const isDark = resolvedTheme === 'dark';

    const [view, setView] = useState<MailView>('INBOX');
    const [labelId, setLabelId] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [activeQuery, setActiveQuery] = useState('');
    const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [cursorIndex, setCursorIndex] = useState(0);
    const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(null);
    const [composer, setComposer] = useState<ComposerSeed | null>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const searchRef = useRef<HTMLInputElement>(null);

    /** Any 401 from the mail API means the step-up session is gone — drop to the lock screen. */
    const handleError = useCallback((error: unknown) => {
        if (error instanceof MailLockedError) {
            onLocked(error.message);
            return true;
        }
        return false;
    }, [onLocked]);

    // ── Data ──────────────────────────────────────────────────────────────
    const bootstrap = useQuery({
        queryKey: ['mail', 'bootstrap'],
        queryFn: () => mailApi.bootstrap(),
        retry: false,
    });

    const signatures = useQuery({
        queryKey: ['mail', 'signatures'],
        queryFn: () => mailApi.listSignatures(),
        staleTime: 5 * 60_000,
    });

    // Writing help only exists if the server has a key for it; asked once per session.
    const assist = useQuery({
        queryKey: ['mail', 'assist-status'],
        queryFn: () => mailApi.assistStatus(),
        staleTime: Infinity,
        retry: false,
    });

    const counts = useQuery({
        queryKey: ['mail', 'counts'],
        queryFn: () => mailApi.counts(),
        // Polling is what makes new mail appear without a manual refresh. Thirty seconds
        // is frequent enough to feel live and cheap enough not to hammer the API.
        refetchInterval: 30_000,
        retry: false,
    });

    const threads = useInfiniteQuery({
        queryKey: ['mail', 'threads', view, labelId, activeQuery],
        queryFn: ({ pageParam }) => mailApi.listThreads({
            folder: activeQuery ? undefined : view,
            labelId: labelId ?? undefined,
            q: activeQuery || undefined,
            cursor: pageParam as string | undefined,
            limit: PAGE_SIZE,
        }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (last) => last.nextCursor ?? undefined,
        refetchInterval: 30_000,
        retry: false,
    });

    const threadDetail = useQuery({
        queryKey: ['mail', 'thread', activeThreadId],
        queryFn: () => mailApi.getThread(activeThreadId!),
        enabled: Boolean(activeThreadId),
        retry: false,
    });

    useEffect(() => {
        for (const error of [bootstrap.error, counts.error, threads.error, threadDetail.error]) {
            if (error && handleError(error)) return;
        }
    }, [bootstrap.error, counts.error, threads.error, threadDetail.error, handleError]);

    const threadRows = useMemo(
        () => threads.data?.pages.flatMap((page) => page.threads) ?? [],
        [threads.data],
    );

    const mailbox = bootstrap.data?.mailbox;
    const labels = bootstrap.data?.labels ?? [];
    const canWrite = bootstrap.data?.level !== 'READ_ONLY';
    const selfAddress = mailbox?.address ?? '';

    // Appearance comes from the mailbox, not from browser storage, so the inbox looks
    // the same on every device its owner signs in from.
    const density = mailbox?.density ?? 'COMFORTABLE';
    const readingPane = mailbox?.readingPane ?? 'RIGHT';
    const showSnippets = mailbox?.showSnippets ?? true;

    useEffect(() => {
        if (!mailbox) return;
        setTheme(mailbox.theme === 'LIGHT' ? 'light' : mailbox.theme === 'DARK' ? 'dark' : 'system');
    }, [mailbox?.theme, setTheme, mailbox]);

    const refreshAll = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: ['mail', 'threads'] });
        queryClient.invalidateQueries({ queryKey: ['mail', 'counts'] });
        if (activeThreadId) queryClient.invalidateQueries({ queryKey: ['mail', 'thread', activeThreadId] });
    }, [queryClient, activeThreadId]);

    // ── Actions ───────────────────────────────────────────────────────────
    const act = useCallback(async (
        threadIds: string[],
        action: ThreadAction,
        extra?: { labelId?: string; folder?: 'INBOX' | 'ARCHIVE' | 'SPAM' | 'TRASH'; snoozeUntil?: string },
    ) => {
        if (threadIds.length === 0) return;
        try {
            await mailApi.act({ threadIds, action, ...extra });
            // The open thread is closed when it leaves the current view, so the reading
            // pane never shows something the list no longer contains.
            if (['archive', 'trash', 'spam', 'snooze', 'delete_forever'].includes(action)
                && activeThreadId && threadIds.includes(activeThreadId)) {
                setActiveThreadId(null);
            }
            setSelectedIds(new Set());
            refreshAll();
        } catch (e) {
            if (handleError(e)) return;
            toast.error(e instanceof Error ? e.message : 'Could not complete that action');
        }
    }, [activeThreadId, refreshAll, handleError]);

    /** Runs an action then offers to reverse it, the way a mail client should. */
    const actWithUndo = useCallback(async (
        threadIds: string[],
        action: ThreadAction,
        label: string,
        undoAction: ThreadAction,
    ) => {
        await act(threadIds, action);
        toast(label, {
            action: { label: 'Undo', onClick: () => void act(threadIds, undoAction) },
            duration: 6000,
        });
    }, [act]);

    const openThread = useCallback(async (thread: MailThread, index: number) => {
        setActiveThreadId(thread.id);
        setCursorIndex(index);
        if (thread.unreadCount > 0 && canWrite) {
            try {
                await mailApi.markThreadRead(thread.id);
                queryClient.invalidateQueries({ queryKey: ['mail', 'counts'] });
                queryClient.setQueryData(['mail', 'threads', view, labelId, activeQuery], (old: typeof threads.data) => {
                    if (!old) return old;
                    return {
                        ...old,
                        pages: old.pages.map((page) => ({
                            ...page,
                            threads: page.threads.map((t) => (t.id === thread.id ? { ...t, unreadCount: 0 } : t)),
                        })),
                    };
                });
            } catch (e) {
                handleError(e);
            }
        }
    }, [canWrite, queryClient, view, labelId, activeQuery, handleError]);

    const toggleSelect = useCallback((threadId: string, index: number, shiftKey: boolean) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            // Shift-click selects the run between the last click and this one, which is
            // how anyone clears a block of mail.
            if (shiftKey && lastSelectedIndex !== null) {
                const [from, to] = [Math.min(lastSelectedIndex, index), Math.max(lastSelectedIndex, index)];
                for (let i = from; i <= to; i++) {
                    const row = threadRows[i];
                    if (row) next.add(row.id);
                }
            } else if (next.has(threadId)) {
                next.delete(threadId);
            } else {
                next.add(threadId);
            }
            return next;
        });
        setLastSelectedIndex(index);
    }, [lastSelectedIndex, threadRows]);

    const toggleSelectAll = useCallback(() => {
        setSelectedIds((prev) => (prev.size === threadRows.length ? new Set() : new Set(threadRows.map((t) => t.id))));
    }, [threadRows]);

    const openComposer = useCallback((seed: ComposerSeed = {}) => {
        if (!canWrite) {
            toast.error('You have read-only access to this mailbox.');
            return;
        }
        setComposer(seed);
    }, [canWrite]);

    const startReply = useCallback((message: MailMessage, mode: 'reply' | 'replyAll' | 'forward') => {
        const replyTarget = message.replyTo
            ? { name: null, address: message.replyTo }
            : message.from;

        if (mode === 'forward') {
            openComposer({
                subject: /^fwd:/i.test(message.subject) ? message.subject : `Fwd: ${message.subject}`,
                inReplyToMessageId: message.id,
                replyThreadId: message.threadId,
            });
            return;
        }

        const cc = mode === 'replyAll'
            // Everyone on the original except this mailbox, which would otherwise get a
            // copy of its own reply.
            ? [...message.to, ...message.cc].filter((a) => a.address !== selfAddress && a.address !== replyTarget.address)
            : [];

        openComposer({ to: [replyTarget], cc, inReplyToMessageId: message.id, replyThreadId: message.threadId });
    }, [openComposer, selfAddress]);

    const handleSent = useCallback((messageId: string, undoWindowMs: number, archiveThreadId: string | null) => {
        // Archiving first means the conversation is already gone from the inbox by the
        // time the "sent" toast appears, which is the whole point of the button.
        if (archiveThreadId) {
            void mailApi.act({ threadIds: [archiveThreadId], action: 'archive' })
                .catch(() => toast.error('Sent, but the conversation could not be archived.'));
        }
        refreshAll();
        toast('Message sent', {
            action: {
                label: 'Undo',
                onClick: async () => {
                    try {
                        await mailApi.undoSend(messageId);
                        toast.success('Send cancelled — the message is back in Drafts.');
                        refreshAll();
                    } catch {
                        toast.error('Too late — the message has already gone out.');
                    }
                },
            },
            // A shade under the server's window, so the button disappears before it
            // would start failing.
            duration: Math.max(undoWindowMs - 1500, 3000),
        });
    }, [refreshAll]);

    const lock = useCallback(async () => {
        try {
            await mailApi.lock();
        } catch {
            // Even if the server call fails, dropping the local token locks this browser.
        }
        clearMailToken();
        onLocked('Mail locked. Enter your authenticator code to open it again.');
    }, [onLocked]);

    const switchMailbox = useCallback(async (mailboxId: string) => {
        try {
            const res = await mailApi.switchMailbox(mailboxId);
            setMailToken(res.token, res.expiresAt);
            setActiveThreadId(null);
            setSelectedIds(new Set());
            queryClient.clear();
            toast.success(`Switched to ${res.mailbox.address}`);
        } catch (e) {
            if (handleError(e)) return;
            toast.error(e instanceof Error ? e.message : 'Could not switch mailbox');
        }
    }, [queryClient, handleError]);

    const changeView = useCallback((next: MailView) => {
        setView(next);
        setLabelId(null);
        setSearch('');
        setActiveQuery('');
        setActiveThreadId(null);
        setSelectedIds(new Set());
        setCursorIndex(0);
        setSidebarOpen(false);
    }, []);

    // ── Keyboard shortcuts ────────────────────────────────────────────────
    const shortcutState = useRef({ threadRows, cursorIndex, activeThreadId, selectedIds, canWrite });
    shortcutState.current = { threadRows, cursorIndex, activeThreadId, selectedIds, canWrite };

    useEffect(() => {
        // `g` is a prefix: g+i for inbox, g+s for starred, and so on.
        let awaitingGoTo = false;
        let goToTimer: number | undefined;

        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            // Never steal a key from a field the user is typing in.
            if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) {
                if (e.key === 'Escape') target.blur();
                return;
            }
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            const { threadRows: rows, cursorIndex: cursor, activeThreadId: openId, selectedIds: selection, canWrite: writable } = shortcutState.current;
            // Bulk actions apply to the selection when there is one, otherwise to the
            // row under the cursor — the same rule Gmail uses.
            const targets = selection.size > 0
                ? [...selection]
                : openId ? [openId] : rows[cursor] ? [rows[cursor].id] : [];

            if (awaitingGoTo) {
                awaitingGoTo = false;
                window.clearTimeout(goToTimer);
                const destinations: Record<string, MailView> = {
                    i: 'INBOX', s: 'STARRED', t: 'SENT', d: 'DRAFTS', a: 'ARCHIVE',
                };
                const destination = destinations[e.key.toLowerCase()];
                if (destination) {
                    e.preventDefault();
                    changeView(destination);
                }
                return;
            }

            switch (e.key) {
                case 'g':
                    awaitingGoTo = true;
                    goToTimer = window.setTimeout(() => { awaitingGoTo = false; }, 1200);
                    return;
                case 'c':
                    e.preventDefault();
                    openComposer();
                    return;
                case '/':
                    e.preventDefault();
                    searchRef.current?.focus();
                    return;
                case '?':
                    e.preventDefault();
                    setShortcutsOpen(true);
                    return;
                case 'j':
                    e.preventDefault();
                    setCursorIndex((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
                    return;
                case 'k':
                    e.preventDefault();
                    setCursorIndex((i) => Math.max(i - 1, 0));
                    return;
                case 'Enter':
                case 'o':
                    if (rows[cursor]) {
                        e.preventDefault();
                        void openThread(rows[cursor], cursor);
                    }
                    return;
                case 'u':
                case 'Escape':
                    e.preventDefault();
                    setActiveThreadId(null);
                    return;
                case 'x':
                    if (rows[cursor] && writable) {
                        e.preventDefault();
                        toggleSelect(rows[cursor].id, cursor, false);
                    }
                    return;
                case 's':
                    if (rows[cursor] && writable) {
                        e.preventDefault();
                        void act([rows[cursor].id], rows[cursor].isStarred ? 'unstar' : 'star');
                    }
                    return;
                case 'e':
                    if (targets.length && writable) {
                        e.preventDefault();
                        void actWithUndo(targets, 'archive', 'Archived', 'restore');
                    }
                    return;
                case '#':
                    if (targets.length && writable) {
                        e.preventDefault();
                        void actWithUndo(targets, 'trash', 'Moved to Trash', 'restore');
                    }
                    return;
                case '!':
                    if (targets.length && writable) {
                        e.preventDefault();
                        void actWithUndo(targets, 'spam', 'Reported as spam', 'not_spam');
                    }
                    return;
                case 'I':
                    if (targets.length && writable) { e.preventDefault(); void act(targets, 'read'); }
                    return;
                case 'U':
                    if (targets.length && writable) { e.preventDefault(); void act(targets, 'unread'); }
                    return;
                case 'r':
                case 'a':
                case 'f': {
                    const messages = queryClient.getQueryData<{ messages: MailMessage[] }>(['mail', 'thread', openId]);
                    const last = messages?.messages?.[messages.messages.length - 1];
                    if (last && writable) {
                        e.preventDefault();
                        startReply(last, e.key === 'r' ? 'reply' : e.key === 'a' ? 'replyAll' : 'forward');
                    }
                    return;
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.clearTimeout(goToTimer);
        };
    }, [act, actWithUndo, changeView, openComposer, openThread, queryClient, startReply, toggleSelect]);

    // ── Rendering ─────────────────────────────────────────────────────────
    if (bootstrap.isLoading || !mailbox) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        );
    }

    const submitSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveQuery(search.trim());
        setActiveThreadId(null);
        setCursorIndex(0);
    };

    const sidebar = (
        <MailSidebar
            view={view}
            labelId={labelId}
            counts={counts.data?.counts ?? bootstrap.data.counts}
            labels={labels}
            usedBytes={mailbox.usedBytes}
            quotaBytes={mailbox.quotaBytes}
            canWrite={canWrite}
            onSelectView={changeView}
            onSelectLabel={(id) => { setLabelId(id); setActiveQuery(''); setSearch(''); setActiveThreadId(null); setSidebarOpen(false); }}
            onCompose={() => openComposer()}
            onManageLabels={() => setSettingsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
        />
    );

    const activeLabel = labels.find((l) => l.id === labelId);

    return (
        <div className="mail-root flex h-screen flex-col overflow-hidden bg-background">
            {/* ── Top bar ── */}
            <header className="flex shrink-0 items-center gap-3 border-b border-border px-3 py-2.5 md:px-4">
                <button
                    onClick={() => setSidebarOpen(true)}
                    aria-label="Open menu"
                    className="rounded-full p-2 text-muted-foreground transition hover:bg-muted lg:hidden"
                >
                    <Menu className="h-5 w-5" />
                </button>

                <MailWordmark size="sm" className="shrink-0" />

                <form onSubmit={submitSearch} className="mx-auto flex w-full max-w-2xl items-center gap-2 rounded-full bg-muted px-4 py-2">
                    <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                        ref={searchRef}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search mail — try from:ana has:attachment is:unread"
                        aria-label="Search mail"
                        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                    />
                    {(search || activeQuery) && (
                        <button
                            type="button"
                            onClick={() => { setSearch(''); setActiveQuery(''); }}
                            aria-label="Clear search"
                            className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </form>

                <button
                    onClick={() => { void threads.refetch(); void counts.refetch(); }}
                    aria-label="Refresh"
                    title="Refresh"
                    className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                    <RefreshCw className={cn('h-4 w-4', threads.isFetching && 'animate-spin')} />
                </button>
                <button
                    onClick={() => setShortcutsOpen(true)}
                    aria-label="Keyboard shortcuts"
                    title="Keyboard shortcuts (?)"
                    className="hidden rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground sm:block"
                >
                    <Keyboard className="h-4 w-4" />
                </button>

                <PresenceMenu
                    presence={mailbox.presence}
                    message={mailbox.presenceMessage}
                    disabled={!canWrite}
                    onChanged={() => queryClient.invalidateQueries({ queryKey: ['mail', 'bootstrap'] })}
                />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-muted">
                            {mailbox.avatarUrl ? (
                                <img
                                    src={mailbox.avatarUrl}
                                    alt=""
                                    className="h-8 w-8 rounded-full object-cover"
                                />
                            ) : (
                                <span
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                                    style={{ backgroundColor: avatarColor(mailbox.address) }}
                                >
                                    {initials({ name: mailbox.displayName, address: mailbox.address })}
                                </span>
                            )}
                            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                        <DropdownMenuLabel className="font-normal">
                            <p className="text-sm font-semibold text-foreground">{mailbox.displayName}</p>
                            <p className="text-xs text-muted-foreground">{mailbox.address}</p>
                            {user && <p className="mt-1 text-[11px] text-muted-foreground">Signed in as {user.email}</p>}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {bootstrap.data.mailboxes.length > 1 && (
                            <>
                                <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
                                    Switch mailbox
                                </DropdownMenuLabel>
                                {bootstrap.data.mailboxes.map((m) => (
                                    <DropdownMenuItem
                                        key={m.id}
                                        disabled={m.id === mailbox.id}
                                        onClick={() => void switchMailbox(m.id)}
                                    >
                                        {m.address}{m.isShared ? ' (shared)' : ''}
                                    </DropdownMenuItem>
                                ))}
                                <DropdownMenuSeparator />
                            </>
                        )}
                        <DropdownMenuItem onClick={() => setSettingsOpen(true)}>Mail settings</DropdownMenuItem>
                        {isAdmin && (
                            <DropdownMenuItem asChild>
                                <Link to="/admin"><Settings2 className="mr-2 h-4 w-4" /> Manage mailboxes</Link>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => void lock()}>
                            <Lock className="mr-2 h-4 w-4" /> Lock mail
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={onSignOut} className="text-destructive focus:text-destructive">
                            <LogOut className="mr-2 h-4 w-4" /> Sign out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>

            {/* ── Bulk action toolbar ── */}
            {selectedIds.size > 0 && canWrite && (
                <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-border bg-primary/5 px-4 py-2">
                    <span className="mr-2 text-sm font-medium text-foreground">{selectedIds.size} selected</span>
                    <ToolbarAction icon={Archive} label="Archive" onClick={() => void actWithUndo([...selectedIds], 'archive', 'Archived', 'restore')} />
                    <ToolbarAction icon={Trash2} label="Delete" onClick={() => void actWithUndo([...selectedIds], 'trash', 'Moved to Trash', 'restore')} />
                    <ToolbarAction icon={MailOpen} label="Mark read" onClick={() => void act([...selectedIds], 'read')} />
                    <ToolbarAction icon={Mail} label="Mark unread" onClick={() => void act([...selectedIds], 'unread')} />

                    <SnoozeButton onSnooze={(at) => void act([...selectedIds], 'snooze', { snoozeUntil: at.toISOString() })} />

                    {labels.length > 0 && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
                                    <Tag className="h-4 w-4" /> Label
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-52">
                                {labels.map((label) => (
                                    <DropdownMenuItem
                                        key={label.id}
                                        onClick={() => void act([...selectedIds], 'add_label', { labelId: label.id })}
                                    >
                                        <span className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: label.color }} />
                                        {label.name}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    {view === 'SPAM'
                        ? <ToolbarAction icon={ShieldCheck} label="Not spam" onClick={() => void act([...selectedIds], 'not_spam')} />
                        : <ToolbarAction icon={ShieldAlert} label="Report spam" onClick={() => void actWithUndo([...selectedIds], 'spam', 'Reported as spam', 'not_spam')} />}

                    {(view === 'TRASH' || view === 'ARCHIVE' || view === 'SPAM') && (
                        <ToolbarAction icon={ArchiveRestore} label="Move to Inbox" onClick={() => void act([...selectedIds], 'move', { folder: 'INBOX' })} />
                    )}

                    {(view === 'TRASH' || view === 'SPAM') && (
                        <button
                            onClick={() => {
                                if (window.confirm(`Permanently delete ${selectedIds.size} conversation(s)? This cannot be undone.`)) {
                                    void act([...selectedIds], 'delete_forever');
                                }
                            }}
                            className="rounded-md px-2 py-1.5 text-sm font-medium text-destructive transition hover:bg-destructive/10"
                        >
                            Delete forever
                        </button>
                    )}

                    <button
                        onClick={() => setSelectedIds(new Set())}
                        className="ml-auto rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        Clear
                    </button>
                </div>
            )}

            {/* ── Body ── */}
            <div className="flex min-h-0 flex-1">
                <div className="hidden w-64 shrink-0 border-r border-border lg:block">{sidebar}</div>

                <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                    <SheetContent side="left" className="w-72 p-0">{sidebar}</SheetContent>
                </Sheet>

                <div className={cn(
                    'flex min-w-0 flex-1',
                    // Below xl a side-by-side reading pane leaves neither half usable, so the
                    // thread replaces the list regardless of the chosen position.
                    !activeThreadId ? 'flex-col'
                        : readingPane === 'BOTTOM' ? 'flex-col'
                            : readingPane === 'OFF' ? 'flex-col'
                                : 'flex-col xl:flex-row',
                )}>
                    <div className={cn(
                        'min-h-0 min-w-0 border-border',
                        !activeThreadId ? 'flex-1'
                            // "Off" means opening a conversation takes over the pane entirely,
                            // the way a mail client with no preview does.
                            : readingPane === 'OFF' ? 'hidden'
                                : readingPane === 'BOTTOM'
                                    ? 'hidden xl:block xl:h-[45%] xl:shrink-0 xl:border-b'
                                    : 'hidden xl:block xl:w-[420px] xl:shrink-0 xl:border-r',
                    )}>
                        {activeQuery && (
                            <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                                <Search className="h-3.5 w-3.5" />
                                Results for <span className="font-medium text-foreground">{activeQuery}</span>
                            </div>
                        )}
                        {activeLabel && !activeQuery && (
                            <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                                <Tag className="h-3.5 w-3.5" style={{ color: activeLabel.color }} />
                                <span className="font-medium text-foreground">{activeLabel.name}</span>
                            </div>
                        )}
                        <ThreadList
                            threads={threadRows}
                            labels={labels}
                            selfAddress={selfAddress}
                            view={view}
                            activeThreadId={activeThreadId}
                            selectedIds={selectedIds}
                            cursorIndex={cursorIndex}
                            density={density}
                            showSnippets={showSnippets}
                            loading={threads.isLoading}
                            loadingMore={threads.isFetchingNextPage}
                            hasMore={Boolean(threads.hasNextPage)}
                            canWrite={canWrite}
                            emptyHint={activeQuery ? `No conversations match "${activeQuery}"` : undefined}
                            onOpen={openThread}
                            onToggleSelect={toggleSelect}
                            onToggleSelectAll={toggleSelectAll}
                            onStar={(thread) => void act([thread.id], thread.isStarred ? 'unstar' : 'star')}
                            onQuickAction={(thread, action) => {
                                if (action === 'archive') void actWithUndo([thread.id], 'archive', 'Archived', 'restore');
                                else if (action === 'trash') void actWithUndo([thread.id], 'trash', 'Moved to Trash', 'restore');
                                else if (action === 'snooze') {
                                    const [, tomorrow] = snoozeOptions();
                                    void act([thread.id], 'snooze', { snoozeUntil: tomorrow.at.toISOString() });
                                    toast(`Snoozed until ${tomorrow.hint}`);
                                } else void act([thread.id], action);
                            }}
                            onLoadMore={() => void threads.fetchNextPage()}
                        />
                    </div>

                    {activeThreadId && (
                        <div className="min-h-0 min-w-0 flex-1">
                            {threadDetail.isLoading || !threadDetail.data ? (
                                <div className="flex h-full items-center justify-center">
                                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                </div>
                            ) : (
                                <ThreadView
                                    thread={threadDetail.data.thread}
                                    messages={threadDetail.data.messages}
                                    selfAddress={selfAddress}
                                    isDark={isDark}
                                    canWrite={canWrite}
                                    onReply={startReply}
                                    onClose={() => setActiveThreadId(null)}
                                    onMessageUpdated={(updated) => {
                                        queryClient.setQueryData(
                                            ['mail', 'thread', activeThreadId],
                                            (old: typeof threadDetail.data) => old && {
                                                ...old,
                                                messages: old.messages.map((m) => (m.id === updated.id ? updated : m)),
                                            },
                                        );
                                    }}
                                />
                            )}
                        </div>
                    )}
                </div>
            </div>

            {composer && (
                <Composer
                    seed={composer}
                    sendAndArchive={mailbox?.sendAndArchive ?? false}
                    signatures={signatures.data?.signatures ?? []}
                    assistAvailable={assist.data?.available ?? false}
                    fromAddress={`${mailbox.displayName} <${mailbox.address}>`}
                    onClose={() => { setComposer(null); refreshAll(); }}
                    onSent={handleSent}
                />
            )}

            {settingsOpen && (
                <MailSettingsDialog
                    open={settingsOpen}
                    mailbox={mailbox}
                    labels={labels}
                    canWrite={canWrite}
                    onClose={() => setSettingsOpen(false)}
                    onChanged={() => {
                        queryClient.invalidateQueries({ queryKey: ['mail', 'bootstrap'] });
                        refreshAll();
                    }}
                />
            )}

            <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        </div>
    );
}

function ToolbarAction({ icon: Icon, label, onClick }: { icon: typeof Archive; label: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            title={label}
            aria-label={label}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{label}</span>
        </button>
    );
}

function SnoozeButton({ onSnooze }: { onSnooze: (at: Date) => void }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
                    <Clock className="h-4 w-4" />
                    <span className="hidden sm:inline">Snooze</span>
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
                {snoozeOptions().map((option) => (
                    <DropdownMenuItem key={option.label} onClick={() => onSnooze(option.at)} className="justify-between">
                        <span>{option.label}</span>
                        <span className="text-xs text-muted-foreground">{option.hint}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
