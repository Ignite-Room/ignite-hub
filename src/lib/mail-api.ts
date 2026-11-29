import { ApiError } from './api';

/**
 * Client for the Ignite Mail API.
 *
 * Every call carries two credentials: the ordinary site JWT and a step-up mail token.
 * The mail token lives in sessionStorage only — it must die when the tab closes, and
 * it must never be a cookie that rides along on cross-site requests.
 */

const API_BASE = (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.trim() !== '')
    ? import.meta.env.VITE_API_URL
    : 'http://localhost:3001/api';

const MAIL_TOKEN_KEY = 'ignite_mail_token';
const MAIL_EXPIRY_KEY = 'ignite_mail_token_expiry';

export function getMailToken(): string | null {
    const token = sessionStorage.getItem(MAIL_TOKEN_KEY);
    const expiry = sessionStorage.getItem(MAIL_EXPIRY_KEY);
    // Expiring client-side too means the lock screen appears on schedule instead of on
    // the next failed request.
    if (token && expiry && new Date(expiry).getTime() <= Date.now()) {
        clearMailToken();
        return null;
    }
    return token;
}

export function setMailToken(token: string, expiresAt: string) {
    sessionStorage.setItem(MAIL_TOKEN_KEY, token);
    sessionStorage.setItem(MAIL_EXPIRY_KEY, expiresAt);
}

export function clearMailToken() {
    sessionStorage.removeItem(MAIL_TOKEN_KEY);
    sessionStorage.removeItem(MAIL_EXPIRY_KEY);
}

/** Thrown when the server says mail is locked, so the UI can drop straight to the lock screen. */
export class MailLockedError extends Error {
    code: string;
    constructor(message: string, code: string) {
        super(message);
        this.code = code;
    }
}

const LOCK_CODES = new Set(['MAIL_LOCKED', 'MAIL_EXPIRED', 'MAIL_IDLE', 'MAIL_REVOKED']);

