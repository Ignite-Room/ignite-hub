import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut } from 'lucide-react';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/auth-context';
import AdminSide from '@/site/admin/AdminSide';
import { LogoSprite, useIrTheme } from '@/site/ui';

function initials(name?: string): string {
    if (!name) return '?';
    return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');
}

interface AdminLayoutProps {
    title: string;
    breadcrumb?: string[];
    actions?: ReactNode;
    children: ReactNode;
}

// Classic admin pages. The sidebar is the same one the Website and HackArena admin
// use (src/site/admin/AdminSide), so every admin page shares one navigation.
export default function AdminLayout({ title, breadcrumb, actions, children }: AdminLayoutProps) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const theme = useIrTheme();

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="min-h-screen bg-background flex flex-col min-[901px]:flex-row">
            <div className="ir sticky top-0 z-40 flex-shrink-0 min-[901px]:w-64 min-[901px]:self-start" data-theme={theme}>
                <LogoSprite />
                <AdminSide />
            </div>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-30 flex items-center gap-3 px-4 sm:px-6 flex-shrink-0">
                    <div className="min-w-0">
                        {breadcrumb && breadcrumb.length > 0 && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-0.5">
                                {breadcrumb.map((b, i) => (
                                    <span key={i} className="flex items-center gap-1">
                                        {i > 0 && <ChevronRight className="w-3 h-3" />}
                                        {b}
                                    </span>
                                ))}
                            </div>
                        )}
                        <h1 className="font-bold text-lg truncate leading-tight">{title}</h1>
                    </div>
                    <div className="flex-1" />
                    {actions}
                    <DropdownMenu>
                        <DropdownMenuTrigger className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/15 text-primary font-semibold text-sm flex-shrink-0 hover:bg-primary/25 transition-colors">
                            {initials(user?.name)}
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>
                                <p className="font-medium truncate">{user?.name}</p>
                                <p className="text-xs text-muted-foreground font-normal truncate">{user?.email}</p>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive gap-2">
                                <LogOut className="w-4 h-4" /> Sign out
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </header>

                <main className="flex-1 px-4 sm:px-6 py-8 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
