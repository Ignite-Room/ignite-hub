import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Loader2 } from 'lucide-react';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { mailApi, MailPresence } from '@/lib/mail-api';

/**
 * Self-declared status.
 *
 * Deliberately something you set rather than something the client infers from
 * activity: a mail app that broadcasts when you are at your desk is surveillance
 * dressed as a feature. Nothing here is derived from typing, idling or last login.
 */
export const PRESENCE: Record<MailPresence, { label: string; dot: string; ring: string }> = {
    ONLINE: { label: 'Available', dot: 'bg-emerald-500', ring: 'ring-emerald-500/30' },
    BUSY: { label: 'Busy', dot: 'bg-red-500', ring: 'ring-red-500/30' },
    AWAY: { label: 'Away', dot: 'bg-amber-500', ring: 'ring-amber-500/30' },
    OUT_OF_OFFICE: { label: 'Out of office', dot: 'bg-violet-500', ring: 'ring-violet-500/30' },
    OFFLINE: { label: 'Appear offline', dot: 'bg-muted-foreground/50', ring: 'ring-muted-foreground/20' },
};

/** The coloured dot, reused wherever a person appears. */
export function PresenceDot({ presence, className }: { presence: MailPresence; className?: string }) {
    return (
        <span
            aria-label={PRESENCE[presence]?.label ?? 'Status'}
            className={cn(
                'block rounded-full ring-2 ring-card',
                PRESENCE[presence]?.dot ?? 'bg-muted-foreground/50',
                className ?? 'h-2.5 w-2.5',
            )}
        />
    );
}

interface PresenceMenuProps {
    presence: MailPresence;
    message: string | null;
    disabled?: boolean;
    onChanged: () => void;
}

export default function PresenceMenu({ presence, message, disabled, onChanged }: PresenceMenuProps) {
    const [draft, setDraft] = useState(message ?? '');
    const [busy, setBusy] = useState(false);

    const apply = async (next: MailPresence, note?: string) => {
        setBusy(true);
        try {
            await mailApi.setPresence({ presence: next, message: (note ?? draft).trim() || null });
            onChanged();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not update your status');
        } finally {
            setBusy(false);
        }
    };

    const current = PRESENCE[presence] ?? PRESENCE.ONLINE;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={disabled}>
                <button
                    title={message ? `${current.label} — ${message}` : current.label}
                    className="flex items-center gap-1.5 rounded-full px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted"
                >
                    {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <PresenceDot presence={presence} className="h-2 w-2" />}
                    <span className="hidden max-w-[10rem] truncate sm:inline">{message || current.label}</span>
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Your status
                </DropdownMenuLabel>

                {(Object.keys(PRESENCE) as MailPresence[]).map((value) => (
                    <DropdownMenuItem key={value} onClick={() => void apply(value)} className="gap-2.5">
                        <PresenceDot presence={value} className="h-2.5 w-2.5" />
                        <span className="flex-1">{PRESENCE[value].label}</span>
                        {presence === value && <Check className="h-3.5 w-3.5 text-primary" />}
                    </DropdownMenuItem>
                ))}

                <DropdownMenuSeparator />

                <div className="p-2" onKeyDown={(e) => e.stopPropagation()}>
                    <Input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') void apply(presence); }}
                        placeholder="What you're up to"
                        maxLength={140}
                        className="h-8 text-xs"
                    />
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                        Colleagues see this next to your name. Press Enter to save.
                    </p>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
