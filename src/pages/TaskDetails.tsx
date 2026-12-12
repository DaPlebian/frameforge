/*
    TaskDetails.tsx

    Purpose:
    Displays a dedicated details page for an individual task within
    a selected project.

    Responsibilities:
    - Find the task whose ID is in the address and display its title, project, and stage.
    - Display the task's description, unique ID, assignee, priority level, current status, start date, and due date.
    - Display the tasks this task depends on, the tasks it is blocking, and warn when it is blocked.
    - List the assets used in this task, linking to each one.
    - Display the task's comments and let the user add new ones.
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
    FolderOpen,
    Hash,
    Layers,
    Link2,
    Lock,
    Pencil,
    RotateCcw,
    Trash2,
    UserRound,
    type LucideIcon,
} from "lucide-react";

// imports the router tools for links, redirects, and reading the address
import { Link, Navigate, useParams } from "react-router";

// imports the message shown when the task cannot be found
import NotFound from "../components/NotFound";

// imports the data types
import type {
    Asset,
    Comment,
    CommentDetails,
    Project,
    ProjectMember,
    Stage,
    Task,
    TaskStatus,
} from "../data/projects";

// imports the hook that reads the signed-in user, and the helper that checks their role
import { useCurrentUser } from "../data/user";
import { hasProjectRole } from "../utils/roles";

// imports the comment section and the helper that finds a task's comments
import CommentSection from "../components/CommentSection";
import { getComments } from "../utils/comments";

// imports the asset thumbnail (its newest image, or its category icon)
import AssetThumbnail from "../components/AssetThumbnail";

// imports the helper that finds an asset's newest version
import { getLatestVersion } from "../utils/assets";

// imports the task stage name, assignee name, and sorting helpers
import { getTaskAssigneeName, getTaskStageName, sortUnfinishedFirst } from "../utils/tasks";

// imports the avatar and name of a task's assignee
import AssigneeTag from "../components/AssigneeTag";

// imports the dependency helper functions
import {
    getBlockingTasks,
    getDependencies,
    getDependents,
    isTaskBlocked,
} from "../utils/dependencies";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the shared status, priority badges, and the task state icon
import { PriorityBadge, StatusBadge, TaskStateIcon } from "../components/Badges";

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
    assets: Asset[];
    comments: Comment[];
    members: ProjectMember[];
    onEditTask: (task: Task) => void;
    onDeleteTask: (task: Task) => void;
    onAddComment: (details: CommentDetails) => void;
    onDeleteComment: (commentId: string) => void;
}

// defines the information a dependency list receives
interface DependencyListProps {
    title: string;
    description: string;
    emptyMessage: string;

    // the tasks shown in this list
    listedTasks: Task[];

    // every task, so each listed task can be checked for being blocked
    allTasks: Task[];
}

// defines a list of related tasks, where each task links to its details page
function DependencyList({
    title,
    description,
    emptyMessage,
    listedTasks,
    allTasks,
}: DependencyListProps) {
    return (
        <div>
            {/* List Heading */}
            <h4 className="text-sm font-medium text-slate-200">{title}</h4>
            <p className="mt-1 text-xs text-slate-500">{description}</p>

            {/* displays the tasks, or a message when there are none */}
            {listedTasks.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-slate-500">
                    {emptyMessage}
                </p>
            ) : (
                <ul className="mt-3 space-y-1">
                    {listedTasks.map((item) => (
                        <li key={item.id}>
                            <Link
                                to={`/projects/${item.projectId}/tasks/${item.id}`}
                                className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/5"
                            >
                                <TaskStateIcon
                                    status={item.status}
                                    blocked={isTaskBlocked(item, allTasks)}
                                    size={16}
                                />

                                <span className="min-w-0 flex-1 truncate text-sm text-slate-200 transition group-hover:text-violet-300">
                                    {item.title}
                                </span>

                                <StatusBadge status={item.status} className="shrink-0" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// defines the TaskDetails component
function TaskDetails({
    projects,
    stages,
    tasks,
    assets,
    comments,
    members,
    onEditTask,
    onDeleteTask,
    onAddComment,
    onDeleteComment,
}: TaskDetailsProps) {

    // reads the project and task IDs from the address (e.g. /projects/3f2b.../tasks/9a4d...)
    const { projectId, taskId } = useParams();

    // finds the task and the project it belongs to
    const task = tasks.find((item) => item.id === taskId);
    const project = projects.find((item) => item.id === task?.projectId);

    // reads the signed-in user; only Contributors and higher can edit or delete the task
    const currentUser = useCurrentUser();
    const canEdit = hasProjectRole(members, task?.projectId, currentUser?.id, "contributor");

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

    // finds the tasks this task waits on, and the tasks waiting on it, unfinished first
    const dependencies = sortUnfinishedFirst(getDependencies(task, tasks));
    const dependents = sortUnfinishedFirst(getDependents(task, tasks));

    // finds the dependencies that are not completed yet, and whether the task is blocked
    const blockingTasks = getBlockingTasks(task, tasks);
    const blocked = isTaskBlocked(task, tasks);

    // finds the assets used in this task
    const relatedAssets = assets.filter((asset) => asset.taskIds.includes(task.id));

    // summarizes the dependencies for the information grid (e.g. "Waiting on 1 of 2")
    let dependencySummary = "None";

    if (blockingTasks.length > 0) {
        dependencySummary = `Waiting on ${blockingTasks.length} of ${dependencies.length}`;
    } else if (dependencies.length > 0) {
        dependencySummary = `All ${dependencies.length} completed`;
    }

    return (
        // main container for the task details page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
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

                    {/* Task Actions: only for Contributors and higher */}
                    {canEdit && (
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
                    )}
                </div>

                {/* Blocked Notice: only shown while the task waits on unfinished tasks */}
                {blocked && (
                    <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                        <Lock size={18} className="mt-0.5 shrink-0" />

                        <p>
                            This task is blocked. It's waiting on {blockingTasks.length} unfinished{" "}
                            {blockingTasks.length === 1 ? "task" : "tasks"}:{" "}
                            {blockingTasks.map((item) => item.title).join(", ")}.
                        </p>
                    </div>
                )}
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

            {/* TASK INFORMATION: ID, Project, Assignee, Stage, Priority, Status, Dates, and Dependencies */}
            <section className="space-y-6 rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <h3 className="text-lg font-semibold">Task Information</h3>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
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

                    {/* Assignee */}
                    <div className="flex items-start gap-3">
                        <UserRound size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1.5">
                            <p className="text-xs text-slate-500">Assigned To</p>
                            <AssigneeTag name={getTaskAssigneeName(task, members)} />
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

                    {/* Task Dependencies Summary */}
                    <div className="flex items-start gap-3">
                        <Link2 size={18} className="mt-0.5 text-slate-500" />

                        <div className="space-y-1">
                            <p className="text-xs text-slate-500">Dependencies</p>
                            <p className={`text-sm ${blocked ? "text-amber-400" : "text-slate-200"}`}>
                                {dependencySummary}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* TASK DEPENDENCIES: What This Task Waits On, and What Waits On It */}
            <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <h3 className="mb-5 flex items-center gap-2 text-lg font-semibold">
                    <Link2 size={18} className="text-slate-500" />
                    Dependencies
                </h3>

                <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <DependencyList
                        title="Depends On"
                        description="Tasks that must be completed before this one can start."
                        emptyMessage="This task doesn't depend on any other tasks."
                        listedTasks={dependencies}
                        allTasks={tasks}
                    />

                    <DependencyList
                        title="Blocking"
                        description="Tasks waiting for this one to be completed."
                        emptyMessage="No tasks are waiting on this one."
                        listedTasks={dependents}
                        allTasks={tasks}
                    />
                </div>
            </section>

            {/* RELATED ASSETS: The Files Used in This Task */}
            <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
                    <FolderOpen size={18} className="text-slate-500" />
                    Related Assets
                </h3>

                <p className="mb-4 text-xs text-slate-500">
                    The files this task uses. Choose them from an asset's Edit form.
                </p>

                {/* displays the assets, or a message when there are none */}
                {relatedAssets.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-slate-500">
                        No assets are linked to this task yet.
                    </p>
                ) : (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {relatedAssets.map((asset) => (
                            <li key={asset.id}>
                                <Link
                                    to={`/projects/${asset.projectId}/assets/${asset.id}`}
                                    className="group flex items-center gap-3 rounded-xl border border-white/5 px-3 py-3 transition hover:border-white/15 hover:bg-white/[0.03]"
                                >
                                    <AssetThumbnail asset={asset} size={16} className="h-9 w-9" />

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-slate-200 transition group-hover:text-violet-300">
                                            {asset.name}
                                        </p>

                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {asset.category} · v{getLatestVersion(asset)?.number}
                                        </p>
                                    </div>

                                    <StatusBadge status={asset.status} className="shrink-0" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* COMMENTS: The Task's Discussion */}
            <CommentSection
                comments={getComments(comments, "task", task.id)}
                onAddComment={(text) =>
                    onAddComment({ projectId: task.projectId, targetType: "task", targetId: task.id, text })
                }
                onDeleteComment={onDeleteComment}
            />
        </div>
    );
}

// makes the TaskDetails component available to other files
export default TaskDetails;