/*
    TaskDetails.tsx

    Purpose:
    Displays a dedicated details page for an individual task within
    a selected project.

    Responsibilities:
    - Display the task's title and associated project.
    - Display the task's unique ID, priority level, current status, and due date.
    - Allow the task to be edited or deleted.
    - Provide navigation back to the parent project page.
*/

// imports icons from the Lucide React Library
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Circle,
    Clock3,
    Eye,
    Flag,
    FolderKanban,
    Hash,
    Pencil,
    RotateCcw,
    Trash2,
    type LucideIcon,
} from "lucide-react";

// imports the Project and Task types
import type { Project, Task, TaskStatus } from "../data/projects";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the shared status and priority badges
import { PriorityBadge, StatusBadge } from "./Badges";

// maps every task status to the icon shown beside it
const statusIcons: Record<TaskStatus, LucideIcon> = {
    "Not Started": Circle,
    "In Progress": Clock3,
    "Under Review": Eye,
    "Revision Required": RotateCcw,
    Completed: CheckCircle2,
};

// defines the information this component receives from ProjectDetails.tsx
interface TaskDetailsProps {
    task: Task;
    project: Project;
    onBack: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

// defines the TaskDetails component
function TaskDetails({ task, project, onBack, onEdit, onDelete }: TaskDetailsProps) {
    // formats the task's due date for display (e.g. "December 5, 2026")
    const formattedDueDate = formatDate(task.dueDate, "long");

    // selects the icon that matches the task's status
    const StatusIcon = statusIcons[task.status];

    return (
        // main container for the task details page
        <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
            {/* PAGE HEADER: Navigation and Task Information */}
            <section>
                {/* Return to Project Button */}
                <button
                    onClick={onBack}
                    className="mb-6 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Project
                </button>

                {/* Task Heading and Actions */}
                <div className="flex items-start justify-between">
                    <div>
                        <p className="mb-2 flex items-center gap-2 text-sm text-violet-400">
                            <FolderKanban size={16} />
                            {project.name}
                        </p>

                        <h2 className="text-3xl font-bold tracking-tight">{task.title}</h2>

                        <p className="mt-2 text-sm text-slate-400">Task Details</p>
                    </div>

                    {/* Task Actions */}
                    <div className="flex items-center gap-2">
                        {/* Edit Task Button */}
                        <button
                            onClick={onEdit}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10 hover:text-violet-300"
                        >
                            <Pencil size={14} />
                            Edit
                        </button>

                        {/* Delete Task Button */}
                        <button
                            onClick={onDelete}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                        >
                            <Trash2 size={14} />
                            Delete
                        </button>
                    </div>
                </div>
            </section>

            {/* TASK INFORMATION: ID, Project, Priority, Status, and Due Date */}
            <section className="space-y-6 rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <h3 className="text-lg font-semibold">Task Information</h3>

                <div className="grid grid-cols-2 gap-6">
                    {/* Task ID */}
                    <div className="flex items-start gap-3">
                        <Hash size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Task ID</p>
                            <p className="text-sm text-slate-200">#{task.id}</p>
                        </div>
                    </div>

                    {/* Associated Project */}
                    <div className="flex items-start gap-3">
                        <FolderKanban size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Project</p>
                            <p className="text-sm text-slate-200">{project.name}</p>
                        </div>
                    </div>

                    {/* Task Priority */}
                    <div className="flex items-start gap-3">
                        <Flag size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Priority</p>
                            <PriorityBadge priority={task.priority} />
                        </div>
                    </div>

                    {/* Task Status */}
                    <div className="flex items-start gap-3">
                        <StatusIcon size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Status</p>
                            <StatusBadge status={task.status} />
                        </div>
                    </div>

                    {/* Task Due Date */}
                    <div className="flex items-start gap-3">
                        <CalendarDays size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Due Date</p>
                            <p className="text-sm text-slate-200">{formattedDueDate}</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

// makes the TaskDetails component available to other files
export default TaskDetails;
