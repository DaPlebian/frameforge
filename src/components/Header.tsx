/*
    Header.tsx

    Purpose:
    Displays the top bar with the task search, notifications, and the signed-in user.

    Properties:
    - search: The text currently entered into the search bar.
    - onSearchChange: Runs whenever the search text changes.
    - user: The signed-in user, or null while FrameForge is still checking.
    - unreadCount: How many of the user's notifications haven't been read yet.
    - onOpenMenu: Opens the sidebar on narrow screens (the menu button is hidden on wide ones).
*/

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import { Bell, Menu, Search, X } from "lucide-react";

// imports the User type
import type { User } from "../data/projects";

// imports the helper that turns a name into initials
import { getInitials } from "../utils/users";

// defines the information this component receives
interface HeaderProps {
    search: string;
    onSearchChange: (search: string) => void;
    user: User | null;
    unreadCount: number;
    onOpenMenu: () => void;
}

// defines the Header component
function Header({ search, onSearchChange, user, unreadCount, onOpenMenu }: HeaderProps) {
    return (
        <header className="flex h-20 items-center gap-3 border-b border-white/10 px-4 sm:px-6 lg:px-10">
            {/* Menu Button: opens the sidebar (only on narrow screens) */}
            <button
                type="button"
                onClick={onOpenMenu}
                aria-label="Open menu"
                className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white lg:hidden"
            >
                <Menu size={20} />
            </button>

            {/* Search Bar: fills the space on narrow screens, up to 20rem wide */}
            <div className="flex min-w-0 max-w-80 flex-1 items-center gap-3 rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5">
                {/* Search Icon */}
                <Search size={18} className="text-slate-500" />

                {/* Search Input */}
                <input
                    type="text"
                    value={search}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder="Search tasks..."
                    className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
                />

                {/* Clear Search Button (only shows while there is search text) */}
                {search && (
                    <button
                        onClick={() => onSearchChange("")}
                        aria-label="Clear search"
                        className="text-slate-500 transition hover:text-white"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            {/* Header Controls */}
            <div className="ml-auto flex shrink-0 items-center gap-5">
                {/* Notifications Link: the bell, with the number of unread notifications */}
                <Link
                    to="/notifications"
                    aria-label={
                        unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
                    }
                    className="relative text-slate-400 transition hover:text-white"
                >
                    <Bell size={19} />

                    {/* Unread Count: "9+" when there are more than nine */}
                    {unreadCount > 0 && (
                        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                </Link>

                {/* Signed-In User (once FrameForge knows who it is) */}
                {user && (
                    <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-bold">
                            {getInitials(user.name)}
                        </div>
                        <span className="hidden text-sm text-slate-300 sm:inline">{user.name}</span>
                    </div>
                )}
            </div>
        </header>
    );
}

// makes the Header component available to other files
export default Header;