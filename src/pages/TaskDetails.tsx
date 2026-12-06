/*
    TaskDetails.tsx

    Purpose:
    Displays a dedicated details page for an individual task within
    a selected project.

    Responsibilities:
    - Find the task whose ID is in the address and display its title, project, and stage.
    - Display the task's description, unique ID, priority level, current status, start date, and due date.
    - Allow the task to be edited or deleted.
    - Provide navigation back to the parent project page.
*/

// imports icons and the icon type from the Lucide React Library
import {
    AlignLeft,
    ArrowLeft,
    CalendarDays,
    CalendarPlus,
    CheckCircle2,
    Circle,
    Clock3,
    Eye,
    Flag,
    FolderKanban,
    Hash,
    Layers,
    Pencil,
    RotateCcw,
    Trash2,
    type LucideIcon,
} from "lucide-react";

// imports the router tools for links, redirects, and reading the address
import { Link, Navigate, useParams } from "react-router";

// imports the message shown when the task cannot be found
import NotFound from "../components/NotFound";

// imports the Project, Stage, Task, and TaskStatus types
import type { Project, Stage, Task, TaskStatus } from "../data/projects";

// imports the task stage name helper
import { getTaskStageName } from "../utils/tasks";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the shared status and priority badges
import { PriorityBadge, StatusBadge } from "../components/Badges";

// maps every task status to the icon shown beside it
const statusIcons: Record<TaskStatus, LucideIcon> = {
    "Not Started": Circle,
    "In Progress": Clock3,
    "Under Review": Eye,
    "Revision Required": RotateCcw,
    Completed: CheckCircle2,
};

// defines the information this component receives from App.tsx
interface TaskDetailsProps {
    projects: Project[];
    stages: Stage[];
    tasks: Task[];
    onEditTask: (task: Task) => void;
    onDeleteTask: (task: Task) => void;
}

// defines the TaskDetails component
function TaskDetails({ projects, stages, tasks, onEditTask, onDeleteTask }: TaskDetailsProps) {
    // reads the project and task IDs from the address (e.g. /projects/3f2b.../tasks/9a4d...)
    const { projectId, taskId } = useParams();

    // finds the task and the project it belongs to
    const task = tasks.find((item) => item.id === taskId);
    const project = projects.find((item) => item.id === task?.projectId);

    // displays a message when no task has this ID
    if (!task || !project) {
        return (
            <NotFound
                title="Task not found"
                message="This task may have been deleted, or the link may be incorrect."
            />
        );
    }

    // moves to the correct address if the task now belongs to a different project
    if (task.projectId !== projectId) {
        return <Navigate to={`/projects/${task.projectId}/tasks/${task.id}`} replace />;
    }

    // formats the task's due date for display (e.g. "December 5, 2026")
    const formattedDueDate = formatDate(task.dueDate, "long");

    // formats the task's start date for display (e.g. "November 30, 2026")
    const formattedStartDate = formatDate(task.startDate, "long");

    // selects the icon that matches the task's status
    const StatusIcon = statusIcons[task.status];

    return (
        // main container for the task details page
        <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
            {/* PAGE HEADER: Navigation and Task Information */}
            <section>
                {/* Return to Project Link */}
                <Link
                    to={`/projects/${project.id}`}
                    className="mb-6 flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Project
                </Link>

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
                            onClick={() => onEditTask(task)}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10 hover:text-violet-300"
                        >
                            <Pencil size={14} />
                            Edit
                        </button>

                        {/* Delete Task Button */}
                        <button
                            onClick={() => onDeleteTask(task)}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                        >
                            <Trash2 size={14} />
                            Delete
                        </button>
                    </div>
                </div>
            </section>

            {/* TASK DESCRIPTION: What the Task Involves */}
            <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                    <AlignLeft size={18} className="text-slate-500" />
                    Description
                </h3>

                {/* displays the description, or a message when there isn't one */}
                {task.description ? (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                        {task.description}
                    </p>
                ) : (
                    <p className="text-sm text-slate-500">No description has been added yet.</p>
                )}
            </section>

            {/* TASK INFORMATION: ID, Project, Priority, Status, and Dates */}
            <section className="space-y-6 rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <h3 className="text-lg font-semibold">Task Information</h3>

                <div className="grid grid-cols-2 gap-6">
                    {/* Task ID */}
                    <div className="flex items-start gap-3">
                        <Hash size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Task ID</p>
                            {/* shows the first 8 characters of the ID, which is enough to tell tasks apart */}
                            <p className="font-mono text-sm uppercase text-slate-200">
                                #{task.id.slice(0, 8)}
                            </p>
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

                    {/* Production Stage */}
                    <div className="flex items-start gap-3">
                        <Layers size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Stage</p>
                            <p className="text-sm text-slate-200">
                                {getTaskStageName(task, stages)}
                            </p>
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

                    {/* Task Start Date */}
                    <div className="flex items-start gap-3">
                        <CalendarPlus size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Start Date</p>
                            <p className="text-sm text-slate-200">{formattedStartDate}</p>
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
