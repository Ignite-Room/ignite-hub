import { useNavigate } from 'react-router-dom';
import { useSEO } from '@/hooks/use-seo';
import { useAuth } from '@/lib/auth-context';
import { useLifts } from '../ui';
import { Arrow, ICON, Page } from './parts';

// "Join" in the new design: the WhatsApp community plus a free Ignite Room account.

const WHATSAPP = 'https://chat.whatsapp.com/HqqpmbtlbF7DESwKgd5Mc6';

const WHY = [
  { ic: ICON.people, h: 'Build community', p: 'Meet students, makers and builders in your city and on your campus.' },
  { ic: ICON.star, h: 'Learn and grow', p: 'Workshops, hackathons and mentors to speed up what you are learning.' },
  { ic: ICON.flag, h: 'Create impact', p: 'Build projects and run initiatives that make a real difference.' },
  { ic: ICON.cal, h: 'Never miss an event', p: 'Hear first about HackArena, city build days and meetups near you.' },
];

const STEPS = [
  ['Join the WhatsApp community', 'Where announcements, events and conversations happen.'],
  ['Create your free account', 'Register for events and keep track of what you sign up for.'],
  ['Introduce yourself', 'Say hi, share your college and what you love building.'],
  ['Come to an event', 'Meetups, workshops and hackathons, online and in your city.'],
  ['Start building', 'Team up on projects, grow your portfolio, lead your campus.'],
];

export default function JoinPage() {
  useSEO({ title: 'Join Ignite Room', description: "Join India's builder community of 25,000+ developers: the WhatsApp community, events and a free account.", path: '/join-us' });
  const navigate = useNavigate();
  const { user } = useAuth();
  useLifts(1);

  return (
    <Page>
      <section className="hero" style={{ paddingBottom: 70 }}>
        <div className="grid-bg" /><div className="glow a" /><div className="glow b" />
        <div className="wrap">
          <div className="hero-copy">
            <span className="badge"><b>25,000+</b> builders across India</span>
            <h1>Join <em>Ignite Room</em>.</h1>
            <p className="lede">A community of students, creators and builders. Learn together, ship together, and find the people you build with.</p>
            <div className="hero-ctas">
              <a className="btn btn-accent" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Join the WhatsApp community <Arrow /></a>
              {!user && <button className="btn btn-ghost" onClick={() => navigate('/signup')}>Create a free account</button>}
            </div>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">Why join</span><h2>More than a <em>group chat</em>.</h2></div>
          <div className="promise">
            {WHY.map((w) => <div key={w.h}>{w.ic}<h4>{w.h}</h4><p>{w.p}</p></div>)}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 10 }}>
        <div className="wrap">
          <div className="sec-head lift"><span className="eyebrow">How it works</span><h2>Five steps <em>into the room</em>.</h2></div>
          <div className="steps">
            {STEPS.map(([h, p], i) => (
              <div key={h} className={`step${i === 0 ? ' hl' : ''}`}><span className="n">0{i + 1}</span><h4>{h}</h4><p>{p}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="cta-band">
            <span className="eyebrow">Join 25,000+ builders</span>
            <h2 style={{ marginTop: 18 }}>Pull up a chair. <em>The room&apos;s</em> already building.</h2>
            <p className="lede" style={{ margin: '0 auto 30px' }}>Say hi in the community, find your chapter, and come to your first event.</p>
            <div className="hero-ctas">
              <a className="btn btn-primary" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Join the WhatsApp community</a>
              <button className="btn btn-ghost" onClick={() => navigate('/chapters')}>Find your chapter</button>
            </div>
          </div>
        </div>
      </section>
    </Page>
  );
}
