import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * Send later.
 *
 * The presets are the ones that match how people actually talk about time — "tomorrow
 * morning", "Monday" — rather than offsets in hours, which nobody thinks in. A
 * specific date and time is available underneath for everything else.
 */
function nextMorning(daysAhead: number, hour = 8): Date {
    const at = new Date();
    at.setDate(at.getDate() + daysAhead);
    at.setHours(hour, 0, 0, 0);
    return at;
}

function nextMonday(): Date {
    const at = new Date();
    // 1 = Monday. Always lands on the *next* Monday, never today.
    const daysUntil = ((8 - at.getDay()) % 7) || 7;
    at.setDate(at.getDate() + daysUntil);
    at.setHours(8, 0, 0, 0);
    return at;
}

function formatWhen(at: Date): string {
    return at.toLocaleString(undefined, {
        weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    });
}

/** Value for a datetime-local input, which needs local time without a timezone. */
function toLocalInput(at: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

export default function ScheduleSendMenu({ disabled, onSchedule }: {
    disabled?: boolean;
    onSchedule: (isoTime: string) => void;
}) {
    const [custom, setCustom] = useState(() => toLocalInput(nextMorning(1)));

    const laterToday = new Date();
    laterToday.setHours(laterToday.getHours() + 3, 0, 0, 0);

    const presets = [
        // Only offered while it is still meaningfully today.
        ...(laterToday.getDate() === new Date().getDate() ? [{ label: 'Later today', at: laterToday }] : []),
        { label: 'Tomorrow morning', at: nextMorning(1) },
        { label: 'Monday morning', at: nextMonday() },
    ];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={disabled}>
                <Button
                    variant="outline" size="icon"
                    title="Schedule send"
                    aria-label="Schedule send"
                    className="h-9 w-9 shrink-0 rounded-full"
                >
                    <CalendarClock className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="w-72">
                <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Schedule send
                </DropdownMenuLabel>

                {presets.map((preset) => (
                    <DropdownMenuItem
                        key={preset.label}
                        onClick={() => onSchedule(preset.at.toISOString())}
                        className="justify-between gap-4"
                    >
                        <span>{preset.label}</span>
                        <span className="text-xs text-muted-foreground">{formatWhen(preset.at)}</span>
                    </DropdownMenuItem>
                ))}

                <DropdownMenuSeparator />

                <div className="space-y-2 p-2" onKeyDown={(e) => e.stopPropagation()}>
                    <p className="text-xs font-medium text-foreground">Pick a date and time</p>
                    <Input
                        type="datetime-local"
                        value={custom}
                        min={toLocalInput(new Date(Date.now() + 60_000))}
                        onChange={(e) => setCustom(e.target.value)}
                        className="h-9 text-xs"
                    />
                    <Button
                        size="sm"
                        className="w-full rounded-full"
                        disabled={!custom || new Date(custom).getTime() < Date.now() + 60_000}
                        onClick={() => onSchedule(new Date(custom).toISOString())}
                    >
                        Schedule
                    </Button>
                    <p className="text-[11px] text-muted-foreground">
                        It waits in Scheduled until then, and can be cancelled any time before it goes.
                    </p>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
