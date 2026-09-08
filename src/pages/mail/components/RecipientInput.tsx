import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { mailApi, MailAddress } from '@/lib/mail-api';
import { displayName, initials, avatarColor } from '../utils';

interface RecipientInputProps {
    label: string;
    value: MailAddress[];
    onChange: (value: MailAddress[]) => void;
    autoFocus?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Chip-based recipient field with autocomplete drawn from the mailbox's own contact
 * history. Commas, semicolons, Enter, Tab and losing focus all commit the address,
 * because every one of those is something people actually do.
 */
export default function RecipientInput({ label, value, onChange, autoFocus }: RecipientInputProps) {
    const [draft, setDraft] = useState('');
    const [suggestions, setSuggestions] = useState<MailAddress[]>([]);
    const [highlighted, setHighlighted] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const term = draft.trim();
        if (term.length < 2) {
            setSuggestions([]);
            return;
        }
        // Debounced so a fast typist does not fire a request per keystroke.
        const timer = window.setTimeout(async () => {
            try {
                const res = await mailApi.searchContacts(term);
                setSuggestions(res.contacts.filter((c) => !value.some((v) => v.address === c.address)));
                setHighlighted(0);
            } catch {
                setSuggestions([]);
            }
        }, 180);
        return () => window.clearTimeout(timer);
    }, [draft, value]);

    const commit = (raw: string) => {
        const trimmed = raw.trim().replace(/[,;]$/, '');
        if (!trimmed) return;

        // Accept "Name <a@b.com>" as well as a bare address — that is what people paste.
        const match = trimmed.match(/^(.*?)\s*<([^>]+)>$/);
        const address = (match ? match[2] : trimmed).trim().toLowerCase();
        const name = match ? match[1].trim().replace(/^"|"$/g, '') || null : null;

        if (!EMAIL_PATTERN.test(address)) return;
        if (value.some((v) => v.address === address)) {
            setDraft('');
            return;
        }
        onChange([...value, { name, address }]);
        setDraft('');
        setSuggestions([]);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (suggestions.length > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setHighlighted((i) => (e.key === 'ArrowDown' ? (i + 1) % suggestions.length : (i - 1 + suggestions.length) % suggestions.length));
            return;
        }
        if (e.key === 'Enter' || e.key === 'Tab' || e.key === ',' || e.key === ';') {
            if (suggestions.length > 0 && e.key === 'Enter') {
                e.preventDefault();
                const picked = suggestions[highlighted];
                onChange([...value, picked]);
                setDraft('');
                setSuggestions([]);
                return;
            }
            // Tab with an empty draft must still move focus onwards.
            if (e.key === 'Tab' && !draft.trim()) return;
            e.preventDefault();
            commit(draft);
            return;
        }
        // Backspace on an empty field removes the last chip, like every mail client.
        if (e.key === 'Backspace' && !draft && value.length > 0) {
            onChange(value.slice(0, -1));
        }
    };

    return (
        <div className="relative">
            <div
                className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2"
                onClick={() => inputRef.current?.focus()}
            >
                <span className="shrink-0 text-xs font-medium text-muted-foreground">{label}</span>

                {value.map((recipient) => (
                    <span
                        key={recipient.address}
                        className="flex items-center gap-1.5 rounded-full bg-muted py-0.5 pl-0.5 pr-1.5 text-xs"
                    >
                        <span
                            className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                            style={{ backgroundColor: avatarColor(recipient.address) }}
                        >
                            {initials(recipient)}
                        </span>
                        <span className="max-w-[180px] truncate text-foreground" title={recipient.address}>
                            {displayName(recipient)}
                        </span>
                        <button
                            onClick={(e) => { e.stopPropagation(); onChange(value.filter((v) => v.address !== recipient.address)); }}
                            aria-label={`Remove ${recipient.address}`}
                            className="rounded-full p-0.5 text-muted-foreground transition hover:bg-background hover:text-foreground"
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </span>
                ))}

                <input
                    ref={inputRef}
                    value={draft}
                    autoFocus={autoFocus}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={() => { commit(draft); setSuggestions([]); }}
                    className="min-w-[140px] flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                    placeholder={value.length === 0 ? 'Recipients' : ''}
                    aria-label={label}
                />
            </div>

            {suggestions.length > 0 && (
                <ul className="absolute left-2 right-2 z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover py-1 shadow-lg">
                    {suggestions.map((contact, index) => (
                        <li key={contact.address}>
                            <button
                                // onMouseDown, not onClick: blur fires first on click and would
                                // commit the raw draft before the pick registered.
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    onChange([...value, contact]);
                                    setDraft('');
                                    setSuggestions([]);
                                }}
                                className={cn(
                                    'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition',
                                    index === highlighted ? 'bg-muted' : 'hover:bg-muted/60',
                                )}
                            >
                                <span
                                    className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                                    style={{ backgroundColor: avatarColor(contact.address) }}
                                >
                                    {initials(contact)}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-foreground">{displayName(contact)}</span>
                                    <span className="block truncate text-xs text-muted-foreground">{contact.address}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
