import {
    LayoutDashboard, Users, FileCheck, Building2, Trophy, ShieldCheck, CalendarDays, UserCog, Briefcase, Send, Mail,
    Landmark, ListChecks, GraduationCap, Globe, Inbox, MapPin, MessageSquare, Settings2, type LucideIcon,
} from 'lucide-react';

export interface AdminNavItem {
    label: string;
    to: string;
    icon: LucideIcon;
    /** Only highlight on this exact path. */
    exact?: boolean;
}

export interface AdminNavGroup {
    label: string;
    items: AdminNavItem[];
}

// One admin navigation for every admin page (new and classic), shown in the
// sidebar from src/site/admin/AdminSide.tsx.
export const ADMIN_NAV: AdminNavGroup[] = [
    {
        label: 'Overview',
        items: [
            { label: 'Dashboard', to: '/ambassador/admin', icon: LayoutDashboard, exact: true },
        ],
    },
    {
        label: 'Website',
        items: [
            { label: 'Events on the site', to: '/admin/site', icon: Globe, exact: true },
            { label: 'Enquiries', to: '/admin/site/enquiries', icon: Inbox },
            { label: 'Chapters', to: '/admin/site/chapters', icon: MapPin },
        ],
    },
    {
        label: 'HackArena 2027',
        items: [
            { label: 'Overview', to: '/admin/hackarena', icon: Trophy, exact: true },
            { label: 'Colleges', to: '/admin/hackarena/colleges', icon: GraduationCap },
            { label: 'Messages', to: '/admin/hackarena/messages', icon: MessageSquare },
            { label: 'HackArena site', to: '/admin/hackarena/site', icon: Settings2 },
        ],
    },
    {
        label: 'Campus Leaders',
        items: [
            { label: 'Applications', to: '/ambassador/admin?tab=applications', icon: Users },
            { label: 'Submissions', to: '/ambassador/admin?tab=submissions', icon: FileCheck },
            { label: 'Campus Leaders', to: '/ambassador/admin?tab=ambassadors', icon: Building2 },
            { label: 'Leaderboard', to: '/ambassador/admin?tab=leaderboard', icon: Trophy },
            { label: 'Task Board', to: '/ambassador/admin/tasks', icon: ListChecks },
            { label: 'External Verification', to: '/ambassador/admin/external-verification', icon: ShieldCheck },
        ],
    },
    {
        label: 'Ticketed events',
        items: [
            { label: 'All events', to: '/ambassador/admin/events?tab=events', icon: CalendarDays },
            { label: 'Organizer applications', to: '/ambassador/admin/events?tab=organizers', icon: UserCog },
        ],
    },
    {
        label: 'Finance',
        items: [
            { label: 'Organizer payouts', to: '/ambassador/admin/payouts', icon: Landmark },
        ],
    },
    {
        label: 'Careers',
        items: [
            { label: 'Careers', to: '/ambassador/admin/careers', icon: Briefcase },
        ],
    },
    {
        label: 'Communications',
        items: [
            { label: 'Mail Center', to: '/ambassador/admin/mail', icon: Send },
            { label: 'Campus Leader mailing', to: '/ambassador/admin?tab=mailing', icon: Mail },
        ],
    },
];
