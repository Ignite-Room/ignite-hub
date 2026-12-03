import { FormEvent, ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, CalendarDays, Check, CheckCircle2, ClipboardList, GraduationCap, Loader2, Lock, UserRound } from 'lucide-react';
import { track } from '@vercel/analytics';
import { useSEO } from '@/hooks/use-seo';
import { useAuth } from '@/lib/auth-context';
import { HAError, myRound } from '@/site/hackarena/api';
import HALayout from '../components/HALayout';
import { useHAData } from '../api';
import { Countdown, GhostButton, GridGlow, PrimaryButton } from '../components/bits';
import { Choice, Consent, EMAIL_RE, PHONE_RE, SelectField, TextField, normPhone } from '../components/fields';
import { HA, HA_BASE, HA_DATES, HA_ROUND_DATE_MAX, HA_ROUND_DATE_MIN, getPhase, isPreviewMode } from '../config';
import { INDIAN_STATES } from '../content';

// Anyone signed in can apply (dean, faculty or student). The application goes to the
// Ignite Room backend; the applicant then tracks it from their dashboard.

const MY_ROUND_PATH = '/app/hackarena';
const ROLES = ['Dean', 'HOD', 'Faculty Coordinator', 'Faculty', 'Student'];

const initial = {
  applicantRole: '', applicantName: '', applicantEmail: '', applicantPhone: '',
  collegeName: '', city: '', state: '', website: '', collegeType: '', techStudents: '',
  spocName: '', spocDesignation: '', spocDepartment: '', spocEmail: '', spocPhone: '',
  studentName: '', studentYear: '', studentBranch: '', studentEmail: '', studentPhone: '', studentLinkedin: '',
  preferredDate: '', backupDate: '', expectedTeams: '', venue: '',
  bringingSponsor: '',
};
type Form = typeof initial;
type Errors = Partial<Record<keyof Form | 'consentRules' | 'consentOffline' | 'consentReporting', string>>;