function headers(extra?: Record<string, string>): Record<string, string> {
    const siteToken = localStorage.getItem('ignite_token') || sessionStorage.getItem('ignite_token');
    const mailToken = getMailToken();
    return {
        ...(siteToken ? { Authorization: `Bearer ${siteToken}` } : {}),
        ...(mailToken ? { 'X-Mail-Token': mailToken } : {}),
        ...extra,
    };
}

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API_BASE}/mail${path}`, {
        ...opts,
        headers: headers({ 'Content-Type': 'application/json', ...(opts.headers as Record<string, string>) }),
    });

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const message = body.message || body.error || `Request failed (${res.status})`;
        if (res.status === 401 && LOCK_CODES.has(body.code)) {
            clearMailToken();
            throw new MailLockedError(message, body.code);
        }
        throw new ApiError(message, res.status);
    }

    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
}

// ── Types ─────────────────────────────────────────────────────────────────

export interface MailAddress { name: string | null; address: string }

export type MailFolder = 'INBOX' | 'SENT' | 'DRAFTS' | 'ARCHIVE' | 'SPAM' | 'TRASH';
export type MailView = MailFolder | 'STARRED' | 'SNOOZED' | 'SCHEDULED' | 'MENTIONS';

export interface MailThread {
    id: string;
    subject: string;
    snippet: string;
    participants: MailAddress[];
    folder: MailFolder;
    isStarred: boolean;
    isImportant: boolean;
    hasAttachments: boolean;
    messageCount: number;
    unreadCount: number;
    snoozedUntil: string | null;
    lastMessageAt: string;
    labelIds: string[];
}

export interface MailAttachment {
    id: string;
    filename: string;
    contentType: string;
    sizeBytes: number;
    isInline: boolean;
}

export interface MailMessage {
    id: string;
    threadId: string;
    direction: 'INBOUND' | 'OUTBOUND';
    status: 'RECEIVED' | 'DRAFT' | 'QUEUED' | 'SENT' | 'FAILED';
    from: MailAddress;
    replyTo: string | null;
    to: MailAddress[];
    cc: MailAddress[];
    bcc: MailAddress[];
    subject: string;
    htmlBody: string | null;
    textBody: string | null;
    snippet: string;
    isRead: boolean;
    isDraft: boolean;
    spamScore: number;
    authentication: { spf: string | null; dkim: string | null; dmarc: string | null };
    deliveryError: string | null;
    scheduledAt: string | null;
    hasBlockedImages: boolean;
    attachments: MailAttachment[];
    date: string;
}

export interface MailLabel { id: string; name: string; color: string }

export type MailTheme = 'SYSTEM' | 'LIGHT' | 'DARK';
export type MailDensity = 'COMFORTABLE' | 'COZY' | 'COMPACT';
export type MailReadingPane = 'RIGHT' | 'BOTTOM' | 'OFF';

export interface MailboxSummary {
    id: string;
    address: string;
    displayName: string;
    isShared: boolean;
    isOwner?: boolean;
    avatarUrl?: string | null;
}

export interface MailboxDetail extends MailboxSummary {
    signatureHtml: string | null;
    loadRemoteImages: boolean;

    // Appearance and behaviour, stored server-side so they follow the mailbox
    // across devices rather than living in one browser.
    theme: MailTheme;
    density: MailDensity;
    readingPane: MailReadingPane;
    conversationView: boolean;
    showSnippets: boolean;
    undoSendSeconds: number;
    sendAndArchive: boolean;
    avatarUrl: string | null;

    autoReplyOn: boolean;
    autoReplySubject: string | null;
    autoReplyBody: string | null;
    autoReplyStart: string | null;
    autoReplyUntil: string | null;
    usedBytes: number;
    quotaBytes: number;

    presence: MailPresence;
    presenceMessage: string | null;
    presenceUntil: string | null;
    jobTitle: string | null;
    department: string | null;
}

export type MailPresence = 'ONLINE' | 'AWAY' | 'BUSY' | 'OUT_OF_OFFICE' | 'OFFLINE';

export interface MailSignature {
    id: string;
    name: string;
    html: string;
    isDefault: boolean;
    isReplyDefault: boolean;
}

export interface MailPerson {
    id: string;
    address: string;
    displayName: string;
    avatarUrl: string | null;
    jobTitle: string | null;
    department: string | null;
    presence: MailPresence;
    presenceMessage?: string | null;
}

export interface MailMention {
    id: string;
    isRead: boolean;
    createdAt: string;
    messageId: string;
    threadId: string;
    subject: string;
    snippet: string;
    from: MailAddress;
}

export interface MailGroupMember {
    id: string;
    address: string;
    role: 'MEMBER' | 'MANAGER';
    isInternal: boolean;
    displayName: string | null;
    avatarUrl: string | null;
}

export interface MailGroup {
    id: string;
    address: string;
    name: string;
    description: string | null;
    postPolicy: 'ANYONE' | 'DOMAIN' | 'MEMBERS';
    subjectTag: string | null;
    memberCount: number;
    canManage: boolean;
    isMember: boolean;
    members: MailGroupMember[];
}

export type FolderCounts = Record<string, { total: number; unread: number }>;

export interface MailBootstrap {
    mailbox: MailboxDetail;
    level: 'READ_ONLY' | 'READ_WRITE' | 'SEND_AS';
    labels: MailLabel[];
    counts: FolderCounts;
    mailboxes: MailboxSummary[];
}

export interface MailStatus {
    hasMailbox: boolean;
    totpEnabled: boolean;
    requires2fa: boolean;
    mailboxes: MailboxSummary[];
}

export type ThreadAction =
    | 'read' | 'unread' | 'star' | 'unstar' | 'important' | 'unimportant'
    | 'archive' | 'trash' | 'restore' | 'spam' | 'not_spam' | 'delete_forever'
    | 'snooze' | 'unsnooze' | 'add_label' | 'remove_label' | 'move';

// ── API surface ───────────────────────────────────────────────────────────

export const mailApi = {
    // Session
    getStatus: () => request<MailStatus>('/status'),

    /** The lock screen sends whichever factor the account has — never both. */
    unlock: (payload: { code?: string; password?: string; mailboxId?: string }) =>
        request<{ token: string; expiresAt: string; mailbox: MailboxSummary }>('/session', {
            method: 'POST',
            body: JSON.stringify(payload),
        }),

    checkSession: () => request<{ mailbox: MailboxSummary; level: string; expiresAt: string | null }>('/session'),

    lock: () => request<{ ok: boolean }>('/session', { method: 'DELETE' }),

    listSessions: () => request<{
        sessions: { id: string; address: string; ip: string | null; issuedAt: string; lastSeenAt: string; expiresAt: string; isCurrent: boolean }[];
    }>('/sessions'),

    revokeOtherSessions: () => request<{ ok: boolean; revoked: number }>('/sessions', { method: 'DELETE' }),

    switchMailbox: (mailboxId: string) =>
        request<{ token: string; expiresAt: string; mailbox: MailboxSummary }>('/session/switch', {
            method: 'POST',
            body: JSON.stringify({ mailboxId }),
        }),

    // Reading
    bootstrap: () => request<MailBootstrap>('/bootstrap'),
    counts: () => request<{ counts: FolderCounts }>('/counts'),

    listThreads: (params: { folder?: MailView; labelId?: string; q?: string; cursor?: string; limit?: number }) => {
        const search = new URLSearchParams();
        if (params.folder) search.set('folder', params.folder);
        if (params.labelId) search.set('labelId', params.labelId);
        if (params.q) search.set('q', params.q);
        if (params.cursor) search.set('cursor', params.cursor);
        if (params.limit) search.set('limit', String(params.limit));
        return request<{ threads: MailThread[]; nextCursor: string | null }>(`/threads?${search}`);
    },

    getThread: (id: string) => request<{ thread: MailThread; messages: MailMessage[] }>(`/threads/${id}`),

    markThreadRead: (id: string) => request<{ ok: boolean }>(`/threads/${id}/read`, { method: 'POST' }),

    act: (payload: {
        threadIds: string[]; action: ThreadAction;
        labelId?: string; folder?: 'INBOX' | 'ARCHIVE' | 'SPAM' | 'TRASH'; snoozeUntil?: string;
    }) => request<{ ok: boolean; affected: number }>('/threads/actions', {
        method: 'POST',
        body: JSON.stringify(payload),
    }),

    showImages: (messageId: string) =>
        request<{ message: MailMessage }>(`/messages/${messageId}/images`, { method: 'POST' }),

    attachmentUrl: (attachmentId: string, inline = false) =>
        request<{ url: string; filename: string; contentType: string }>(
            `/attachments/${attachmentId}${inline ? '?inline=1' : ''}`,
        ),

    rawUrl: (messageId: string) => request<{ url: string }>(`/messages/${messageId}/raw`),

    // Composing
    createDraft: (payload: {
        to?: MailAddress[]; cc?: MailAddress[]; bcc?: MailAddress[];
        subject?: string; htmlBody?: string; inReplyToMessageId?: string | null;
    }) => request<{ draft: MailMessage; threadId: string; inReplyToMessageId: string | null }>('/drafts', {
        method: 'POST',
        body: JSON.stringify(payload),
    }),

    saveDraft: (id: string, payload: {
        to?: MailAddress[]; cc?: MailAddress[]; bcc?: MailAddress[]; subject?: string; htmlBody?: string;
    }) => request<{ draft: MailMessage }>(`/drafts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

    discardDraft: (id: string) => request<{ ok: boolean }>(`/drafts/${id}`, { method: 'DELETE' }),

    sendDraft: (id: string, allowEmptySubject = false, sendAt?: string) =>
        request<{ ok: boolean; messageId: string; threadId: string; undoWindowMs: number; scheduledAt: string | null }>(`/drafts/${id}/send`, {
            method: 'POST',
            body: JSON.stringify({ allowEmptySubject, sendAt }),
        }),

    undoSend: (messageId: string) => request<{ ok: boolean }>(`/messages/${messageId}/undo-send`, { method: 'POST' }),

    retrySend: (messageId: string) => request<{ ok: boolean }>(`/messages/${messageId}/retry`, { method: 'POST' }),

    /** Multipart, so it bypasses the JSON request helper and sets no Content-Type. */
    async uploadAttachment(draftId: string, file: File): Promise<{ attachment: MailAttachment }> {
        const form = new FormData();
        form.append('file', file);
        const res = await fetch(`${API_BASE}/mail/drafts/${draftId}/attachments`, {
            method: 'POST',
            headers: headers(),
            body: form,
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new ApiError(body.message || 'Could not attach that file', res.status);
        }
        return res.json();
    },

    removeAttachment: (draftId: string, attachmentId: string) =>
        request<{ ok: boolean }>(`/drafts/${draftId}/attachments/${attachmentId}`, { method: 'DELETE' }),

    // Settings
    listLabels: () => request<{ labels: MailLabel[] }>('/labels'),
    createLabel: (name: string, color: string) =>
        request<{ label: MailLabel }>('/labels', { method: 'POST', body: JSON.stringify({ name, color }) }),
    updateLabel: (id: string, payload: { name?: string; color?: string }) =>
        request<{ ok: boolean }>(`/labels/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    deleteLabel: (id: string) => request<{ ok: boolean }>(`/labels/${id}`, { method: 'DELETE' }),

    listRules: () => request<{ rules: MailRule[] }>('/rules'),
    createRule: (rule: MailRuleInput) => request<{ rule: MailRule }>('/rules', { method: 'POST', body: JSON.stringify(rule) }),
    updateRule: (id: string, rule: Partial<MailRuleInput>) =>
        request<{ ok: boolean }>(`/rules/${id}`, { method: 'PATCH', body: JSON.stringify(rule) }),
    deleteRule: (id: string) => request<{ ok: boolean }>(`/rules/${id}`, { method: 'DELETE' }),

    listBlocks: () => request<{ blocks: { id: string; pattern: string; createdAt: string }[] }>('/blocks'),
    createBlock: (pattern: string) =>
        request<{ block: { id: string; pattern: string; createdAt: string } }>('/blocks', {
            method: 'POST', body: JSON.stringify({ pattern }),
        }),
    deleteBlock: (id: string) => request<{ ok: boolean }>(`/blocks/${id}`, { method: 'DELETE' }),

    searchContacts: (q: string) => request<{ contacts: MailAddress[] }>(`/contacts?q=${encodeURIComponent(q)}`),

    updateSettings: (payload: {
        displayName?: string; signatureHtml?: string | null; loadRemoteImages?: boolean;
        theme?: MailTheme; density?: MailDensity; readingPane?: MailReadingPane;
        conversationView?: boolean; showSnippets?: boolean; undoSendSeconds?: number;
        sendAndArchive?: boolean;
        autoReplyOn?: boolean; autoReplySubject?: string | null; autoReplyBody?: string | null;
        autoReplyStart?: string | null; autoReplyUntil?: string | null;
    }) => request<{ mailbox: MailboxDetail }>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

    /** Multipart, so it bypasses the JSON helper and lets the browser set the boundary. */
    async uploadAvatar(file: File): Promise<{ mailbox: MailboxDetail }> {
        const form = new FormData();
        form.append('avatar', file);
        const res = await fetch(`${API_BASE}/mail/avatar`, { method: 'POST', headers: headers(), body: form });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new ApiError(body.message || 'Could not save that picture', res.status);
        }
        return res.json();
    },

    removeAvatar: () => request<{ mailbox: MailboxDetail }>('/avatar', { method: 'DELETE' }),

    // ── Groups (distribution lists) ──────────────────────────────────────
    listGroups: () => request<{ domain: string; canCreate: boolean; groups: MailGroup[] }>('/groups'),

    createGroup: (payload: {
        localPart: string; name: string; description?: string | null;
        postPolicy?: 'ANYONE' | 'DOMAIN' | 'MEMBERS'; subjectTag?: string | null;
        members?: { address: string; role?: 'MEMBER' | 'MANAGER' }[];
    }) => request<{ group: { id: string; address: string; name: string } }>('/groups', {
        method: 'POST', body: JSON.stringify(payload),
    }),

    updateGroup: (id: string, payload: {
        name?: string; description?: string | null;
        postPolicy?: 'ANYONE' | 'DOMAIN' | 'MEMBERS'; subjectTag?: string | null;
    }) => request<{ group: unknown }>(`/groups/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

    deleteGroup: (id: string) => request<{ ok: boolean }>(`/groups/${id}`, { method: 'DELETE' }),

    addGroupMember: (id: string, address: string, role: 'MEMBER' | 'MANAGER' = 'MEMBER') =>
        request<{ member: MailGroupMember }>(`/groups/${id}/members`, {
            method: 'POST', body: JSON.stringify({ address, role }),
        }),

    removeGroupMember: (id: string, memberId: string) =>
        request<{ ok: boolean }>(`/groups/${id}/members/${memberId}`, { method: 'DELETE' }),

    // ── Signatures ───────────────────────────────────────────────────────
    listSignatures: () => request<{ signatures: MailSignature[] }>('/signatures'),

    createSignature: (payload: { name: string; html: string; isDefault?: boolean; isReplyDefault?: boolean }) =>
        request<{ signature: MailSignature }>('/signatures', { method: 'POST', body: JSON.stringify(payload) }),

    updateSignature: (id: string, payload: Partial<{ name: string; html: string; isDefault: boolean; isReplyDefault: boolean }>) =>
        request<{ signature: MailSignature }>(`/signatures/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

    deleteSignature: (id: string) => request<{ ok: boolean }>(`/signatures/${id}`, { method: 'DELETE' }),

    // ── Presence ─────────────────────────────────────────────────────────
    setPresence: (payload: { presence: MailPresence; message?: string | null; until?: string | null }) =>
        request<{ presence: MailPresence; message: string | null; until: string | null }>('/presence', {
            method: 'PUT', body: JSON.stringify(payload),
        }),

    getPresence: (addresses: string[]) =>
        request<{ presence: Record<string, { presence: MailPresence; message: string | null; displayName: string; avatarUrl: string | null; jobTitle: string | null }> }>(
            `/presence?addresses=${encodeURIComponent(addresses.join(','))}`),

    // ── Mentions and the internal directory ──────────────────────────────
    listMentions: () => request<{ mentions: MailMention[]; unread: number }>('/mentions'),

    markMentionsRead: (ids?: string[]) =>
        request<{ ok: boolean }>('/mentions/read', { method: 'POST', body: JSON.stringify({ ids }) }),

    directory: (q: string) =>
        request<{ people: MailPerson[] }>(`/directory?q=${encodeURIComponent(q)}`),

    // ── Writing help (only present when the server has a key configured) ──
    assistStatus: () => request<{ available: boolean; model: string | null }>('/assist/status'),

    complete: (payload: { text: string; subject?: string }) =>
        request<{ suggestion: string | null }>('/assist/complete', { method: 'POST', body: JSON.stringify(payload) }),

    proofread: (text: string) =>
        request<{ corrected: string; changed: boolean }>('/assist/proofread', {
            method: 'POST', body: JSON.stringify({ text }),
        }),
};

// ── Sign-in ───────────────────────────────────────────────────────────────
// These four are the only mail calls made without a token, so they bypass the
// authenticated request helper entirely.

export interface MailSignInSession {
    status: 'ok';
    token: string;
    mailToken: string;
    expiresAt: string;
    user: { id: string; name: string; email: string; role: string; totpEnabled: boolean };
    mailbox: MailboxSummary;
    mailboxes: MailboxSummary[];
}

export type MailSignInResult =
    | MailSignInSession
    | { status: 'totp_required'; challenge: string; email: string }
    | { status: 'password_change_required'; challenge: string; email: string };

async function publicRequest<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}/mail${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!res.ok) {
        const parsed = await res.json().catch(() => ({}));
        throw new ApiError(parsed.message || parsed.error || `Request failed (${res.status})`, res.status);
    }
    return res.json() as Promise<T>;
}

export const mailAuth = {
    signIn: (email: string, password: string) =>
        publicRequest<MailSignInResult>('/auth/login', { email, password }),

    verifyTotp: (challenge: string, code: string) =>
        publicRequest<MailSignInResult>('/auth/totp', { challenge, code }),

    setPassword: (challenge: string, newPassword: string) =>
        publicRequest<MailSignInResult>('/auth/set-password', { challenge, newPassword }),
};

export interface MailRuleCondition {
    field: 'from' | 'to' | 'subject' | 'body' | 'has_attachment';
    op: 'contains' | 'not_contains' | 'equals' | 'starts_with' | 'ends_with' | 'is_true';
    value: string;
}

export type MailRuleAction =
    | { type: 'move'; folder: 'INBOX' | 'ARCHIVE' | 'SPAM' | 'TRASH' }
    | { type: 'label'; labelId: string }
    | { type: 'star' }
    | { type: 'mark_read' }
    | { type: 'mark_important' };

export interface MailRuleInput {
    name: string;
    enabled: boolean;
    conditions: MailRuleCondition[];
    actions: MailRuleAction[];
}

export interface MailRule extends MailRuleInput {
    id: string;
    sortOrder: number;
    createdAt: string;
}

// ── Admin (mailbox provisioning) ──────────────────────────────────────────

export interface AdminMailbox {
    id: string;
    address: string;
    displayName: string;
    isShared: boolean;
    status: 'ACTIVE' | 'SUSPENDED';
    owner: { id: string; name: string; email: string; totpEnabled: boolean } | null;
    aliases: { id: string; address: string }[];
    access: { userId: string; level: string; user: { id: string; name: string; email: string } }[];
    messageCount: number;
    usedBytes: number;
    quotaBytes: number;
    createdAt: string;
}

async function adminRequest<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API_BASE}/admin/mailboxes${path}`, {
        ...opts,
        headers: headers({ 'Content-Type': 'application/json', ...(opts.headers as Record<string, string>) }),
    });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(body.message || `Request failed (${res.status})`, res.status);
    }
    return res.json() as Promise<T>;
}

