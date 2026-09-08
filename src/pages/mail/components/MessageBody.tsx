import { useEffect, useRef, useState } from 'react';
import { textToHtml } from '../utils';

interface MessageBodyProps {
    html: string | null;
    text: string | null;
    /** Dark mode needs the sender's HTML sitting on a light card, not inverted. */
    isDark: boolean;
    /**
     * Whether the quoted history in a reply is expanded. Scripts cannot run inside the
     * frame, so toggling re-renders the document with different CSS rather than
     * flipping a class from within it.
     */
    showQuoted?: boolean;
}

/** True when the body carries a quoted reply block worth collapsing behind a toggle. */
export function hasQuotedHistory(html: string | null): boolean {
    return Boolean(html && html.includes('ignite-quote'));
}

/**
 * Renders a sender's HTML inside a sandboxed iframe.
 *
 * The server already strips this markup down to an allowlist, but mail is the one
 * place where a single sanitizer bypass is worth an attacker's time, so the render
 * gets its own boundary:
 *
 *   - `sandbox` without `allow-scripts` and without `allow-same-origin` means script
 *     cannot run and, even if it somehow did, it would have no access to our origin,
 *     our localStorage, or the mail token;
 *   - a CSP meta tag inside the frame blocks script and framing outright and permits
 *     images only over https/data/blob;
 *   - `allow-popups-to-escape-sandbox` keeps normal links working, since a link
 *     opened from a sandboxed frame would otherwise inherit the sandbox.
 *
 * The frame is resized to its content so the message scrolls with the page rather
 * than inside a nested scrollbar, which is the detail that makes an embedded reader
 * feel native instead of like an iframe.
 */
export default function MessageBody({ html, text, isDark, showQuoted = false }: MessageBodyProps) {
    const frameRef = useRef<HTMLIFrameElement>(null);
    const [height, setHeight] = useState(120);

    const body = html || (text ? textToHtml(text) : '<p style="color:#70757a">This message has no content.</p>');

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;

        const frameDocument = `<!doctype html><html><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data: blob:; style-src 'unsafe-inline'; font-src https: data:; frame-src 'none'; script-src 'none'; form-action 'none'; base-uri 'none'">
<base target="_blank">
<style>
  html,body{margin:0;padding:0;background:#fff;color:#202124;}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;font-size:14px;line-height:1.55;padding:4px 2px 12px;word-break:break-word;overflow-wrap:anywhere;}
  img{max-width:100%;height:auto;}
  table{max-width:100%;}
  a{color:#0b57d0;}
  blockquote{margin:8px 0 8px 8px;padding-left:12px;border-left:2px solid #dadce0;color:#5f6368;}
  pre{white-space:pre-wrap;word-break:break-word;}
  /* The quoted history a reply carries is collapsed by default, the same way every
     mail client hides it, so the new text is what you actually read. */
  .ignite-quote{display:${showQuoted ? 'block' : 'none'};}
</style>
</head><body>${body}</body></html>`;

        // srcdoc rather than document.write: it keeps the frame opaque-origin under the
        // sandbox, which is the property the whole isolation rests on.
        frame.srcdoc = frameDocument;

        const measure = () => {
            try {
                const doc = frame.contentDocument;
                if (!doc?.body) return;
                setHeight(Math.min(Math.max(doc.body.scrollHeight + 16, 60), 20000));
            } catch {
                // A cross-origin frame cannot be measured; the default height stands.
            }
        };

        frame.addEventListener('load', measure);
        // Images and webfonts land after load and change the height, so re-measure a
        // few times rather than trusting the first reading.
        const timers = [200, 600, 1500].map((delay) => window.setTimeout(measure, delay));

        return () => {
            frame.removeEventListener('load', measure);
            timers.forEach(window.clearTimeout);
        };
    }, [body, showQuoted]);

    return (
        <div className={isDark ? 'overflow-hidden rounded-lg bg-white' : ''}>
            <iframe
                ref={frameRef}
                title="Message content"
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
                className="w-full border-0 bg-white"
                style={{ height }}
            />
        </div>
    );
}
