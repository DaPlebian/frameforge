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

// imports icon from the Lucide React Library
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

// defines the information this component receives from ProjectDetails.tsx
interface TaskDetailsProps {
    task: Task;
    project: Project;
    onClose: () => void;
}

// defines the TaskDetails component
function TaskDetails({ task, project, onClose }: TaskDetailsProps) {
    // determines the color of the priority badge
    const priorityColor =
        task.priority === "High"
            ? "bg-red-500/10 text-red-400 border-red-500/20"
            : task.priority === "Medium"
              ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
              : "bg-green-500/10 text-green-400 border-green-500/20";

    // determines the color of the status badge
    const statusColor =
        task.status === "Completed"
            ? "bg-green-500/10 text-green-400 border-green-500/20"
            : task.status === "In Progress"
              ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
              : "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";

    // formats the task's due date for display
    const formattedDueDate = task.dueDate
        ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
          })
        : "No due date set";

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

                            <span
                                className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-medium ${priorityColor}`}
                            >
                                {task.priority}
                            </span>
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

                            <span
                                className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-medium ${statusColor}`}
                            >
                                {task.status}
                            </span>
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