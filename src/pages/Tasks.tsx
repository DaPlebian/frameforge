/*
    Tasks.tsx

    Purpose:
    Displays the user's tasks across all of their projects.

    Responsibilities:
    - Show the tasks assigned to the signed-in user, or everyone's, or the unassigned ones.
    - Search tasks using the text entered into the header's search bar.
    - Filter tasks by status, priority, and project.
    - Show who each task is assigned to.
    - Display the matching tasks, nearest due date first.
    - Allow tasks to be created, edited, and deleted.
*/

// imports React's useState hook for storing the task filters
import { useState } from "react";

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import { Plus } from "lucide-react";

// imports the Project, Stage, and Task types and the lists of task statuses and priorities
import {
    TASK_PRIORITIES,
    TASK_STATUSES,
    type Project,
    type ProjectMember,
    type Stage,
    type Task,
} from "../data/projects";

// imports the hook that reads the signed-in user
import { useCurrentUser } from "../data/user";

// imports the helper that checks the user's role on a project
import { hasProjectRole } from "../utils/roles";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the task project, stage, and assignee name helpers
import { getTaskAssigneeName, getTaskProjectName, getTaskStageName } from "../utils/tasks";

// imports the avatar and name of a task's assignee
import AssigneeTag from "../components/AssigneeTag";

// imports the shared status, priority badges, and the task state icon
import { PriorityBadge, StatusBadge, TaskStateIcon } from "../components/Badges";

// imports the helper that checks whether a task is blocked
import { isTaskBlocked } from "../utils/dependencies";

// defines the information this component receives from App.tsx
interface TasksProps {
    projects: Project[];
    stages: Stage[];
    tasks: Task[];
    members: ProjectMember[];
    search: string;
    onNewTask: () => void;
    onEditTask: (task: Task) => void;
    onDeleteTask: (task: Task) => void;
}

