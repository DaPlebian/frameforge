/*
    Sidebar.tsx

    Purpose:
    Displays the application sidebar with the FrameForge logo,
    the main navigation, and the signed-user.
    Wide screens always show it; narrow screens slide it in from the left when it is opened.

    Responsibilities:
    - Link to every main page of the application.
    - Highlight the link for the page that is currently open.
    - Show who is signed in, with a button for signing out.

    Properties:
    - user: The signed-in user, or null while FrameForge is still checking.
    - onSignOut: Called when the user clicks the sign out button.
    - isOpen: Whether the sidebar is open on a narrow screen.
    - onClose: Closes the sidebar on a narrow screen.
*/

// imports the router's navigation link, which knows when its page is open
import { NavLink } from "react-router";

// imports icons and the icon type from the Lucide React library
import {
    Bell,
    CalendarDays,
    FolderKanban,
    FolderOpen,
    LayoutDashboard,
    ListTodo,
    LogOut,
    Settings,
    Sparkles,
    X,
    type LucideIcon,
} from "lucide-react";

// imports the User type
import type { User } from "../data/projects";

// imports the helper that turns a name into initials
import { getInitials } from "../utils/users";

// imports the small icon-only button
import IconButton from "./IconButton";

// defines the information this component receives from App.tsx
interface SidebarProps {
    user: User | null;
    onSignOut: () => void;
    isOpen: boolean;
    onClose: () => void;
}

// defines the information each sidebar link receives
interface SidebarLinkProps {
    to: string;
    label: string;
    icon: LucideIcon;
    end?: boolean;
    onClick?: () => void;
}

// lists the main navigation links in the order they appear
const navigationItems: SidebarLinkProps[] = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/projects", label: "My Projects", icon: FolderKanban },
    { to: "/tasks", label: "My Tasks", icon: ListTodo },
    { to: "/assets", label: "Asset Library", icon: FolderOpen },
    { to: "/calendar", label: "Calendar", icon: CalendarDays },
    { to: "/notifications", label: "Notifications", icon: Bell },
];

// defines a single sidebar link, highlighted when its page is open
function SidebarLink({ to, label, icon: Icon, end, onClick }: SidebarLinkProps) {
    return (
        <NavLink
            to={to}
            end={end}
            onClick={onClick}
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
function Sidebar({ user, onSignOut, isOpen, onClose }: SidebarProps) {
    return (
        <>
            {/* Backdrop: darkens the page behind the open sidebar, and closes it when tapped */}
            {isOpen && (
                <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />
            )}

            {/* -translate-x-full moves the sidebar off the left edge until it is opened;
            lg:translate-x-0 always shows it on wide screens */}
            <aside
                className={`fixed left-0 top-0 z-40 flex h-dvh w-64 flex-col border-r border-white/10 bg-[#171822] px-5 py-6 transition-transform lg:translate-x-0 ${
                    isOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                {/* Application Logo and Name */}
                <div className="mb-10 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
                        <Sparkles size={22} className="text-white" />
                    </div>

                    <div>
                        <h1 className="text-xl font-bold tracking-tight">FrameForge</h1>
                        <p className="text-xs text-slate-500">Creative Workspace</p>
                    </div>

                    {/* Close Button (only on narrow screens) */}
                    <div className="ml-auto lg:hidden">
                        <IconButton label="Close menu" icon={X} onClick={onClose} />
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
                            <SidebarLink key={item.to} {...item} onClick={onClose} />
                        ))}
                    </nav>
                </div>

                {/* Settings Link (at the bottom of the sidebar) */}
                <div className="border-t border-white/10 pt-5">
                    <SidebarLink
                        to="/settings"
                        label="Settings"
                        icon={Settings}
                        onClick={onClose}
                    />

                    {/* Signed-In User and Sign Out Button */}
                    {user && (
                        <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/5 p-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500 text-sm font-bold">
                                {getInitials(user.name)}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{user.name}</p>
                                <p className="truncate text-xs text-slate-500">{user.email}</p>
                            </div>

                            <IconButton label="Sign out" icon={LogOut} onClick={onSignOut} />
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}

// makes the Sidebar component available to other files
export default Sidebar;