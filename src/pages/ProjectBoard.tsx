/*
    ProjectBoard.tsx

    Purpose:
    Displays the Board tab of a project's page: a Kanban board of the project's tasks.

    Responsibilities:
    - Display one column for each task status, in workflow order.
    - Display each task as a card showing its stage, priority, and due date.
    - Highlight tasks that are overdue.

    How It Works:
    - The columns come from TASK_STATUSES, so a new status would get its own column automatically.
    - Phase 11.2 makes the cards draggable between columns.
*/

// imports the router tools for links and reading the information shared by the project page
import { Link, useOutletContext } from "react-router";

// imports icons from the Lucide React library
import { CalendarDays } from "lucide-react";

// imports the shared priority badge
import { PriorityBadge } from "../components/Badges";

// imports the date helper functions
import { formatDate, getTodayISO } from "../utils/dates";

// imports the task helper functions
import { getTaskStageName, sortUnfinishedFirst } from "../utils/tasks";

// imports the list of task statuses and the Stage, Task, and TaskStatus types
import { TASK_STATUSES, type Stage, type Task, type TaskStatus } from "../data/projects";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// maps every task status to the color of the dot beside its column heading
// the colors match the status badges
const columnDotStyles: Record<TaskStatus, string> = {
    "Not Started": "bg-slate-400",
    "In Progress": "bg-blue-400",
    "Under Review": "bg-violet-400",
    "Revision Required": "bg-orange-400",
    Completed: "bg-green-400",
};

// defines the information a board card receives
interface BoardCardProps {
    task: Task;
    stages: Stage[];
    projectId: string;
}

// defines a single task card on the board
function BoardCard({ task, stages, projectId }: BoardCardProps) {
    // checks whether the task is past its due date and not yet completed
    const overdue = task.dueDate < getTodayISO() && task.status !== "Completed";

    return (
        <Link
            to={`/projects/${projectId}/tasks/${task.id}`}
            className="group block rounded-xl border border-white/10 bg-[#191A25] p-4 transition hover:border-violet-500/40"
        >
            {/* Task Title (at most 2 lines) */}
            <p className="line-clamp-2 text-sm font-medium text-slate-200 transition group-hover:text-violet-300">
                {task.title}
            </p>

            {/* Task Stage */}
            <p className="mt-1 truncate text-xs text-slate-500">{getTaskStageName(task, stages)}</p>

            {/* Task Priority and Due Date */}
            <div className="mt-3 flex items-center justify-between gap-2">
                <PriorityBadge priority={task.priority} />

                <span
                    className={`flex items-center gap-1 text-xs ${
                        overdue ? "text-red-400" : "text-slate-500"
                    }`}
                >
                    <CalendarDays size={13} />
                    {formatDate(task.dueDate)}
                </span>
            </div>
        </Link>
    );
}

// defines the information a board column receives
interface BoardColumnProps {
    status: TaskStatus;
    tasks: Task[];
    stages: Stage[];
    projectId: string;
}

// defines a single status column on the board
function BoardColumn({ status, tasks, stages, projectId }: BoardColumnProps) {
    return (
        <div className="flex flex-col">
            {/* Column Heading */}
            <div className="mb-3 flex items-center gap-2 px-1">
                <span className={`h-2 w-2 rounded-full ${columnDotStyles[status]}`} />

                <h4 className="text-sm font-medium text-slate-300">{status}</h4>

                {/* Task Count */}
                <span className="ml-auto rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400">
                    {tasks.length}
                </span>
            </div>

            {/* Column Body */}
            <div className="min-h-40 flex-1 space-y-3 rounded-2xl border border-white/5 bg-white/[0.02] p-3">
                {/* generates one card for each task in this column */}
                {tasks.map((task) => (
                    <BoardCard key={task.id} task={task} stages={stages} projectId={projectId} />
                ))}

                {/* displays a placeholder when the column is empty */}
                {tasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-slate-600">
                        No tasks
                    </div>
                )}
            </div>
        </div>
    );
}

// defines the ProjectBoard component
function ProjectBoard() {
    // reads the project, its stages, and its tasks from the project page
    const { project, stages, tasks } = useOutletContext<ProjectOutletContext>();

    // groups the tasks into one column for each status, earliest due date first
    const columns = TASK_STATUSES.map((status) => ({
        status,
        tasks: sortUnfinishedFirst(tasks.filter((task) => task.status === status)),
    }));

    return (
        // container for the board tab
        <section>
            {/* Section Heading */}
            <div className="mb-5">
                <h3 className="text-xl font-semibold">Task Board</h3>

                <p className="mt-1 text-sm text-slate-500">
                    This project's tasks, grouped by status.
                </p>
            </div>

            {/* Board Columns */}
            <div className="grid grid-cols-5 items-stretch gap-4">
                {columns.map((column) => (
                    <BoardColumn
                        key={column.status}
                        status={column.status}
                        tasks={column.tasks}
                        stages={stages}
                        projectId={project.id}
                    />
                ))}
            </div>
        </section>
    );
}

// makes the ProjectBoard component available to other files
export default ProjectBoard;