export const mailAdminApi = {
    list: () => adminRequest<{ domain: string; mailboxes: AdminMailbox[] }>(''),

    searchUsers: (q: string) => adminRequest<{
        users: { id: string; name: string; email: string; totpEnabled: boolean; mailbox: { address: string } | null }[];
    }>(`/users?q=${encodeURIComponent(q)}`),

    create: (payload: {
        localPart: string; displayName: string; userId?: string; isShared?: boolean; quotaGb?: number; totpCode: string;
    }) => adminRequest<{ mailbox: { id: string; address: string; displayName: string } }>('', {
        method: 'POST', body: JSON.stringify(payload),
    }),

    createStaff: (payload: {
        name: string; loginEmail: string; phone?: string;
        localPart: string; displayName: string; quotaGb?: number; totpCode: string;
    }) => adminRequest<{
        mailbox: { id: string; address: string; displayName: string };
        account: { id: string; name: string; loginEmail: string };
        temporaryPassword: string;
    }>('/staff', { method: 'POST', body: JSON.stringify(payload) }),

    update: (id: string, payload: { displayName?: string; quotaGb?: number; status?: 'ACTIVE' | 'SUSPENDED'; totpCode: string }) =>
        adminRequest<{ mailbox: { id: string; address: string; status: string } }>(`/${id}`, {
            method: 'PATCH', body: JSON.stringify(payload),
        }),

    remove: (id: string, confirmAddress: string, totpCode: string) =>
        adminRequest<{ ok: boolean }>(`/${id}`, {
            method: 'DELETE', body: JSON.stringify({ confirmAddress, totpCode }),
        }),

    addAlias: (id: string, localPart: string, totpCode: string) =>
        adminRequest<{ alias: { id: string; address: string } }>(`/${id}/aliases`, {
            method: 'POST', body: JSON.stringify({ localPart, totpCode }),
        }),

    removeAlias: (id: string, aliasId: string, totpCode: string) =>
        adminRequest<{ ok: boolean }>(`/${id}/aliases/${aliasId}`, {
            method: 'DELETE', body: JSON.stringify({ totpCode }),
        }),

    grantAccess: (id: string, userId: string, level: string, totpCode: string) =>
        adminRequest<{ access: unknown }>(`/${id}/access`, {
            method: 'POST', body: JSON.stringify({ userId, level, totpCode }),
        }),

    revokeAccess: (id: string, userId: string, totpCode: string) =>
        adminRequest<{ ok: boolean }>(`/${id}/access/${userId}`, {
            method: 'DELETE', body: JSON.stringify({ totpCode }),
        }),

    audit: (mailboxId?: string) => adminRequest<{
        logs: { id: string; action: string; actorEmail: string | null; targetAddress: string | null; ip: string | null; meta: unknown; createdAt: string }[];
    }>(`/audit${mailboxId ? `?mailboxId=${mailboxId}` : ''}`),
};

