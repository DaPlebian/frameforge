/*
    Notifications.tsx

    Purpose:
    Shows the signed-in user's notifications: tasks assigned to them, changes and comments on
    their tasks, new versions to review, and tasks that are due soon or overdue.

    Responsibilities:
    - List the newest notifications, with unread ones highlighted.
    - Open the task or asset a notification is about, and mark it as read.
    - Mark every notification as read at once.

    Properties:
    - notifications: The user's notifications, newest first.
    - projects: Every project the user belongs to, to show each notification's project name.
    - onRead: Runs with a notification's ID when it is opened.
    - onReadAll: Runs when Mark All as Read is pressed.
*/

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons and the icon type from the Lucide React library
import {
    Bell,
    CheckCheck,
    Clock,
    MessageSquare,
    Pencil,
    Upload,
    UserPlus,
    type LucideIcon,
} from "lucide-react";

// imports the data types
import type { NotificationKind, Project, UserNotification } from "../data/projects";

// imports the helper that formats a date and time
import { formatDateTime } from "../utils/dates";

// the icon shown for each kind of notification
const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
    assigned: UserPlus,
    task_updated: Pencil,
    comment: MessageSquare,
    version_added: Upload,
    deadline: Clock,
};

// returns the address of the task or asset a notification is about
function getNotificationLink(notification: UserNotification): string {
    const folder = notification.targetType === "task" ? "tasks" : "assets";
    return `/projects/${notification.projectId}/${folder}/${notification.targetId}`;
}

// defines the information this component receives from App.tsx
interface NotificationsProps {
    notifications: UserNotification[];
    projects: Project[];
    onRead: (notificationId: string) => void;
    onReadAll: () => void;
}

// defines the Notifications component
function Notifications({ notifications, projects, onRead, onReadAll }: NotificationsProps) {
    // counts the notifications that haven't been read yet
    const unreadCount = notifications.filter((notification) => !notification.read).length;

    return (
        // main container for the notifications page
        <div className="mx-auto max-w-4xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* PAGE HEADER: Title and Mark All as Read Button */}
            <section className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Notifications</h2>

                    <p className="mt-2 text-sm text-slate-400">
                        {unreadCount > 0
                            ? `You have ${unreadCount} unread ${unreadCount === 1 ? "notification" : "notifications"}.`
                            : "You're all caught up."}
                    </p>
                </div>

                {/* Mark All as Read Button: only while something is unread */}
                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={onReadAll}
                        className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-300"
                    >
                        <CheckCheck size={16} />
                        Mark All as Read
                    </button>
                )}
            </section>

            {/* NOTIFICATION LIST: a message when there are none */}
            {notifications.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
                    <Bell size={24} />
                    <p>
                        No notifications yet. You'll be told here when a task is assigned to you,
                        when your tasks change or get comments, when a version needs your review,
                        and when your tasks are due soon.
                    </p>
                </div>
            ) : (
                <ul className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* generates one row for each notification */}
                    {notifications.map((notification) => {
                        const Icon = KIND_ICONS[notification.kind];
                        const project = projects.find((item) => item.id === notification.projectId);

                        return (
                            <li
                                key={notification.id}
                                className="border-b border-white/5 last:border-0"
                            >
                                {/* opening a notification marks it as read */}
                                <Link
                                    to={getNotificationLink(notification)}
                                    onClick={() => {
                                        if (!notification.read) onRead(notification.id);
                                    }}
                                    className={`flex items-start gap-4 px-6 py-4 transition hover:bg-white/5 ${
                                        notification.read ? "" : "bg-violet-500/5"
                                    }`}
                                >
                                    {/* Kind Icon */}
                                    <span
                                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                            notification.kind === "deadline"
                                                ? "bg-amber-500/15 text-amber-300"
                                                : "bg-violet-500/15 text-violet-300"
                                        }`}
                                    >
                                        <Icon size={16} />
                                    </span>

                                    {/* Message, Project, and Time */}
                                    <div className="min-w-0 flex-1">
                                        <p
                                            className={`text-sm ${
                                                notification.read
                                                    ? "text-slate-400"
                                                    : "font-medium text-slate-100"
                                            }`}
                                        >
                                            {notification.message}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {project?.name ?? "Project"} ·{" "}
                                            {formatDateTime(notification.createdAt)}
                                        </p>
                                    </div>

                                    {/* Unread Dot */}
                                    {!notification.read && (
                                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-violet-400">
                                            <span className="sr-only">Unread</span>
                                        </span>
                                    )}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

// makes the Notifications component available to other files
export default Notifications;