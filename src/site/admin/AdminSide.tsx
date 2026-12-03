import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { ADMIN_NAV, type AdminNavItem } from '@/components/admin/adminNav';
import { I, Logo, initials } from '../ui';

function matches(item: AdminNavItem, pathname: string, search: string) {
    const [path, query] = item.to.split('?');
    if (query) return pathname === path && search === `?${query}`;
    return item.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
}

/** The admin sidebar, in the new design, shared by every admin page. */
export default function AdminSide({ badges = {} }: { badges?: Record<string, number | undefined> }) {
    const { pathname, search } = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const items = ADMIN_NAV.flatMap((g) => g.items);
    const current = items.filter((i) => matches(i, pathname, search)).sort((a, b) => b.to.length - a.to.length)[0];

    return (
        <aside className="side">
            <Link className="brand" to="/" aria-label="Ignite Room home">
                <Logo />
                <span>ADMIN</span>
            </Link>
            <nav aria-label="Admin">
                {ADMIN_NAV.map((g) => (
                    <div key={g.label} style={{ display: 'contents' }}>
                        <small>{g.label}</small>
                        {g.items.map((n) => (
                            <button key={n.to} type="button" aria-current={current === n ? 'page' : undefined} onClick={() => navigate(n.to)}>
                                <n.icon />
                                {n.label}
                                {!!badges[n.to] && <em>{badges[n.to]}</em>}
                            </button>
                        ))}
                    </div>
                ))}
                <small>Site</small>
                <button type="button" onClick={() => navigate('/')}><I.globe />View website</button>
                <button type="button" onClick={() => { logout(); navigate('/login', { replace: true }); }}><I.out />Sign out</button>
            </nav>
            {user && (
                <div className="me">
                    {user.avatarUrl ? <img className="avatar" src={user.avatarUrl} alt="" /> : <span className="avatar c2">{initials(user.name)}</span>}
                    <div style={{ minWidth: 0 }}>
                        <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</b>
                        <small>Admin</small>
                    </div>
                </div>
            )}
        </aside>
    );
}

/** Shown on admin screens whose backend hasn't been deployed yet. */
export function ApiPending({ what }: { what: string }) {
    return (
        <div className="empty" style={{ textAlign: 'left', justifyItems: 'start' }}>
            <span className="eyebrow">Coming online</span>
            <h3>{what} goes live with the next backend release</h3>
            <p>The website is updated, but the server part for this screen hasn&apos;t been deployed yet. Everything else in the sidebar works as before.</p>
        </div>
    );
}
