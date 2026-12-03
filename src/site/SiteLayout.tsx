import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { SHOW_LOGIN } from '@/lib/feature-flags';
import { Logo, LogoSprite, ThemeButton, useIrTheme } from './ui';

export interface NavItem {
  label: string;
  /** Route path, or "#id" to scroll to a section on the current page. */
  to: string;
}

interface Props {
  children: ReactNode;
  topbar?: ReactNode;
  tag?: string;
  nav: NavItem[];
  /** Primary call to action on the right of the nav. */
  cta?: NavItem;
  /** Extra mobile-menu entries after the nav items. */
  mobileExtra?: NavItem[];
  /** The outlined pill before the main button ("For companies" / "← Community"). */
  coSwitch?: NavItem;
}

export function scrollToId(id: string) {
  const t = document.getElementById(id);
  if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
}

function NavButton({ item, onDone, current, className }: { item: NavItem; onDone?: () => void; current?: boolean; className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={className}
      aria-current={current ? 'page' : undefined}
      onClick={() => {
        onDone?.();
        if (item.to.startsWith('#')) scrollToId(item.to.slice(1));
        else if (/^https?:/.test(item.to)) window.open(item.to, '_blank', 'noopener');
        else navigate(item.to);
      }}
    >
      {item.label}
    </button>
  );
}

/** Public page frame: top bar, sticky nav, footer. */
export default function SiteLayout({ children, topbar, tag, nav, cta, mobileExtra = [], coSwitch }: Props) {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const { user } = useAuth();
  const theme = useIrTheme();
  const navigate = useNavigate();
  // Sign-in links follow SHOW_LOGIN (src/lib/feature-flags.ts); signed-in people always see Dashboard.
  const account: NavItem | null = user ? { label: 'Dashboard', to: user.role.toUpperCase() === 'ADMIN' ? '/ambassador/admin' : '/app/hackarena' } : SHOW_LOGIN ? { label: 'Sign in', to: '/login' } : null;

  useEffect(() => {
    setOpen(false);
    if (hash) setTimeout(() => scrollToId(hash.slice(1)), 60);
    else window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);

  return (
    <>
      <div className="ir" data-theme={theme} style={{ minHeight: '100vh' }}>
        <LogoSprite />
        {topbar && <div className="topbar">{topbar}</div>}
        <header className="nav">
          <div className="wrap">
            <Link className="logo" to="/" aria-label="Ignite Room home">
              <Logo className="lockup" />
              {tag && <span className="tag">{tag}</span>}
            </Link>
            <nav className="links" aria-label="Primary">
              {nav.map((n) => <NavButton key={n.label} item={n} current={n.to === pathname || (n.to.length > 1 && pathname.startsWith(`${n.to}/`))} />)}
            </nav>
            <div className="nav-cta">
              <ThemeButton />
              {account && <button type="button" className="btn-link hide-s" style={{ padding: '8px 4px', fontSize: 14.5, color: 'var(--muted)' }} onClick={() => navigate(account.to)}>{account.label}</button>}
              {coSwitch && <NavButton item={coSwitch} className="co-switch hide-s" />}
              {cta && <NavButton item={cta} className="btn btn-primary" />}
            </div>
            <button className="menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
          </div>
          <div className="wrap menu-wrap">
            <div className={`mobile-menu${open ? ' open' : ''}`}>
              {[...nav, ...(account ? [account] : []), ...mobileExtra].map((n) => <NavButton key={n.label} item={n} onDone={() => setOpen(false)} />)}
            </div>
          </div>
        </header>
        <main>{children}</main>
        <SiteFooter />
      </div>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot-grid">
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            <Logo className="foot-logo" label="Ignite Room" />
            <p className="muted" style={{ maxWidth: '34ch', fontSize: 14.5 }}>India's builder community. Hackathons, mentorship and meetups across six city chapters.</p>
          </div>
          <div>
            <h5>Community</h5>
            <Link to="/events">Events</Link>
            <Link to="/programs">Programs</Link>
            <Link to="/chapters">Chapters</Link>
            <Link to="/founders-room">Founder&apos;s Room</Link>
            <Link to="/team">Team</Link>
          </div>
          <div>
            <h5>Follow</h5>
            <a href="https://www.instagram.com/igniteroom.india/" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href="https://www.linkedin.com/company/ignite-room/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href="https://github.com/Ignite-Room" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="https://luma.com/igniteroom.india" target="_blank" rel="noopener noreferrer">Luma</a>
          </div>
          <div>
            <h5>Account</h5>
            <Link to="/hackarena-2027">HackArena 2027</Link>
            {SHOW_LOGIN && <Link to="/login">Sign in</Link>}
            {SHOW_LOGIN && <Link to="/app/hackarena">Dashboard</Link>}
          </div>
          <div>
            <h5>Company</h5>
            <Link to="/careers">Careers</Link>
            <Link to="/code-of-conduct">Code of conduct</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
        <div className="bigword">IGNITE ROOM</div>
        <div className="legal"><span>© {new Date().getFullYear()} Ignite Room</span><span>admin@igniteroom.in</span></div>
      </div>
    </footer>
  );
}
