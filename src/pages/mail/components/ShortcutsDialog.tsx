import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const GROUPS: { title: string; items: [string, string][] }[] = [
    {
        title: 'Navigation',
        items: [
            ['j / k', 'Next / previous conversation'],
            ['Enter or o', 'Open conversation'],
            ['u or Esc', 'Back to the list'],
            ['g then i', 'Go to Inbox'],
            ['g then s', 'Go to Starred'],
            ['g then t', 'Go to Sent'],
            ['g then d', 'Go to Drafts'],
            ['g then a', 'Go to Archive'],
        ],
    },
    {
        title: 'Actions',
        items: [
            ['c', 'Compose'],
            ['r', 'Reply'],
            ['a', 'Reply all'],
            ['f', 'Forward'],
            ['e', 'Archive'],
            ['#', 'Move to Trash'],
            ['!', 'Report spam'],
            ['s', 'Toggle star'],
            ['x', 'Select conversation'],
            ['Shift + I', 'Mark as read'],
            ['Shift + U', 'Mark as unread'],
        ],
    },
    {
        title: 'Other',
        items: [
            ['/', 'Search mail'],
            ['?', 'This dialog'],
        ],
    },
];

export default function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Keyboard shortcuts</DialogTitle>
                </DialogHeader>

                <div className="grid gap-6 sm:grid-cols-2">
                    {GROUPS.map((group) => (
                        <section key={group.title}>
                            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {group.title}
                            </h3>
                            <dl className="space-y-1.5">
                                {group.items.map(([keys, description]) => (
                                    <div key={keys} className="flex items-baseline justify-between gap-4">
                                        <dt className="shrink-0">
                                            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                                                {keys}
                                            </kbd>
                                        </dt>
                                        <dd className="text-right text-xs text-muted-foreground">{description}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                    Shortcuts are ignored while you are typing in a field or composing a message.
                </p>
            </DialogContent>
        </Dialog>
    );
}