const URL_RE = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i;
const withScheme = (u: string) => (u.trim() && !/^https?:\/\//i.test(u.trim()) ? `https://${u.trim()}` : u.trim());
const PERSONAL = /@(gmail|googlemail|yahoo|outlook|hotmail|live|msn|icloud|me|aol|proton|protonmail|rediffmail|zoho|zohomail|yandex|gmx|mail)\.[a-z.]+$/i;
const ACADEMIC = /(\.ac\.[a-z]{2,3}|\.edu(\.[a-z]{2,3})?|\.res\.in|\.ernet\.in)$/i;

/** Same idea as the server's check, for instant feedback under the email field. */
function emailKind(email: string, website: string): 'official' | 'personal' | 'other' | '' {
  const d = email.trim().toLowerCase().split('@')[1];
  if (!d || !d.includes('.')) return '';
  if (PERSONAL.test(`@${d}`)) return 'personal';
  if (ACADEMIC.test(d)) return 'official';
  try {
    const site = new URL(withScheme(website)).hostname.replace(/^www\./, '');
    if (site && (d === site || d.endsWith(`.${site}`))) return 'official';
  } catch {
    /* no website yet */
  }
  return 'other';
}

function validate(f: Form, c: { rules: boolean; offline: boolean; reporting: boolean }): Errors {
  const e: Errors = {};
  const student = f.applicantRole === 'Student';
  const req = (k: keyof Form, msg = 'Required') => { if (!f[k].trim()) e[k] = msg; };
  (['applicantName', 'collegeName', 'city', 'studentName', 'studentBranch', 'venue'] as const).forEach((k) => req(k));
  req('applicantRole', 'Pick one');
  if (!student) req('spocDepartment');
  req('state', 'Pick a state');
  req('collegeType', 'Pick one');
  req('studentYear', 'Pick one');
  req('bringingSponsor', 'Pick one');
  if (!EMAIL_RE.test(f.applicantEmail.trim())) e.applicantEmail = 'Enter a valid email';
  if (!PHONE_RE.test(normPhone(f.applicantPhone))) e.applicantPhone = 'Enter a valid 10-digit mobile number';
  if (f.website && !URL_RE.test(f.website.trim())) e.website = 'Enter a valid website';
  const ts = Number(f.techStudents);
  if (!f.techStudents) e.techStudents = 'Required';
  else if (!Number.isFinite(ts) || ts < 1) e.techStudents = 'Enter a number';
  if (student) {
    if (f.spocEmail && !EMAIL_RE.test(f.spocEmail.trim())) e.spocEmail = 'Enter a valid email';
    if (f.spocPhone && !PHONE_RE.test(normPhone(f.spocPhone))) e.spocPhone = 'Enter a valid 10-digit mobile number';
  }
  if (!EMAIL_RE.test(f.studentEmail.trim())) e.studentEmail = 'Enter a valid email';
  if (!PHONE_RE.test(normPhone(f.studentPhone))) e.studentPhone = 'Enter a valid 10-digit mobile number';
  if (f.studentLinkedin && !/linkedin\.com\//i.test(f.studentLinkedin)) e.studentLinkedin = 'Enter a LinkedIn profile URL';
  const inWindow = (d: string) => d >= HA_ROUND_DATE_MIN && d <= HA_ROUND_DATE_MAX;
  if (!f.preferredDate) e.preferredDate = 'Pick a date';
  else if (!inWindow(f.preferredDate)) e.preferredDate = 'Must be between 10 Feb and 25 Apr 2027';
  if (f.backupDate && !inWindow(f.backupDate)) e.backupDate = 'Must be between 10 Feb and 25 Apr 2027';
  if (f.backupDate && f.backupDate === f.preferredDate) e.backupDate = 'Pick a different date';
  const et = Number(f.expectedTeams);
  if (!f.expectedTeams) e.expectedTeams = 'Required';
  else if (!Number.isFinite(et) || et < 20) e.expectedTeams = 'At least 20 teams must check in for the round to be valid';
  if (!c.rules) e.consentRules = 'Required';
  if (!c.offline) e.consentOffline = 'Required';
  if (!c.reporting) e.consentReporting = 'Required';
  return e;
}

function Block({ n, title, sub, children }: { n: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <fieldset className="ha-card rounded-2xl p-5 sm:p-7">
      <legend className="sr-only">{title}</legend>
      <div className="mb-6 flex items-start gap-4 border-b border-border/70 pb-5">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-mono text-xs font-semibold text-primary">{n}</span>
        <div>
          <h2 className="font-heading text-lg font-semibold">{title}</h2>
          {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

const NEXT_STEPS = [
  'A confirmation email, and your application appears in your Ignite Room dashboard',
  'The Ignite Room team reviews it. If you applied as a student or from a personal email, we confirm faculty backing with your college first',
  'Approval email: confirm your round date, download the banners, and create your Nymble page as an organizer',
  "Once we verify your Nymble link, your college's card goes live on this site",
];

function NextSteps() {
  return (
    <ol className="space-y-4">
      {NEXT_STEPS.map((s, i) => (
        <li key={s} className="flex gap-3 text-sm leading-relaxed">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[11px] font-bold text-primary">{i + 1}</span>
          <span className="text-foreground/85">{s}</span>
        </li>
      ))}
    </ol>
  );
}

function ApplicationForm() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [f, setF] = useState<Form>({ ...initial, applicantName: user?.name ?? '', applicantEmail: user?.email ?? '' });
  const [consent, setConsent] = useState({ rules: false, offline: false, reporting: false });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [errMsg, setErrMsg] = useState('');

  const set = (k: keyof Form) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const pick = (k: keyof Form) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const student = f.applicantRole === 'Student';
  const kind = emailKind(f.applicantEmail, f.website);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const er = validate(f, consent);
    setErrors(er);
    if (Object.keys(er).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"], .text-destructive')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    setState('sending');
    try {
      await myRound.apply({
        ...f,
        website: withScheme(f.website),
        studentLinkedin: withScheme(f.studentLinkedin),
        applicantPhone: normPhone(f.applicantPhone),
        spocName: student ? f.spocName : '',
        spocDesignation: student ? f.spocDesignation : '',
        spocEmail: student ? f.spocEmail : '',
        spocPhone: student ? normPhone(f.spocPhone) : '',
        studentPhone: normPhone(f.studentPhone),
        techStudents: Number(f.techStudents),
        expectedTeams: Number(f.expectedTeams),
        bringingSponsor: f.bringingSponsor === 'Yes',
        consent: true,
      });
      await qc.invalidateQueries({ queryKey: ['ha-me'] });
      track('ha_apply_submit', { role: f.applicantRole });
      setState('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (ex) {
      if (ex instanceof HAError && ex.fields) {
        setErrors(Object.fromEntries(Object.entries(ex.fields).map(([k, v]) => [k, v[0]])) as Errors);
      }
      setState('error');
      setErrMsg(ex instanceof Error ? ex.message : 'Something went wrong');
    }
  };

  if (state === 'done') {
    return (
      <div className="rounded-3xl border border-primary/40 bg-primary/5 p-8 md:p-12">
        <CheckCircle2 className="h-12 w-12 text-primary" />
        <h2 className="mt-6 font-heading text-3xl md:text-4xl font-semibold">Application received.</h2>
        <p className="mt-3 text-muted-foreground max-w-xl leading-relaxed">
          Thank you for applying to host a HackArena 2027 campus round at <span className="text-foreground font-semibold">{f.collegeName}</span>.
          You can track every step from your dashboard.
        </p>
        <div className="mt-8 max-w-xl"><NextSteps /></div>
        <p className="mt-8 text-sm text-muted-foreground">
          No email within an hour? Check spam, or write to <a className="text-primary hover:underline" href={`mailto:${HA.contactEmail}`}>{HA.contactEmail}</a>.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PrimaryButton to={MY_ROUND_PATH}>Track your campus round</PrimaryButton>
          <GhostButton to={HA_BASE}>Back to HackArena 2027</GhostButton>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative space-y-6">
      <Block n="01" title="You" sub="Anyone can apply: a Dean, HOD, faculty member or student.">
        <div className="sm:col-span-2">
          <Choice name="applicantRole" label="I am a" required options={ROLES} value={f.applicantRole} onChange={pick('applicantRole')} error={errors.applicantRole} />
        </div>
        <TextField label="Full name" required value={f.applicantName} onChange={set('applicantName')} error={errors.applicantName} maxLength={100} />
        <TextField label="Phone" required type="tel" inputMode="tel" value={f.applicantPhone} onChange={set('applicantPhone')} error={errors.applicantPhone} placeholder="10-digit mobile" maxLength={16} />
        <TextField
          className="sm:col-span-2"
          label={student ? 'Your email' : 'Official college email'}
          required
          type="email"
          value={f.applicantEmail}
          onChange={set('applicantEmail')}
          error={errors.applicantEmail}
          maxLength={150}
          hint={
            kind === 'official' ? (
              <span className="text-emerald-700 dark:text-emerald-400">✓ Looks like an official college email</span>
            ) : kind === 'personal' ? (
              <span className="text-amber-700 dark:text-amber-300">Personal email: that&apos;s fine. We&apos;ll confirm faculty backing with your college before approving.</span>
            ) : (
              'Your college email (e.g. name@college.ac.in) helps us verify faster.'
            )
          }
        />
        {f.applicantRole && !student && (
          <TextField label="Department" required value={f.spocDepartment} onChange={set('spocDepartment')} error={errors.spocDepartment} maxLength={120} />
        )}
      </Block>

      <Block n="02" title="College">
        <TextField className="sm:col-span-2" label="College name" required value={f.collegeName} onChange={set('collegeName')} error={errors.collegeName} maxLength={160} autoComplete="organization" />
        <TextField label="City" required value={f.city} onChange={set('city')} error={errors.city} maxLength={80} autoComplete="address-level2" />
        <SelectField label="State / UT" required options={INDIAN_STATES} value={f.state} onChange={set('state')} error={errors.state} />
        <TextField label="College website" value={f.website} onChange={set('website')} error={errors.website} placeholder="https://" maxLength={200} inputMode="url" />
        <TextField label="Approx. number of tech students" required type="number" min={1} inputMode="numeric" value={f.techStudents} onChange={set('techStudents')} error={errors.techStudents} />
        <div className="sm:col-span-2">
          <Choice name="collegeType" label="College type" required options={['Government', 'Private', 'Deemed']} value={f.collegeType} onChange={pick('collegeType')} error={errors.collegeType} />
        </div>
      </Block>

      {student && (
        <Block n="03" title="Faculty backing" sub="A Dean, HOD or faculty coordinator who supports the round. Optional, but it speeds up approval.">
          <TextField label="Full name" value={f.spocName} onChange={set('spocName')} error={errors.spocName} maxLength={100} />
          <TextField label="Department" value={f.spocDepartment} onChange={set('spocDepartment')} error={errors.spocDepartment} maxLength={120} />
          <div className="sm:col-span-2">
            <Choice name="spocDesignation" label="Designation" options={['Dean', 'HOD', 'Faculty Coordinator', 'Faculty']} value={f.spocDesignation} onChange={pick('spocDesignation')} error={errors.spocDesignation} />
          </div>
          <TextField label="Official email" type="email" value={f.spocEmail} onChange={set('spocEmail')} error={errors.spocEmail} maxLength={150} />
          <TextField label="Phone" type="tel" inputMode="tel" value={f.spocPhone} onChange={set('spocPhone')} error={errors.spocPhone} placeholder="10-digit mobile" maxLength={16} />
        </Block>
      )}

      <Block n={student ? '04' : '03'} title="Student Coordinator" sub={student ? 'The student who runs the round. This can be you.' : 'The student who runs the round with you.'}>
        {student && (
          <div className="sm:col-span-2">
            <button
              type="button"
              className="text-sm font-medium text-primary hover:underline"
              onClick={() => setF((p) => ({ ...p, studentName: p.applicantName, studentEmail: p.applicantEmail, studentPhone: p.applicantPhone }))}
            >
              That&apos;s me: use my details
            </button>
          </div>
        )}
        <TextField label="Full name" required value={f.studentName} onChange={set('studentName')} error={errors.studentName} maxLength={100} />
        <TextField label="Branch" required value={f.studentBranch} onChange={set('studentBranch')} error={errors.studentBranch} placeholder="e.g. Computer Science" maxLength={120} />
        <div className="sm:col-span-2">
          <Choice name="studentYear" label="Year" required options={['1st', '2nd', '3rd', '4th', '5th']} value={f.studentYear} onChange={pick('studentYear')} error={errors.studentYear} />
        </div>
        <TextField label="Email" required type="email" value={f.studentEmail} onChange={set('studentEmail')} error={errors.studentEmail} maxLength={150} />
        <TextField label="Phone" required type="tel" inputMode="tel" value={f.studentPhone} onChange={set('studentPhone')} error={errors.studentPhone} placeholder="10-digit mobile" maxLength={16} />
        <TextField className="sm:col-span-2" label="LinkedIn" value={f.studentLinkedin} onChange={set('studentLinkedin')} error={errors.studentLinkedin} placeholder="https://www.linkedin.com/in/…" maxLength={200} />
      </Block>

      <Block n={student ? '05' : '04'} title="Campus round plan" sub="Any date between 10 February and 25 April 2027. Ignite Room confirms the final date.">
        <TextField label="Preferred date" required type="date" min={HA_ROUND_DATE_MIN} max={HA_ROUND_DATE_MAX} value={f.preferredDate} onChange={set('preferredDate')} error={errors.preferredDate} />
        <TextField label="Backup date" type="date" min={HA_ROUND_DATE_MIN} max={HA_ROUND_DATE_MAX} value={f.backupDate} onChange={set('backupDate')} error={errors.backupDate} />
        <TextField label="Expected teams" required type="number" min={20} inputMode="numeric" value={f.expectedTeams} onChange={set('expectedTeams')} error={errors.expectedTeams} hint="Minimum 20 checked-in teams" />
        <TextField label="Venue" required value={f.venue} onChange={set('venue')} error={errors.venue} placeholder="e.g. Main auditorium" maxLength={160} />
      </Block>

      <Block n={student ? '06' : '05'} title="College sponsor">
        <div className="sm:col-span-2">
          <Choice name="bringingSponsor" label="Do you plan to bring a sponsor for your campus round?" required options={['Yes', 'No']} value={f.bringingSponsor} onChange={pick('bringingSponsor')} error={errors.bringingSponsor} />
          <p className="mt-2 text-xs text-muted-foreground">Any college sponsor needs Ignite Room approval.</p>
        </div>
      </Block>

      <fieldset className="rounded-2xl ha-card p-5 sm:p-7 space-y-3">
        <legend className="sr-only">Consent</legend>
        <div className="flex items-start gap-4 mb-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/50 font-mono text-xs font-bold text-primary">{student ? '07' : '06'}</span>
          <h2 className="font-heading text-xl font-bold pt-1">Consent</h2>
        </div>
        <Consent checked={consent.rules} onChange={(v) => setConsent((c) => ({ ...c, rules: v }))} error={errors.consentRules}>
          We have read the <Link to={`${HA_BASE}/rules`} target="_blank" className="text-primary underline">Campus Round Rule Book</Link>.
        </Consent>
        <Consent checked={consent.offline} onChange={(v) => setConsent((c) => ({ ...c, offline: v }))} error={errors.consentOffline}>
          The campus round will be held offline, with at least 20 checked-in teams.
        </Consent>
        <Consent checked={consent.reporting} onChange={(v) => setConsent((c) => ({ ...c, reporting: v }))} error={errors.consentReporting}>
          We will share recap reels, an event report and the feedback form within 2 days of the round.
        </Consent>
        {(errors.consentRules || errors.consentOffline || errors.consentReporting) && <p className="text-xs text-destructive">Please confirm all three to apply.</p>}
      </fieldset>

      {state === 'error' && (
        <div role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm">
          We couldn&apos;t submit your application: {errMsg}. Please check the fields above, or email{' '}
          <a className="underline" href={`mailto:${HA.contactEmail}`}>{HA.contactEmail}</a>.
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
        <button
          type="submit"
          disabled={state === 'sending'}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-[0_0_40px_-8px_hsl(var(--primary)/0.8)]"
        >
          {state === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}
          {state === 'sending' ? 'Submitting…' : 'Submit application'}
        </button>
        <p className="text-xs text-muted-foreground">By applying you agree to our <Link to="/privacy-policy" className="underline">Privacy Policy</Link>.</p>
      </div>
    </form>
  );
}

/** Shown in place of the form until the visitor is signed in. */
function SignInGate() {
  const location = useLocation();
  const from = { from: { pathname: location.pathname } };
  return (
    <div className="rounded-3xl ha-card p-7 md:p-10">
      <UserRound className="h-8 w-8 text-primary" />
      <h2 className="mt-5 font-heading text-2xl md:text-3xl font-semibold">Sign in to apply.</h2>
      <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">
        Use your Ignite Room account, or create one in a minute. After you apply, you track approval, your round date, the Nymble page, your top teams and the
        event report from your dashboard.
      </p>
      <p className="mt-3 text-sm text-muted-foreground max-w-xl">Signing up with your official college email (for example name@college.ac.in) helps us verify your round faster.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/login" state={from} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Sign in</Link>
        <Link to="/signup" state={from} className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card/60 px-6 py-3 text-sm font-semibold text-foreground hover:border-foreground/25">Create an account</Link>
      </div>
    </div>
  );
}

function AlreadyApplied({ college }: { college: string }) {
  return (
    <div className="rounded-3xl border border-primary/40 bg-primary/5 p-7 md:p-10">
      <CheckCircle2 className="h-8 w-8 text-primary" />
      <h2 className="mt-5 font-heading text-2xl md:text-3xl font-semibold">You&apos;ve already applied.</h2>
      <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">
        Your application for <span className="font-semibold text-foreground">{college}</span> is in. Follow its progress from your dashboard.
      </p>
      <div className="mt-8"><PrimaryButton to={MY_ROUND_PATH}>Track your campus round</PrimaryButton></div>
    </div>
  );
}

const NEEDS = [
  { n: '01', icon: UserRound, title: 'You', items: ['Your role: Dean, HOD, faculty or student', 'Official college email if you have one', 'Phone number'] },
  { n: '02', icon: Building2, title: 'College', items: ['College name, city & state', 'Website (optional)', 'Govt / Private / Deemed', 'Approx. number of tech students'] },
  { n: '03', icon: GraduationCap, title: 'People', items: ['Students: a faculty contact, if you can', 'Student Coordinator: name, year & branch', 'Their email & phone'] },
  { n: '04', icon: CalendarDays, title: 'Round plan', items: ['Preferred date (+ a backup)', 'Between 10 Feb – 25 Apr 2027', 'Expected teams (min. 20)', 'Venue on campus'] },
] as const;

/** "Before you start": what the form asks for. */
function WhatYoullNeed() {
  return (
    <div className="ha-card mb-8 overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><ClipboardList className="h-[18px] w-[18px]" /></span>
          <div>
            <h2 className="font-heading text-base font-semibold">Before you start</h2>
            <p className="text-sm text-muted-foreground">Keep these ready before you fill the form.</p>
          </div>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">About 5 minutes</span>
      </div>
      <div className="grid divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
        {NEEDS.map((n, i) => (
          <div key={n.n} className={`p-5 sm:p-6 ${i % 2 === 1 ? 'sm:border-l sm:border-border/70' : ''} ${i >= 2 ? 'sm:border-t sm:border-border/70' : ''}`}>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-primary"><n.icon className="h-4 w-4" /></span>
              <div>
                <div className="font-mono text-[10px] text-muted-foreground">Step {n.n}</div>
                <h3 className="font-heading text-sm font-semibold leading-tight">{n.title}</h3>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {n.items.map((it) => (
                <li key={it} className="flex gap-2 text-[13px] leading-snug text-foreground/85">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.5} />
                  {it}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HackArenaApply() {
  const phase = getPhase();
  const preview = isPreviewMode();
  // The form opens on its own once the HackArena backend is live.
  const ha = useHAData();
  const backendLive = ha.data?.live !== false;
  const formOpen = (phase === 'open' && backendLive) || preview;
  const { user, loading } = useAuth();
  const mine = useQuery({ queryKey: ['ha-me'], queryFn: myRound.get, enabled: !!user });
  const existing = mine.data?.colleges.find((c) => c.stage !== 'DECLINED');

  useSEO({
    title: 'Apply for a campus round · HackArena – 2027 Edition | Ignite Room',
    description: 'Apply to host a HackArena 2027 campus round at your college. Faculty and students can apply; applications are open 3 December 2026 – 5 January 2027.',
    path: '/hackarena-2027/apply',
    noindex: preview,
  });

  let main: ReactNode;
  if (!formOpen) {
    main = phase === 'open' && !backendLive ? (
      <div className="rounded-3xl ha-card p-7 md:p-10">
        <Lock className="h-8 w-8 text-primary" />
        <h2 className="mt-5 font-heading text-2xl md:text-3xl font-semibold">Applications are opening very soon.</h2>
        <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">We&apos;re switching on the application form. Check back in a little while, or follow Ignite Room on Instagram to hear the moment it opens.</p>
      </div>
    ) : phase === 'pre' ? (
      <div className="rounded-3xl ha-card p-7 md:p-10">
        <Lock className="h-8 w-8 text-primary" />
        <h2 className="mt-5 font-heading text-2xl md:text-3xl font-semibold">Applications open on 3 December 2026.</h2>
        <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">The form goes live here at midnight IST.</p>
        <div className="mt-8 max-w-lg"><Countdown target={HA_DATES.applicationsOpen} label="Applications open in" /></div>
      </div>
    ) : (
      <div className="rounded-3xl ha-card p-7 md:p-10">
        <Lock className="h-8 w-8 text-primary" />
        <h2 className="mt-5 font-heading text-2xl md:text-3xl font-semibold">Applications closed.</h2>
        <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">Campus round applications closed on 5 January 2027. Find approved campus rounds and register on your college&apos;s page.</p>
        <div className="mt-8"><PrimaryButton to={`${HA_BASE}#campuses`}>Find your campus</PrimaryButton></div>
      </div>
    );
  } else if (loading || (user && mine.isLoading)) {
    main = <div className="rounded-3xl ha-card p-7 md:p-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  } else if (!user) {
    main = <SignInGate />;
  } else if (existing) {
    main = <AlreadyApplied college={existing.collegeName} />;
  } else {
    main = <ApplicationForm />;
  }

  return (
    <HALayout>
      <section className="relative overflow-hidden pt-28 pb-10 md:pt-36 md:pb-14">
        <GridGlow soft />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to={HA_BASE} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors">
            <ArrowLeft className="h-4 w-4" /> HackArena 2027
          </Link>
          <h1 className="mt-5 font-heading text-4xl sm:text-5xl md:text-6xl font-semibold leading-[1.02] tracking-tight">
            Apply as a <span className="text-primary">college.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground text-base md:text-lg leading-relaxed">
            Sign in, then fill the application. Anyone can apply: a Dean, HOD, faculty member or student. Every round needs a faculty member&apos;s backing, and we
            confirm it before approving. Applications are open 3 December 2026 – 5 January 2027.
          </p>
        </div>
      </section>

      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <div>
            {formOpen && <WhatYoullNeed />}
            {main}
          </div>

          <aside className="lg:sticky lg:top-24 h-fit space-y-5">
            <div className="rounded-2xl ha-card p-6">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">After you apply</h2>
              <div className="mt-5"><NextSteps /></div>
            </div>
            <div className="rounded-2xl ha-card p-6 text-sm">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">At a glance</h2>
              <dl className="mt-4 space-y-3">
                {[
                  ['Format', 'Offline idea pitching'],
                  ['Window', '10 Feb – 25 Apr 2027'],
                  ['Minimum', '20 checked-in teams'],
                  ['Teams', '2–5, same college'],
                  ['Shortlist', '20% (max 20), same day'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-2.5 last:border-0 last:pb-0">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <Link to={`${HA_BASE}/rules`} className="mt-5 inline-flex text-primary hover:underline">Read the full rule book →</Link>
            </div>
          </aside>
        </div>
      </section>
    </HALayout>
  );
}
