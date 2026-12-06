/*
    Badges.tsx

    Purpose:
    Provides the shared badges used to display statuses and priorities
    throughout FrameForge.

    Responsibilities:
    - Display project and task statuses with matching colors.
    - Display task priorities with matching colors.
*/

// imports the status and priority types
import type { ProjectStatus, TaskPriority, TaskStatus } from "../data/projects";

/*
    Maps every status to its badge colors.

    'Record<Keys, Value>' describes an object that must have exactly these keys.
    If a new status is added to ProjectStatus or TaskStatus without a color here,
    TypeScript reports an error, so no status can be forgotten.
*/
const statusStyles: Record<ProjectStatus | TaskStatus, string> = {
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
    Displays a project's or task's current status.
    The badge color changes depending on the status.

    Properties:
    - status: The status being displayed.
    - className: Optional extra Tailwind classes.
*/

// defines the information StatusBadge receives
interface StatusBadgeProps {
    status: ProjectStatus | TaskStatus;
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
