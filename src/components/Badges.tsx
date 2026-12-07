/*
    Badges.tsx

    Purpose:
    Provides the shared badges used to display statuses and priorities
    throughout FrameForge.

    Responsibilities:
    - Display project, task, and asset statuses with matching colors.
    - Display task priorities with matching colors.
    - Display a task's state as an icon (completed, blocked, or open).
    - Display a "Blocked" label for tasks waiting on unfinished tasks.
*/

// imports icons from the Lucide React library
import { CheckCircle2, Circle, Lock } from "lucide-react";

// imports the status and priority types, 
import type { AssetStatus, ProjectStatus, TaskPriority, TaskStatus } from "../data/projects";

// every status a badge can display: project, task, and asset statuses
type BadgeStatus = ProjectStatus | TaskStatus | AssetStatus;

/*
    Maps every status to its badge colors.

    'Record<Keys, Value>' describes an object that must have exactly these keys.
    If a new status is added to ProjectStatus, TaskStatus, or AssetStatus without a color here,
    TypeScript reports an error, so no status can be forgotten.
*/
const statusStyles: Record<BadgeStatus, string> = {
    // project statuses
    Planning: "bg-slate-500/10 text-slate-400",
    Active: "bg-blue-500/10 text-blue-400",
    "On Hold": "bg-yellow-500/10 text-yellow-400",
    Archived: "bg-white/5 text-slate-500",

    // task statuses
    "Not Started": "bg-slate-500/10 text-slate-400",
    "In Progress": "bg-blue-500/10 text-blue-400",
    "Under Review": "bg-violet-500/10 text-violet-400",
    "Revision Required": "bg-orange-500/10 text-orange-400",

    // shared by projects and tasks
    Completed: "bg-green-500/10 text-green-400",

    // asset statues ("Archived" is shared with projects)
    Placeholder: "bg-slate-500/10 text-slate-400",
    "In Production": "bg-blue-500/10 text-blue-400",
    "Awaiting Review": "bg-violet-500/10 text-violet-400",
    Approved: "bg-green-500/10 text-green-400",
};

// maps every priority to its text color
const priorityStyles: Record<TaskPriority, string> = {
    Low: "text-slate-400",
    Medium: "text-yellow-400",
    High: "text-red-400",
};

/*
    StatusBadge Component

    Purpose:
    Displays a project's, task's, or asset's current status.
    The badge color changes depending on the status.

    Properties:
    - status: The status being displayed.
    - className: Optional extra Tailwind classes.
*/

// defines the information StatusBadge receives
interface StatusBadgeProps {
    status: BadgeStatus;
    className?: string;
}

// defines the StatusBadge component and makes it available to other files
export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
    return (
        <span
            className={`inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${statusStyles[status]} ${className}`}
        >
            {status}
        </span>
    );
}

/*
    PriorityBadge Component

    Purpose:
    Displays the priority level of a task.
    The text color changes depending on the priority.

    Properties:
    - priority: The priority level being displayed.
*/

// defines the information PriorityBadge receives
interface PriorityBadgeProps {
    priority: TaskPriority;
}

// defines the PriorityBadge component and makes it available to other files
export function PriorityBadge({ priority }: PriorityBadgeProps) {
    return <span className={`text-sm font-medium ${priorityStyles[priority]}`}>{priority}</span>;
}

/*
    TaskStateIcon Component

    Purpose:
    Displays the icon in front of a task in a list:
    a green check when completed, an amber lock when blocked, otherwise an empty circle.

    Properties:
    - status: The task's status.
    - blocked: Whether the task is waiting on unfinished tasks.
    - size: The icon's size in pixels.
*/

// defines the information TaskStateIcon receives
interface TaskStateIconProps {
    status: TaskStatus;
    blocked: boolean;
    size: number;
}

// defines the TaskStateIcon component and makes it available to other files
export function TaskStateIcon({ status, blocked, size }: TaskStateIconProps) {
    if (status === "Completed") {
        return <CheckCircle2 size={size} aria-label="Completed" className="shrink-0 text-green-400" />;
    }

    if (blocked) {
        return <Lock size={size} aria-label="Blocked" className="shrink-0 text-amber-400" />;
    }

    return <Circle size={size} className="shrink-0 text-slate-500" />;
}

/*
    BlockedBadge Component

    Purpose:
    Displays a "Blocked" label for a task that is waiting on unfinished tasks.
*/

// defines the BlockedBadge component and makes it available to other files
export function BlockedBadge() {
    return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
            <Lock size={12} />
            Blocked
        </span>
    );
}