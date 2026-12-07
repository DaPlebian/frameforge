/*
    Sidebar.tsx

    Purpose:
    Displays the application sidebar with the FrameForge logo,
    the main navigation, and the user profile placeholder.

    Responsibilities:
    - Link to every main page of the application.
    - Highlight the link for the page that is currently open.
*/

// imports the router's navigation link, which knows when its page is open
import { NavLink } from "react-router";

// imports icons and the icon type from the Lucide React library
import {
    CalendarDays,
    ChevronDown,
    FolderKanban,
    FolderOpen,
    LayoutDashboard,
    ListTodo,
    Settings,
    Sparkles,
    type LucideIcon,
} from "lucide-react";

// defines the information each sidebar link receives
interface SidebarLinkProps {
    to: string;
    label: string;
    icon: LucideIcon;
    end?: boolean;
}

// lists the main navigation links in the order they appear
const navigationItems: SidebarLinkProps[] = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/projects", label: "My Projects", icon: FolderKanban },
    { to: "/tasks", label: "My Tasks", icon: ListTodo },
    { to: "/assets", label: "Asset Library", icon: FolderOpen },
    { to: "/calendar", label: "Calendar", icon: CalendarDays },
];

// defines a single sidebar link, highlighted when its page is open
function SidebarLink({ to, label, icon: Icon, end }: SidebarLinkProps) {
    return (
        <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                    isActive
                        ? "bg-violet-600/15 font-medium text-violet-300"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`
            }
        >
            <Icon size={19} />
            {label}
        </NavLink>
    );
}

// defines the Sidebar component
function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 z-20 flex h-screen w-64 flex-col border-r border-white/10 bg-[#171822] px-5 py-6">
            {/* Application Logo and Name */}
            <div className="mb-10 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
                    <Sparkles size={22} className="text-white" />
                </div>

                <div>
                    <h1 className="text-xl font-bold tracking-tight">FrameForge</h1>
                    <p className="text-xs text-slate-500">Creative Workspace</p>
                </div>
            </div>

            {/* Main Navigation Links */}
            <div className="flex-1">
                <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Workspace
                </p>

                <nav className="space-y-2">
                    {/* generates a link for each main navigation item */}
                    {navigationItems.map((item) => (
                        <SidebarLink key={item.to} {...item} />
                    ))}
                </nav>
            </div>

            {/* Settings Link (at the bottom of the sidebar) */}
            <div className="border-t border-white/10 pt-5">
                <SidebarLink to="/settings" label="Settings" icon={Settings} />

                {/* User Profile Placeholder */}
                <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/5 p-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500 text-sm font-bold">
                        U
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">User Account</p>
                        <p className="text-xs text-slate-500">Free Workspace</p>
                    </div>

                    <ChevronDown size={16} className="text-slate-500" />
                </div>
            </div>
        </aside>
    );
}

// makes the Sidebar component available to other files
export default Sidebar;
