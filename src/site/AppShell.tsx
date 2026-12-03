import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { I, Logo, LogoSprite, ThemeButton, initials, useIrTheme } from './ui';

export interface ShellNavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
  /** Matches only this exact path (default: also matches sub-paths). */
  exact?: boolean;
  external?: boolean;
}

interface Props {
  tag: string;
  title: ReactNode;
  actions?: ReactNode;
  nav?: ShellNavItem[];
  /** Replaces the whole sidebar (the admin pages use the shared AdminSide). */
  side?: ReactNode;
  /** Rendered between the brand and the nav (workspace switcher, title). */
  top?: ReactNode;
  children: ReactNode;
  siteLink?: string;
}

/** Sidebar app frame from the design: used for the member dashboard and the admin workspaces. */
export default function AppShell({ tag, title, actions, nav = [], side, top, children, siteLink = '/' }: Props) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const theme = useIrTheme();
  const isOn = (n: ShellNavItem) => (n.exact ? pathname === n.to : pathname === n.to || pathname.startsWith(`${n.to}/`));
  // Longest match wins so "/admin/hackarena" isn't highlighted on "/admin/hackarena/colleges".
  const current = nav.filter(isOn).sort((a, b) => b.to.length - a.to.length)[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <>
      <div className="ir" data-theme={theme}>
        <LogoSprite />
        <div id="shell">
          {side ?? (
          <aside className="side">
            <Link className="brand" to="/" aria-label="Ignite Room home">
              <Logo />
              <span>{tag}</span>
            </Link>
            {top}
            <nav>
              {nav.map((n) => (
                <button key={n.to + n.label} type="button" aria-current={current === n ? 'page' : undefined} onClick={() => (n.external ? (window.location.href = n.to) : navigate(n.to))}>
                  {n.icon}
                  {n.label}
                  {!!n.badge && <em>{n.badge}</em>}
                </button>
              ))}
              <small>Site</small>
              <button type="button" onClick={() => navigate(siteLink)}><I.globe />View website</button>
              <button type="button" onClick={() => { logout(); navigate('/'); }}><I.out />Sign out</button>
            </nav>
            {user && (
              <div className="me">
                {user.avatarUrl ? <img className="avatar" src={user.avatarUrl} alt="" /> : <span className="avatar c2">{initials(user.name)}</span>}
                <div style={{ minWidth: 0 }}>
                  <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</b>
                  <small>{user.role.toUpperCase() === 'ADMIN' ? 'Admin' : 'Member'}</small>
                </div>
              </div>
            )}
          </aside>
          )}
          <div className="main2">
            <div className="apptop">
              <h1>{title}</h1>
              <div className="r">{actions}<ThemeButton /></div>
            </div>
            <div className="content">{children}</div>
          </div>
        </div>
      </div>
    </>
  );
}
