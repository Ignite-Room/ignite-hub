import { MailAddress } from '@/lib/mail-api';

/** Gmail-style relative date: time today, "12 Mar" this year, "12/03/24" beyond. */
export function formatListDate(iso: string): string {
    const date = new Date(iso);
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();

    if (sameDay) {
        return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    }
    if (date.getFullYear() === now.getFullYear()) {
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    }
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

/** The full stamp shown inside an open message. */
export function formatFullDate(iso: string): string {
    return new Date(iso).toLocaleString('en-IN', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
        hour: 'numeric', minute: '2-digit',
    });
}

export function displayName(address: MailAddress): string {
    return address.name || address.address.split('@')[0];
}

/** Condenses a thread's participants the way a mail client does: "Ana, Ben, me (3)". */
export function summarizeParticipants(participants: MailAddress[], selfAddress: string, count: number): string {
    if (participants.length === 0) return '(unknown)';
    const names = participants.map((p) => (p.address === selfAddress ? 'me' : displayName(p)));
    const unique = [...new Set(names)];
    const shown = unique.length > 3 ? [unique[0], '…', unique[unique.length - 1]] : unique;
    return count > 1 ? `${shown.join(', ')} (${count})` : shown.join(', ');
}

export function initials(address: MailAddress): string {
    const source = address.name?.trim() || address.address;
    const parts = source.split(/[\s.@_-]+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * A stable colour per sender. Hue is derived from the address so the same person is
 * always the same colour, which is what makes an avatar column scannable.
 */
export function avatarColor(address: string): string {
    let hash = 0;
    for (let i = 0; i < address.length; i++) {
        hash = (hash * 31 + address.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360} 62% 45%)`;
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/** Snooze presets, resolved at click time so "tomorrow" always means tomorrow. */
export function snoozeOptions(): { label: string; hint: string; at: Date }[] {
    const now = new Date();

    const laterToday = new Date(now);
    laterToday.setHours(now.getHours() + 3, 0, 0, 0);

    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);

    const weekend = new Date(now);
    // 6 = Saturday. If it is already the weekend, this rolls to the next one.
    weekend.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7 || 7));
    weekend.setHours(8, 0, 0, 0);

    const nextWeek = new Date(now);
    nextWeek.setDate(now.getDate() + ((1 - now.getDay() + 7) % 7 || 7));
    nextWeek.setHours(8, 0, 0, 0);

    const format = (d: Date) => d.toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

    return [
        { label: 'Later today', hint: format(laterToday), at: laterToday },
        { label: 'Tomorrow', hint: format(tomorrow), at: tomorrow },
        { label: 'This weekend', hint: format(weekend), at: weekend },
        { label: 'Next week', hint: format(nextWeek), at: nextWeek },
    ];
}

export const FOLDER_LABELS: Record<string, string> = {
    INBOX: 'Inbox',
    STARRED: 'Starred',
    SNOOZED: 'Snoozed',
    MENTIONS: 'Mentions',
    SCHEDULED: 'Scheduled',
    SENT: 'Sent',
    DRAFTS: 'Drafts',
    ARCHIVE: 'Archive',
    SPAM: 'Spam',
    TRASH: 'Trash',
};

/** Turns a plain-text body into escaped HTML with clickable links, for text-only mail. */
export function textToHtml(text: string): string {
    const escaped = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const linked = escaped.replace(
        /(https?:\/\/[^\s<]+)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer nofollow">$1</a>',
    );
    return `<div style="white-space:pre-wrap;font-family:inherit;">${linked}</div>`;
}
