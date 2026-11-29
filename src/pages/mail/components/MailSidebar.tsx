import { useState } from 'react';
import {
    Inbox, Star, Clock, Send, FileText, Archive, ShieldAlert, Trash2,
    Plus, Tag, Pencil, ChevronDown, ChevronRight, Settings, HardDrive, AtSign, CalendarClock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FolderCounts, MailLabel, MailView } from '@/lib/mail-api';
import { formatBytes, FOLDER_LABELS } from '../utils';

interface MailSidebarProps {
    view: MailView;
    labelId: string | null;
    counts: FolderCounts;
    labels: MailLabel[];
    usedBytes: number;
    quotaBytes: number;
    canWrite: boolean;
    onSelectView: (view: MailView) => void;
    onSelectLabel: (labelId: string) => void;
    onCompose: () => void;
    onManageLabels: () => void;
    onOpenSettings: () => void;
}

const FOLDERS: { view: MailView; icon: typeof Inbox }[] = [
    { view: 'INBOX', icon: Inbox },
    { view: 'STARRED', icon: Star },
    { view: 'SNOOZED', icon: Clock },
    { view: 'MENTIONS', icon: AtSign },
    { view: 'SENT', icon: Send },
    { view: 'SCHEDULED', icon: CalendarClock },
    { view: 'DRAFTS', icon: FileText },
    { view: 'ARCHIVE', icon: Archive },
    { view: 'SPAM', icon: ShieldAlert },
    { view: 'TRASH', icon: Trash2 },
];

/** Folders whose badge should show the total, not the unread count. */
const TOTAL_BADGE_VIEWS = new Set<MailView>(['DRAFTS', 'SNOOZED', 'STARRED', 'TRASH', 'SCHEDULED']);

export default function MailSidebar({
    view, labelId, counts, labels, usedBytes, quotaBytes, canWrite,
    onSelectView, onSelectLabel, onCompose, onManageLabels, onOpenSettings,
}: MailSidebarProps) {
    const [labelsOpen, setLabelsOpen] = useState(true);
    const usedPercent = quotaBytes > 0 ? Math.min((usedBytes / quotaBytes) * 100, 100) : 0;

    return (
        <aside className="flex h-full w-full flex-col gap-1 overflow-y-auto px-3 py-4">
            <Button
                onClick={onCompose}
                disabled={!canWrite}
                className="mb-3 h-12 w-full justify-start gap-3 rounded-2xl bg-primary px-5 text-[15px] font-semibold text-white shadow-sm hover:bg-primary/90 disabled:opacity-50"
            >
                <Pencil className="h-4 w-4" />
                Compose
            </Button>

            <nav className="space-y-0.5">
                {FOLDERS.map(({ view: folderView, icon: Icon }) => {
                    const count = counts[folderView];
                    const badge = TOTAL_BADGE_VIEWS.has(folderView) ? count?.total ?? 0 : count?.unread ?? 0;
                    const active = view === folderView && !labelId;
                    return (
                        <button
                            key={folderView}
                            onClick={() => onSelectView(folderView)}
                            className={cn(
                                'group flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm transition',
                                active
                                    ? 'bg-primary/12 font-semibold text-primary'
                                    : 'text-foreground/80 hover:bg-muted',
                            )}
                        >
                            <Icon className={cn('h-[18px] w-[18px] shrink-0', active && 'text-primary')} />
                            <span className="flex-1 truncate text-left">{FOLDER_LABELS[folderView]}</span>
                            {badge > 0 && (
                                <span className={cn(
                                    'shrink-0 text-xs tabular-nums',
                                    active ? 'font-bold text-primary' : 'font-semibold text-muted-foreground',
                                )}>
                                    {badge > 999 ? '999+' : badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="mt-4">
                <div className="flex items-center gap-1 px-2">
                    <button
                        onClick={() => setLabelsOpen((v) => !v)}
                        className="flex flex-1 items-center gap-1.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground transition hover:text-foreground"
                    >
                        {labelsOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        Labels
                    </button>
                    <button
                        onClick={onManageLabels}
                        disabled={!canWrite}
                        title="Manage labels"
                        className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40"
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </button>
                </div>

                {labelsOpen && (
                    <div className="mt-0.5 space-y-0.5">
                        {labels.length === 0 && (
                            <p className="px-4 py-2 text-xs text-muted-foreground">No labels yet.</p>
                        )}
                        {labels.map((label) => (
                            <button
                                key={label.id}
                                onClick={() => onSelectLabel(label.id)}
                                className={cn(
                                    'flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm transition',
                                    labelId === label.id
                                        ? 'bg-primary/12 font-semibold text-primary'
                                        : 'text-foreground/80 hover:bg-muted',
                                )}
                            >
                                <Tag className="h-[18px] w-[18px] shrink-0" style={{ color: label.color }} />
                                <span className="flex-1 truncate text-left">{label.name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="mt-auto space-y-3 pt-6">
                <button
                    onClick={onOpenSettings}
                    className="flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm text-foreground/80 transition hover:bg-muted"
                >
                    <Settings className="h-[18px] w-[18px]" />
                    Settings
                </button>

                <div className="px-4 pb-2">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <HardDrive className="h-3 w-3" />
                        <span>{formatBytes(usedBytes)} of {formatBytes(quotaBytes)}</span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div
                            className={cn('h-full rounded-full transition-all', usedPercent > 90 ? 'bg-destructive' : 'bg-primary')}
                            style={{ width: `${usedPercent}%` }}
                        />
                    </div>
                </div>
            </div>
        </aside>
    );
}