// ---- Admin console -------------------------------------------------------
// Every write re-proves a live credential. Which one depends on the admin: an
// authenticator code where one is enrolled, the account password otherwise. The
// server decides which it will accept, so this type carries both and sends what
// the prompt collected.

export interface StepUp {
    totpCode?: string;
    password?: string;
}

export interface MailAdminStats {
    mailboxes: { active: number; suspended: number; shared: number; groups: number };
    messages: {
        total: number; receivedToday: number; sentToday: number;
        receivedThisWeek: number; spamThisWeek: number; failedThisWeek: number;
    };
    storage: { usedBytes: number; quotaBytes: number };
    activeSessions: number;
}

export interface MailboxDetailAdmin {
    mailbox: {
        id: string; address: string; displayName: string; isShared: boolean; status: string;
        avatarUrl: string | null; jobTitle: string | null; department: string | null;
        presence: MailPresence; presenceMessage: string | null;
        quotaBytes: number; usedBytes: number; createdAt: string;
        manager: { id: string; address: string; displayName: string } | null;
        reports: { id: string; address: string; displayName: string; jobTitle: string | null }[];
    };
    account: {
        id: string; name: string; email: string; role: string;
        totpEnabled: boolean; mustChangePassword: boolean; createdAt: string;
    } | null;
    aliases: { id: string; address: string }[];
    access: { userId: string; name: string; email: string; level: string }[];
    groups: { id: string; address: string; name: string; role: string }[];
    counts: {
        threads: number; messages: number; signatures: number;
        receivedToday: number; sentToday: number;
    };
    lastActivityAt: string | null;
    sessions: { id: string; ip: string | null; userAgent: string | null; lastSeenAt: string; expiresAt: string }[];
}

