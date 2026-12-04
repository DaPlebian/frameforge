/*
    TaskDetails.tsx

    Purpose:
    Displays a dedicated details page for an individual task within
    a selected project.

    Responsibilities:
    - Display the task's title and associated project.
    - Display the task's unique ID, priority level, current status, and due date.
    - Provide navigation back to the parent project page.
*/

// imports icons from the Lucide React Library
import {
    ArrowLeft,
    CalendarDays,
    Circle,
    CheckCircle2,
    Clock3,
    Flag,
    FolderKanban,
    Hash,
} from "lucide-react";

// imports the Project and Task types
import type { Project, Task } from "../data/projects";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the shared status and priority badges
import { PriorityBadge, StatusBadge } from "./Badges";

// defines the information this component receives from ProjectDetails.tsx
interface TaskDetailsProps {
    task: Task;
    project: Project;
    onClose: () => void;
}

// defines the TaskDetails component
function TaskDetails({ task, project, onClose }: TaskDetailsProps) {
    // formats the task's due date for display (e.g. "December 5, 2026")
    const formattedDueDate = formatDate(task.dueDate, "long");

    return (
        <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
            {/* Return to Project Button */}
            <button
                onClick={onClose}
                className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
            >
                <ArrowLeft size={16} />
                Back to Project
            </button>

            {/* PAGE HEADER: Task Title and Associated Project */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <FolderKanban size={16} />
                    <span>{project.name}</span>
                </div>

                <h1 className="text-3xl font-semibold text-white">{task.title}</h1>

                <p className="text-sm text-zinc-500">Task Details</p>
            </div>

            {/* TASK INFORMATION: ID, Project, Priority, Status, and Due Date */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-7 space-y-6">
                <h2 className="text-lg font-medium text-white">Task Information</h2>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Task ID */}
                    <div className="flex items-start gap-3">
                        <Hash size={18} className="mt-0.5 text-zinc-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-zinc-500">Task ID</p>
                            <p className="text-sm text-zinc-200">#{task.id}</p>
                        </div>
                    </div>

                    {/* Associated Project */}
                    <div className="flex items-start gap-3">
                        <FolderKanban size={18} className="mt-0.5 text-zinc-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-zinc-500">Project</p>
                            <p className="text-sm text-zinc-200">{project.name}</p>
                        </div>
                    </div>

                    {/* Task Priority */}
                    <div className="flex items-start gap-3">
                        <Flag size={18} className="mt-0.5 text-zinc-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-zinc-500">Priority</p>

                            <PriorityBadge priority={task.priority} />
                        </div>
                    </div>

                    {/* Task Status */}
                    <div className="flex items-start gap-3">
                        {task.status === "Completed" ? (
                            <CheckCircle2 size={18} className="mt-0.5 text-zinc-500" />
                        ) : task.status === "In Progress" ? (
                            <Clock3 size={18} className="mt-0.5 text-zinc-500" />
                        ) : (
                            <Circle size={18} className="mt-0.5 text-zinc-500" />
                        )}

                        <div className="space-y-1">
                            <p className="text-xs text-zinc-500">Status</p>

                            <StatusBadge status={task.status} />
                        </div>
                    </div>

                    {/* Task Due Date */}
                    <div className="flex items-start gap-3">
                        <CalendarDays size={18} className="mt-0.5 text-zinc-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-zinc-500">Due Date</p>
                            <p className="text-sm text-zinc-200">{formattedDueDate}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// makes the TaskDetails component available to other files
export default TaskDetails;