import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Flame, Link2, Loader2, Send, Share2, Upload, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { req } from '@/site/hackarena/api';

// Campus leader tasks. Two kinds:
//  - SELF: the leader does it and sends proof (a link and/or screenshot + notes).
//  - REFERRAL: other people complete it through the leader's referral link/form.
// Every verified submission adds that task's points to the leaderboard.

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:3001/api';

interface Progress { pending: number; verified: number; rejected: number; points: number }
interface Latest { id: string; status: 'PENDING' | 'VERIFIED' | 'REJECTED'; proofUrl: string | null; notes: string | null; screenshotUrl: string | null; createdAt: string }
interface MyTask {
    id: string; title: string; description: string; instructions: string | null; ctaUrl: string | null; ctaLabel: string | null;
    points: number; kind: 'REFERRAL' | 'SELF'; sampleImageUrl?: string | null; progress: Progress; latest: Latest | null;
}

const token = () => localStorage.getItem('ignite_token') || sessionStorage.getItem('ignite_token');

function ProofForm({ task, onDone }: { task: MyTask; onDone: () => void }) {
    const [proofUrl, setProofUrl] = useState('');
    const [notes, setNotes] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!proofUrl.trim() && !file) return setError('Add a link or a screenshot as proof.');
        setBusy(true);
        setError('');
        try {
            const fd = new FormData();
            if (proofUrl.trim()) fd.append('proofUrl', proofUrl.trim());
            if (notes.trim()) fd.append('notes', notes.trim());
            if (file) fd.append('screenshot', file);
            const t = token();
            const res = await fetch(`${API_BASE}/tasks/${task.id}/self`, { method: 'POST', headers: t ? { Authorization: `Bearer ${t}` } : {}, body: fd });
            const j = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(j.message || `Could not submit (${res.status})`);
            onDone();
        } catch (x) {
            setError(x instanceof Error ? x.message : 'Could not submit');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="mt-3 space-y-2.5 rounded-md border border-border/40 bg-background/50 p-3">
            {task.sampleImageUrl && (
                <a href={task.sampleImageUrl} target="_blank" rel="noopener noreferrer" className="block">
                    <span className="text-xs text-muted-foreground">Example of good proof:</span>
                    <img src={task.sampleImageUrl} alt={`Example proof for ${task.title}`} className="mt-1 max-h-40 w-auto rounded border border-border/40" />
                </a>
            )}
            <Input value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder="Proof link, e.g. your chapter page or a Drive folder" className="bg-secondary/50 border-border/50 h-9 text-sm" />
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={2000} placeholder="Anything we should know (optional)"
                className="w-full rounded-md bg-secondary/50 border border-border/50 px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50" />
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span className="truncate">{file ? file.name : 'Add a screenshot (PNG or JPG, optional)'}</span>
                <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <Button type="submit" size="sm" disabled={busy} className="gap-1.5 h-8">
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Send proof
            </Button>
        </form>
    );
}

export default function LeaderTasks({ referralLink, onShare }: { referralLink: string; onShare: () => void }) {
    const [tasks, setTasks] = useState<MyTask[] | null>(null);
    const [error, setError] = useState('');
    const [open, setOpen] = useState<string | null>(null);

    const load = () =>
        req<{ tasks: MyTask[] }>('/tasks/mine')
            .then((r) => { setTasks(r.tasks); setError(''); })
            .catch(async (e) => {
                // Before the task update is deployed, /tasks/mine doesn't exist: show the plain task list.
                if ((e as { status?: number }).status === 404) {
                    try {
                        const list = await req<Omit<MyTask, 'progress' | 'latest'>[]>('/tasks');
                        setTasks(list.map((t) => ({ ...t, kind: t.kind ?? 'REFERRAL', progress: { pending: 0, verified: 0, rejected: 0, points: 0 }, latest: null })));
                        return;
                    } catch { /* fall through */ }
                }
                setError(e instanceof Error ? e.message : 'Could not load tasks');
            });
    useEffect(() => { load(); }, []);

    if (error) return <p className="text-sm text-muted-foreground">Tasks couldn&apos;t load right now. {error}</p>;
    if (!tasks) return <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading your tasks…</p>;

    const self = tasks.filter((t) => t.kind === 'SELF');
    const referral = tasks.filter((t) => t.kind !== 'SELF');
    const earned = tasks.reduce((n, t) => n + t.progress.points, 0);

    const status = (t: MyTask) => {
        const l = t.latest;
        if (!l) return null;
        if (l.status === 'VERIFIED') return <span className="inline-flex items-center gap-1 text-xs text-green-400"><CheckCircle2 className="w-3.5 h-3.5" /> Done · +{t.progress.points} pts</span>;
        if (l.status === 'PENDING') return <span className="inline-flex items-center gap-1 text-xs text-orange-400"><Clock className="w-3.5 h-3.5" /> Proof sent, in review</span>;
        return <span className="inline-flex items-center gap-1 text-xs text-destructive"><XCircle className="w-3.5 h-3.5" /> Not accepted, send new proof</span>;
    };

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0"><Flame className="w-4 h-4 text-primary" /></div>
                <div className="min-w-0">
                    <p className="font-semibold text-foreground text-sm">Your tasks · {earned} pts earned</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Do the first set yourself and send proof. For the second set, share your link so others complete them for you.</p>
                </div>
            </div>

            {self.length > 0 && (
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Do it yourself</p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                        {self.map((t) => {
                            const canSend = !t.latest || t.latest.status === 'REJECTED';
                            return (
                                <div key={t.id} className="rounded-md border border-border/40 bg-background/40 px-3.5 py-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="text-sm font-medium text-foreground">{t.title}</p>
                                        <span className="text-xs font-semibold text-primary whitespace-nowrap">{t.points} pts</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>
                                    {t.instructions && <p className="text-xs text-foreground/70 mt-1.5 whitespace-pre-wrap">{t.instructions}</p>}
                                    {t.ctaUrl && <a href={t.ctaUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1.5"><Link2 className="w-3 h-3" />{t.ctaLabel || 'Open link'}</a>}
                                    <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                                        {status(t)}
                                        {canSend && open !== t.id && (
                                            <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 border-border/50" onClick={() => setOpen(t.id)}><Send className="w-3 h-3" /> Send proof</Button>
                                        )}
                                    </div>
                                    {open === t.id && <ProofForm task={t} onDone={() => { setOpen(null); load(); }} />}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {referral.length > 0 && (
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Get others to do it</p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                        {referral.map((t) => (
                            <div key={t.id} className="rounded-md border border-border/40 bg-background/40 px-3.5 py-3">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-medium text-foreground">{t.title}</p>
                                    <span className="text-xs font-semibold text-primary whitespace-nowrap">{t.points} pts each</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>
                                <p className="text-xs text-muted-foreground mt-2">
                                    <span className="text-green-400">{t.progress.verified} verified</span> · {t.progress.pending} in review · {t.progress.points} pts
                                </p>
                            </div>
                        ))}
                    </div>
                    {referralLink && (
                        <Button size="sm" variant="outline" className="mt-2.5 h-8 text-xs gap-1.5 border-border/50" onClick={onShare}>
                            <Share2 className="w-3.5 h-3.5" /> Copy your task link
                        </Button>
                    )}
                </div>
            )}

            {tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks yet. New ones will appear here.</p>}
        </div>
    );
}
