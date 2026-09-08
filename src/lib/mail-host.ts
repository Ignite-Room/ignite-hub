/**
 * Ignite Mail is served from its own hostname rather than a path on the main site.
 *
 * Keeping it on `mail.igniteroom.in` separates staff mail from the public site and the
 * ambassador dashboard, and it has a real security benefit: a different origin means the
 * mail session token in sessionStorage is unreachable from any script running on
 * igniteroom.in, and vice versa.
 *
 * Both hostnames are served by the same Vercel project and the same bundle — the router
 * simply picks a different route table depending on where it is running.
 *
 * To work on the mail app locally, put this in ignite-hub/.env.local:
 *     VITE_MAIL_HOST=localhost
 */

export const MAIL_HOST = (import.meta.env.VITE_MAIL_HOST || 'mail.igniteroom.in').toLowerCase();

/** True when the current page is being served from the mail hostname. */
export function isMailHost(hostname: string = window.location.hostname): boolean {
    return hostname.toLowerCase() === MAIL_HOST;
}

/** Absolute URL into the mail app, for links that cross from the main site. */
export function mailAppUrl(path = '/'): string {
    // Local development runs the mail app on the same dev server, so an https:// link
    // would break out of it.
    if (MAIL_HOST === 'localhost' || MAIL_HOST === '127.0.0.1') {
        return `${window.location.origin}${path}`;
    }
    return `https://${MAIL_HOST}${path}`;
}
