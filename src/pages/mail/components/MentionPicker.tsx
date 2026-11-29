import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AtSign, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { mailApi, MailPerson } from '@/lib/mail-api';
import { initials, avatarColor } from '../utils';
import { PresenceDot } from './PresenceMenu';

interface MentionPickerProps {
    /** The text typed after "@", used to filter. */
    query: string;
    onPick: (person: MailPerson) => void;
    onDismiss: () => void;
}

/**
 * The typeahead that appears when someone types "@" in the composer.
 *
 * Only colleagues appear: a mention is an internal notification, so offering an
 * outside address would promise something the system does not do. Their status shows
 * next to them, which is the moment it is genuinely useful — you can see that the
 * person you are about to pull into a thread is away before you do it.
 */
export default function MentionPicker({ query, onPick, onDismiss }: MentionPickerProps) {
    const [cursor, setCursor] = useState(0);
    const listRef = useRef<HTMLUListElement>(null);

    const people = useQuery({
        queryKey: ['mail', 'directory', query],
        queryFn: () => mailApi.directory(query),
        staleTime: 60_000,
    });

    const results = people.data?.people ?? [];

    // A changed query means a different list; an out-of-range cursor would highlight
    // nothing and Enter would pick nothing.
    useEffect(() => { setCursor(0); }, [query]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (results.length === 0) return;
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => (c + 1) % results.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => (c - 1 + results.length) % results.length);
            } else if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                onPick(results[cursor]);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                onDismiss();
            }
        };
        // Capture, so the composer's own Tab and Enter handlers do not run first.
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [results, cursor, onPick, onDismiss]);

    if (people.isLoading) {
        return (
            <div className="absolute bottom-full left-4 z-20 mb-2 flex items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-lg">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Finding colleagues…
            </div>
        );
    }

    if (results.length === 0) {
        return (
            <div className="absolute bottom-full left-4 z-20 mb-2 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-lg">
                Nobody here matches “{query}”.
            </div>
        );
    }

    return (
        <ul
            ref={listRef}
            role="listbox"
            aria-label="Mention a colleague"
            className="absolute bottom-full left-4 z-20 mb-2 max-h-64 w-72 overflow-y-auto rounded-lg border border-border bg-popover py-1 shadow-lg"
        >
            {results.map((person, index) => (
                <li key={person.id}>
                    <button
                        type="button"
                        role="option"
                        aria-selected={index === cursor}
                        onMouseEnter={() => setCursor(index)}
                        onMouseDown={(e) => { e.preventDefault(); onPick(person); }}
                        className={cn(
                            'flex w-full items-center gap-2.5 px-3 py-2 text-left transition',
                            index === cursor ? 'bg-primary/10' : 'hover:bg-muted',
                        )}
                    >
                        <span className="relative shrink-0">
                            {person.avatarUrl ? (
                                <img src={person.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
                            ) : (
                                <span
                                    className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white"
                                    style={{ backgroundColor: avatarColor(person.address) }}
                                >
                                    {initials({ name: person.displayName, address: person.address })}
                                </span>
                            )}
                            <PresenceDot
                                presence={person.presence}
                                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5"
                            />
                        </span>

                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-foreground">{person.displayName}</span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                                {person.presenceMessage || person.jobTitle || person.address}
                            </span>
                        </span>

                        <AtSign className="h-3 w-3 shrink-0 text-muted-foreground" />
                    </button>
                </li>
            ))}
        </ul>
    );
}
