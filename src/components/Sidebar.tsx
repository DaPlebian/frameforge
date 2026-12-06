/*
    Sidebar.tsx

    Purpose:
    Displays the application sidebar with the FrameForge logo,
    the main navigation, and the user profile placeholder.
*/

// imports icons from the Lucide React library
import {
    CalendarDays,
    ChevronDown,
    FolderKanban,
    LayoutDashboard,
    ListTodo,
    Settings,
    Sparkles,
} from "lucide-react";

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
                    {/* Dashboard Navigation Item */}
                    <div className="flex items-center gap-3 rounded-xl bg-violet-600/15 px-3 py-3 text-sm font-medium text-violet-300">
                        <LayoutDashboard size={19} />
                        Dashboard
                    </div>

                    {/* Projects Navigation Item */}
                    <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                        <FolderKanban size={19} />
                        My Projects
                    </div>

                    {/* Tasks Navigation Item */}
                    <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                        <ListTodo size={19} />
                        My Tasks
                    </div>

                    {/* Calendar Navigation Item */}
                    <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                        <CalendarDays size={19} />
                        Calendar
                    </div>
                </nav>
            </div>

            {/* Settings Navigation Item (at the bottom of the sidebar) */}
            <div className="border-t border-white/10 pt-5">
                <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                    <Settings size={19} />
                    Settings
                </div>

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