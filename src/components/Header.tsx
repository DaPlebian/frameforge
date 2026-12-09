/*
    Header.tsx

    Purpose:
    Displays the top bar with the task search, notifications, and the signed-in user.

    Properties:
    - search: The text currently entered into the search bar.
    - onSearchChange: Runs whenever the search text changes.
    - user: The signed-in user, or null while FrameForge is still checking.
*/

// imports icons from the Lucide React library
import { Bell, Search, X } from "lucide-react";

// imports the User type
import type { User } from "../data/projects";

// imports the helper that turns a name into initials
import { getInitials } from "../utils/users";

// defines the information this component receives
interface HeaderProps {
    search: string;
    onSearchChange: (search: string) => void;
    user: User | null;
}

// defines the Header component
function Header({ search, onSearchChange, user }: HeaderProps) {
    return (
        <header className="flex h-20 items-center justify-between border-b border-white/10 px-10">
            {/* Search Bar */}
            <div className="flex w-80 items-center gap-3 rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5">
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
            <div className="flex items-center gap-5">
                <Bell size={19} className="text-slate-400" />

                {/* Signed-In User (once FrameForge knows who it is) */}
                {user && (
                    <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-bold">
                            {getInitials(user.name)}
                        </div>
                        <span className="text-sm text-slate-300">{user.name}</span>
                    </div>
                )}
            </div>
        </header>
    );
}

// makes the Header component available to other files
export default Header;