export interface HierarchyNode {
    id: string; address: string; displayName: string; avatarUrl: string | null;
    jobTitle: string | null; department: string | null;
    managerMailboxId: string | null; presence: MailPresence;
}

export interface BulkRow {
    name: string; localPart: string; loginEmail: string;
    displayName?: string; jobTitle?: string; department?: string; quotaGb?: number;
}

export interface BulkResult {
    committed: boolean;
    created: number;
    failed: number;
    results: {
        localPart: string; address: string; status: 'ok' | 'skipped' | 'error';
        message?: string; loginEmail?: string; temporaryPassword?: string;
    }[];
}

export const mailConsoleApi = {
    stats: () => adminRequest<MailAdminStats>('/stats'),

    detail: (id: string) => adminRequest<MailboxDetailAdmin>(`/${id}/detail`),

    hierarchy: () => adminRequest<{ mailboxes: HierarchyNode[] }>('/org/hierarchy'),

    setQuota: (id: string, quotaGb: number, stepUp: StepUp) =>
        adminRequest<{ ok: boolean; quotaBytes: number }>(`/${id}/quota`, {
            method: 'PATCH', body: JSON.stringify({ quotaGb, ...stepUp }),
        }),

    recalculateUsage: (id: string, stepUp: StepUp) =>
        adminRequest<{ ok: boolean; usedBytes: number }>(`/${id}/recalculate-usage`, {
            method: 'POST', body: JSON.stringify(stepUp),
        }),

    setOrg: (id: string, payload: {
        jobTitle?: string | null; department?: string | null; managerMailboxId?: string | null;
    }, stepUp: StepUp) =>
        adminRequest<{ ok: boolean }>(`/${id}/org`, {
            method: 'PATCH', body: JSON.stringify({ ...payload, ...stepUp }),
        }),

    resetPassword: (id: string, stepUp: StepUp) =>
        adminRequest<{ ok: boolean; loginEmail: string; temporaryPassword: string; revokedSessions: number }>(
            `/${id}/reset-password`, { method: 'POST', body: JSON.stringify(stepUp) }),

    bulk: (rows: BulkRow[], commit: boolean, stepUp: StepUp) =>
        adminRequest<BulkResult>('/bulk', {
            method: 'POST', body: JSON.stringify({ rows, commit, ...stepUp }),
        }),
};