// defines the Tasks component
function Tasks({
    projects,
    stages,
    tasks,
    members,
    search,
    onNewTask,
    onEditTask,
    onDeleteTask,
}: TasksProps) {
    // reads the signed-in user, to find the tasks assigned to them
    const currentUser = useCurrentUser();

    // returns true if the user can change tasks in the given project (Contributor or higher)
    function canEditTasks(projectId: string) {
        return hasProjectRole(members, projectId, currentUser?.id, "contributor");
    }

    // true if there is at least one project the user can add tasks to
    const canAddTasks = projects.some((project) => canEditTasks(project.id));

    // stores the currently selected task filters
    // the page starts on the user's own tasks ("Mine"); "All" shows everyone's, "Unassigned" nobody's
    const [assigneeFilter, setAssigneeFilter] = useState("Mine");
    const [statusFilter, setStatusFilter] = useState("All");
    const [priorityFilter, setPriorityFilter] = useState("All");
    const [projectFilter, setProjectFilter] = useState("All");

    // converts the search text to lowercase once, so it can be compared with every task
    const searchText = search.toLowerCase();

    // filters tasks based on the search text and the selected filters,
    // then sorts them so the nearest due date comes first
    const filteredTasks = tasks
        .filter((task) => {
            // checks whether the task's title or description matches the search text
            const matchesSearch =
                task.title.toLowerCase().includes(searchText) ||
                task.description.toLowerCase().includes(searchText);

            // checks whether the task matches the selected status
            const matchesStatus = statusFilter === "All" || task.status === statusFilter;

            // checks whether the task matches the selected priority
            const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;

            // checks whether the task belongs to the selected project
            const matchesProject = projectFilter === "All" || task.projectId === projectFilter;

            // checks whether the task is assigned to the selected person (or to nobody)
            const matchesAssignee =
                assigneeFilter === "All" ||
                (assigneeFilter === "Mine" && task.assigneeId === currentUser?.id) ||
                (assigneeFilter === "Unassigned" && task.assigneeId === null);

            // only displays tasks that match every active filter
            return (
                matchesSearch &&
                matchesStatus &&
                matchesPriority &&
                matchesProject &&
                matchesAssignee
            );
        })
        .sort((taskA, taskB) => taskA.dueDate.localeCompare(taskB.dueDate));

    return (
        // main container for the tasks page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* PAGE HEADER: Title and New Task Button */}
            <section className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">My Tasks</h2>

                    <p className="mt-2 text-sm text-slate-400">
                        The tasks assigned to you, across all of your projects.
                    </p>
                </div>

                {/* New Task Button: hidden if the user can't add tasks to any project */}
                {canAddTasks && (
                    <button
                        onClick={onNewTask}
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
                    >
                        <Plus size={18} />
                        New Task
                    </button>
                )}
            </section>

            {/* TASK LIST: Filters and the Matching Tasks */}
            <section>
                {/* TASK FILTERS: Allows users to narrow down the displayed tasks */}
                <div className="mb-4 flex flex-wrap items-center gap-3">
                    {/* Assignee Filter */}
                    <select
                        value={assigneeFilter}
                        onChange={(event) => setAssigneeFilter(event.target.value)}
                        className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                    >
                        <option value="Mine">Assigned to Me</option>
                        <option value="All">Everyone's Tasks</option>
                        <option value="Unassigned">Unassigned</option>
                    </select>

                    {/* Status Filter */}
                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                    >
                        <option value="All">All Statuses</option>

                        {TASK_STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>

                    {/* Priority Filter */}
                    <select
                        value={priorityFilter}
                        onChange={(event) => setPriorityFilter(event.target.value)}
                        className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                    >
                        <option value="All">All Priorities</option>

                        {TASK_PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>
                                {priority} Priority
                            </option>
                        ))}
                    </select>

                    {/* Project Filter */}
                    <select
                        value={projectFilter}
                        onChange={(event) => setProjectFilter(event.target.value)}
                        className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                    >
                        <option value="All">All Projects</option>

                        {projects.map((project) => (
                            <option key={project.id} value={project.id}>
                                {project.name}
                            </option>
                        ))}
                    </select>

                    {/* Number of Matching Tasks */}
                    <span className="ml-auto text-sm text-slate-500">
                        Showing {filteredTasks.length} of {tasks.length} tasks
                    </span>
                </div>

                {/* Task List Container */}
                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* Task Heading */}
                    <div className="grid min-w-[1000px] grid-cols-[2fr_1.5fr_1.3fr_1fr_310px] border-b border-white/10 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span className="pl-[30px] text-left">Task</span>
                        <span>Project / Stage</span>
                        <span>Assigned To</span>
                        <span>Priority</span>
                        <span>Status</span>
                    </div>

                    {/* generates one row for every task that matches the current filters */}
                    {filteredTasks.map((task) => (
                        <div
                            key={task.id}
                            className="grid min-w-[1000px] grid-cols-[2fr_1.5fr_1.3fr_1fr_310px] items-center border-b border-white/5 px-6 py-5 last:border-0"
                        >
                            {/* Task Name and Due Date: the name links to the task's details page */}
                            <div className="flex items-center gap-3">
                                <TaskStateIcon
                                    status={task.status}
                                    blocked={isTaskBlocked(task, tasks)}
                                    size={18}
                                />

                                <div>
                                    <Link
                                        to={`/projects/${task.projectId}/tasks/${task.id}`}
                                        className="text-sm font-medium transition hover:text-violet-300"
                                    >
                                        {task.title}
                                    </Link>

                                    <p className="mt-1 text-xs text-slate-500">
                                        Due {formatDate(task.dueDate)}
                                    </p>
                                </div>
                            </div>

                            {/* Associated Project and Stage */}
                            <div>
                                <p className="text-sm text-slate-400">
                                    {getTaskProjectName(task, projects)}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                    {getTaskStageName(task, stages)}
                                </p>
                            </div>

                            {/* Task Assignee */}
                            <AssigneeTag name={getTaskAssigneeName(task, members)} />

                            {/* Task Priority Badge */}
                            <PriorityBadge priority={task.priority} />

                            {/* Task Status and Actions */}
                            <div className="grid grid-cols-[150px_auto_auto] items-center gap-4">
                                {/* Task Status Badge */}
                                <StatusBadge status={task.status} className="w-full" />

                                {/* Edit and Delete Buttons: only for Contributors and higher */}
                                {canEditTasks(task.projectId) && (
                                    <>
                                        <button
                                            onClick={() => onEditTask(task)}
                                            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-300"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => onDeleteTask(task)}
                                            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:border-red-500/50 hover:bg-red-500/10"
                                        >
                                            Delete
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* displays a message when no tasks match the current filters */}
                    {filteredTasks.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            No tasks found. Try changing your search or filters.
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}

// makes the Tasks component available to other files
export default Tasks;