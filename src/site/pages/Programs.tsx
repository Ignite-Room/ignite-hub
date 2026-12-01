import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useSEO } from '@/hooks/use-seo';
import { req } from '../hackarena/api';
import { useLifts } from '../ui';
import { EnquiryDrawer, ICON, Page, PageHero, type EnquiryConfig } from './parts';
import { CHAPTERS } from '../data';

// Programs: only programs that exist today, each with a working way in.

const HA_DEADLINE = new Date('2027-01-05T23:59:00+05:30').getTime();

interface Role { id: string; slug: string; title: string; type: string; location: string | null; deadline: string | null }

const LEAD: EnquiryConfig = {
  kind: 'chapter',
  title: 'Lead a city chapter',
  intro: "Tell us which city you'd like to lead and a little about the events you've run. We reply within two working days.",
  phone: true,
  company: 'optional',
  choices: { label: 'City', options: CHAPTERS.map((c) => c.name), required: true },
  messageLabel: 'About you',
  messagePlaceholder: 'Communities or events you have run, and what you would do first in your city',
  details: { Program: 'City Chapter Lead' },
  submitLabel: 'Send application',
};

function ProgCard({ icon, title, text, items, status, ok = true, action }: {
  icon: ReactNode; title: string; text: string; items: string[]; status: string; ok?: boolean; action: [string, () => void];
}) {
  return (
    <article className="card prog lift">
      <div className="ic">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
      <div className="foot">
        <button className="btn-link" style={{ padding: 0, color: 'var(--fg)', fontWeight: 600 }} onClick={action[1]}>{action[0]} →</button>
        <span className={`tag-s${ok ? ' g' : ''}`}>{status}</span>
      </div>
    </article>
  );
}

export default function ProgramsPage() {
  useSEO({
    title: 'Programs · Ignite Room',
    description: 'Lead your campus, lead your city, host an event, or bring HackArena 2027 to your college.',
    path: '/programs',
  });
  const navigate = useNavigate();
  const [lead, setLead] = useState(false);
  const roles = useQuery({ queryKey: ['careers-open'], queryFn: () => req<Role[]>('/careers'), staleTime: 60_000, retry: 1 });
  useLifts(roles.data?.length);
  const haOpen = Date.now() < HA_DEADLINE;

  return (
    <Page>
      <PageHero
        eyebrow="Programs"
        title={<>Lead your campus. Lead your city. <em>Build with us.</em></>}
        lede="Ways to go deeper with Ignite Room right now."
      />
      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="prog-grid">
            <ProgCard
              icon={ICON.flag}
              title="Campus Ambassadors"
              text="Bring Ignite Room to your college. Spearhead events and workshops, and lead your campus chapter."
              items={['Lead events, workshops and initiatives', 'Connect with top students, mentors and industry experts', 'Merch, certificates and premium resources']}
              status="Open"
              action={['Apply as an ambassador', () => navigate('/ambassador')]}
            />
            <ProgCard
              icon={ICON.pin}
              title="City Chapter Leads"
              text="Own Ignite Room in your city. Run meetups and build days, bring in local partners, and represent Ignite Room in your city."
              items={['Lead a city-wide team', 'Work with venues and partners', 'Run events with the Ignite Room team']}
              status="Open"
              action={['Apply to lead a city', () => setLead(true)]}
            />
            <ProgCard
              icon={ICON.code}
              title="Host a HackArena campus round"
              text="Faculty and students can apply to run a HackArena 2027 campus round at their college. Sign in, apply, and track every step from your dashboard."
              items={['Campus rounds 10 Feb – 25 Apr 2027', '36-hour grand finale in Bangalore', '₹1.5 Lakh cash prize pool']}
              status={haOpen ? 'Applications open' : 'Rounds'}
              action={[haOpen ? 'Apply for your college' : 'HackArena 2027', () => navigate(haOpen ? '/hackarena-2027/apply' : '/hackarena-2027')]}
            />
            <ProgCard
              icon={ICON.cal}
              title="Host an event"
              text="Run your hackathon, workshop or meetup on Ignite Room: registrations, tickets, check-in and judging in one place."
              items={['Apply as an organizer', 'Free and paid events', 'Rounds, evaluators and announcements']}
              status="Open"
              action={['Apply as an organizer', () => navigate('/events/organizers/apply')]}
            />
            <ProgCard
              icon={ICON.star}
              title="Founder's Room"
              text="Curated dinners, EIR sessions, startup showcases and VC evenings for early-stage founders, CTOs and operators."
              items={['Small, curated rooms', 'Invite only']}
              status="Invite only"
              ok={false}
              action={['Inside the room', () => navigate('/founders-room')]}
            />
            <ProgCard
              icon={ICON.people}
              title="For companies"
              text="Put your product in front of developers across six city chapters and online, through workshops, hackathons and developer programs."
              items={['Workshops and hackathons', 'HackArena 2027 partnerships']}
              status="Open"
              action={['Work with us', () => navigate('/companies')]}
            />
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift">
            <span className="eyebrow">Careers at Ignite Room</span>
            <h2>Build something people <em>actually use</em>.</h2>
            <p className="lede">{roles.data?.length ? 'Open roles right now. Each one takes you to its application.' : 'No open roles right now. Chapter Leads and Campus Ambassadors are first in line when there are.'}</p>
          </div>
          {roles.data && roles.data.length > 0 && (
            <div className="ptable car lift">
              <div className="prow head"><span>Role</span><span>Type</span><span>Location</span><span>Status</span></div>
              {roles.data.map((r) => (
                <button key={r.id} className="prow" style={{ textAlign: 'left', width: '100%' }} onClick={() => navigate(`/careers/${r.slug}`)}>
                  <span className="c1">{r.title}{r.deadline && <small>Apply by {new Date(r.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small>}</span>
                  <span>{r.type.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>
                  <span className="c3">{r.location || 'Remote'}</span>
                  <span className="c4"><span className="tag-s g">Open</span></span>
                </button>
              ))}
            </div>
          )}
          <div style={{ marginTop: 20 }}><button className="btn btn-ghost" onClick={() => navigate('/careers')}>All careers</button></div>
        </div>
      </section>
      <EnquiryDrawer cfg={LEAD} open={lead} onClose={() => setLead(false)} />
    </Page>
  );
}
