/*
    Dashboard.tsx

    Purpose:
    Displays the FrameForge dashboard: an overview of all projects and tasks.

    Responsibilities:
    - Calculate and display workspace statistics.
    - Display project cards and their progress.
    - Display the nearest upcoming deadlines.
    - Display, search, and filter the task list.
*/

// imports React's useState hook for storing the task filters
import { useState } from "react";

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import {
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    Circle,
    Clock3,
    FolderKanban,
    ListTodo,
    Plus,
    TriangleAlert,
} from "lucide-react";

// imports the Project and Task types and the lists of task statuses and priorities
import { TASK_PRIORITIES, TASK_STATUSES, type Project, type Task } from "../data/projects";

// imports the date helper functions
import { addDays, formatDate, getTodayISO } from "../utils/dates";

// imports the task helper functions
import { countTasksByStatus, getTaskProjectName } from "../utils/tasks";

// imports the shared statistic card
import StatCard from "../components/StatCard";

// imports the shared status and priority badges
import { PriorityBadge, StatusBadge } from "../components/Badges";

// imports the project card
import ProjectCard from "../components/ProjectCard";

// defines the information this component receives from App.tsx
interface DashboardProps {
    projects: Project[];
    tasks: Task[];
    search: string;
    onNewProject: () => void;
    onEditProject: (project: Project) => void;
    onDeleteProject: (project: Project) => void;
    onNewTask: () => void;
    onEditTask: (task: Task) => void;
    onDeleteTask: (task: Task) => void;
}

// defines the Dashboard component
function Dashboard({
    projects,
    tasks,
    search,
    onNewProject,
    onEditProject,
    onDeleteProject,
    onNewTask,
    onEditTask,
    onDeleteTask,
}: DashboardProps) {
    // stores the currently selected task filters
    const [statusFilter, setStatusFilter] = useState("All");
    const [priorityFilter, setPriorityFilter] = useState("All");
    const [projectFilter, setProjectFilter] = useState("All");

        // calculates the number of active projects
    const activeProjects = projects.filter((project) => project.status === "Active").length;

    // selects the 4 newest projects that are not archived, newest first
    // new projects are added to the end of the list, so the last 4 are the newest
    const recentProjects = projects
        .filter((project) => project.status !== "Archived")
        .slice(-4)
        .reverse();

    // calculates the number of completed tasks
    const completedTasks = countTasksByStatus(tasks, "Completed");

    // calculates the number of tasks currently in progress
    const inProgressTasks = countTasksByStatus(tasks, "In Progress");

    // retrieves today's date and the date 7 days from now in "YYYY-MM-DD" format
    const today = getTodayISO();
    const nextWeek = addDays(today, 7);

    // formats today's date for the dashboard heading (e.g. "FRIDAY, DECEMBER 4, 2026")
    const todayHeading = new Date()
        .toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
        })
        .toUpperCase();

    // identifies tasks that are overdue and not yet completed
    // "YYYY-MM-DD" dates can be compared directly as text
    const overdueTasks = tasks.filter(
        (task) => task.dueDate < today && task.status !== "Completed",
    );

    // identifies unfinished tasks due within the next 7 days
    const upcomingTasks = tasks.filter(
        (task) => task.dueDate >= today && task.dueDate <= nextWeek && task.status !== "Completed",
    );

    // sorts upcoming tasks so the earliest deadline comes first
    const sortedUpcomingTasks = [...upcomingTasks].sort((taskA, taskB) =>
        taskA.dueDate.localeCompare(taskB.dueDate),
    );

    // filters tasks based on the search text and the selected filters
    const filteredTasks = tasks.filter((task) => {
        // checks whether the task's title or description matches the search text
        const searchText = search.toLowerCase();
        const matchesSearch =
            task.title.toLowerCase().includes(searchText) ||
            task.description.toLowerCase().includes(searchText);

        // checks whether the task matches the selected status
        const matchesStatus = statusFilter === "All" || task.status === statusFilter;

        // checks whether the task matches the selected priority
        const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;

        // checks whether the task belongs to the selected project
        const matchesProject = projectFilter === "All" || task.projectId === projectFilter;

        // only displays tasks that match every active filter
        return matchesSearch && matchesStatus && matchesPriority && matchesProject;
    });

    return (
        // main container for the dashboard page
        <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
            {/* Welcome Message and Page Introduction */}
            <section className="flex items-center justify-between">
                <div>
                    <p className="mb-2 text-sm text-violet-400">{todayHeading}</p>

                    <h2 className="text-3xl font-bold tracking-tight">Welcome back!</h2>

                    <p className="mt-2 text-sm text-slate-400">
                        Here's what's happening with your creative projects.
                    </p>
                </div>

                {/* New Project Button */}
                <button
                    onClick={onNewProject}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
                >
                    <Plus size={18} />
                    New Project
                </button>
            </section>

            {/* OVERVIEW CARDS: Displays Important Workspace Statistics */}
            <section className="grid grid-cols-6 gap-5">
                {/* Active Projects Statistic */}
                <StatCard
                    title="Active Projects"
                    value={activeProjects}
                    description="Currently in production"
                    icon={<FolderKanban size={20} />}
                    color="violet"
                />

                {/* Total Tasks Statistic */}
                <StatCard
                    title="Total Tasks"
                    value={tasks.length}
                    description="Across all projects"
                    icon={<ListTodo size={20} />}
                    color="blue"
                />

                {/* Completed Tasks Statistic */}
                <StatCard
                    title="Completed Tasks"
                    value={completedTasks}
                    description="Successfully finished"
                    icon={<CheckCircle2 size={20} />}
                    color="green"
                />

                {/* In-Progress Tasks Statistic */}
                <StatCard
                    title="In Progress"
                    value={inProgressTasks}
                    description="Currently being worked on"
                    icon={<Clock3 size={20} />}
                    color="orange"
                />

                {/* Overdue Tasks Statistic */}
                <StatCard
                    title="Overdue Tasks"
                    value={overdueTasks.length}
                    description="Past their due date"
                    icon={<TriangleAlert size={20} />}
                    color="red"
                />

                {/* Upcoming Deadlines Statistic */}
                <StatCard
                    title="Upcoming Deadlines"
                    value={upcomingTasks.length}
                    description="Due within 7 days"
                    icon={<CalendarDays size={20} />}
                    color="blue"
                />
            </section>

            {/* PROJECTS SECTION: Displays User's Current Projects */}
            <section>
                {/* Section Heading and Link to All Projects */}
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-semibold">Recent Projects</h3>
                        <p className="mt-1 text-sm text-slate-500">Keep track of your creative work.</p>
                    </div>

                    <Link
                        to="/projects"
                        className="flex items-center gap-1 text-sm text-violet-400 transition hover:text-violet-300"
                    >
                        View all projects
                        <ArrowUpRight size={16} />
                    </Link>
                </div>

                {/* generates one project card for each recent project */}
                <div className="grid grid-cols-2 gap-5">
                    {recentProjects.map((project) => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            tasks={tasks.filter((task) => task.projectId === project.id)}
                            onEdit={() => onEditProject(project)}
                            onDelete={() => onDeleteProject(project)}
                        />
                    ))}
                </div>

                {/* displays a message when there are no projects to show */}
                {recentProjects.length === 0 && (
                    <div className="rounded-2xl border border-white/10 bg-[#191A25] px-6 py-10 text-center text-sm text-slate-500">
                        No projects yet. Create one to get started!
                    </div>
                )}
            </section>

            {/* UPCOMING DEADLINES: Displays Tasks Approaching Their Due Dates */}
            <section>
                {/* Section Heading */}
                <div className="mb-5">
                    <h3 className="text-xl font-semibold">Upcoming Deadlines</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Keep an eye on the tasks that need your attention.
                    </p>
                </div>

                {/* Upcoming Deadlines Container */}
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* generates a row for each upcoming task, showing the 5 nearest deadlines */}
                    {sortedUpcomingTasks.slice(0, 5).map((task) => (
                        <div
                            key={task.id}
                            className="flex items-center justify-between gap-5 border-b border-white/5 px-6 py-5 last:border-0"
                        >
                            {/* Task Information */}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-200">
                                    {task.title}
                                </p>

                                <p className="mt-1 truncate text-xs text-slate-500">
                                    {getTaskProjectName(task, projects)}
                                </p>
                            </div>

                            {/* Task Priority */}
                            <div className="shrink-0">
                                <PriorityBadge priority={task.priority} />
                            </div>

                            {/* Task Due Date */}
                            <div className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
                                <CalendarDays size={15} />
                                Due {formatDate(task.dueDate)}
                            </div>
                        </div>
                    ))}

                    {/* displays a message when there are no upcoming deadlines */}
                    {sortedUpcomingTasks.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            No upcoming deadlines. You're all caught up!
                        </div>
                    )}
                </div>
            </section>

            {/* TASK SECTION: Displays Simplified Task Overview */}
            <section>
                {/* Task Section Heading and Actions */}
                <div className="mb-5 flex items-center justify-between">
                    {/* Task Section Introduction */}
                    <div>
                        <h3 className="text-xl font-semibold">Task Overview</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            A look at your recent tasks and priorities.
                        </p>
                    </div>

                    {/* New Task Button */}
                    <button
                        onClick={onNewTask}
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
                    >
                        <Plus size={18} />
                        New Task
                    </button>
                </div>

                {/* TASK FILTERS: Allows users to narrow down the displayed tasks */}
                <div className="mb-4 flex flex-wrap gap-3">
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
                </div>

                {/* Task List Container */}
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* Task Heading */}
                    <div className="grid grid-cols-[2fr_1.5fr_1fr_310px] border-b border-white/10 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span className="pl-[30px] text-left">Task</span>
                        <span>Project</span>
                        <span>Priority</span>
                        <span>Status</span>
                    </div>

                    {/* generates one row for every task that matches the current filters */}
                    {filteredTasks.map((task) => (
                        <div
                            key={task.id}
                            className="grid grid-cols-[2fr_1.5fr_1fr_310px] items-center border-b border-white/5 px-6 py-5 last:border-0"
                        >
                            {/* Task Name and Due Date */}
                            <div className="flex items-center gap-3">
                                {task.status === "Completed" ? (
                                    <CheckCircle2 size={18} className="text-green-400" />
                                ) : (
                                    <Circle size={18} className="text-slate-500" />
                                )}

                                <div>
                                    <p className="text-sm font-medium">{task.title}</p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Due {formatDate(task.dueDate)}
                                    </p>
                                </div>
                            </div>

                            {/* Associated Project */}
                            <span className="text-sm text-slate-400">
                                {getTaskProjectName(task, projects)}
                            </span>

                            {/* Task Priority Badge */}
                            <PriorityBadge priority={task.priority} />

                            {/* Task Status and Actions */}
                            <div className="grid grid-cols-[150px_auto_auto] items-center gap-4">
                                {/* Task Status Badge */}
                                <StatusBadge status={task.status} className="w-full" />

                                {/* Edit Task Button */}
                                <button
                                    onClick={() => onEditTask(task)}
                                    className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-300"
                                >
                                    Edit
                                </button>

                                {/* Delete Task Button */}
                                <button
                                    onClick={() => onDeleteTask(task)}
                                    className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:border-red-500/50 hover:bg-red-500/10"
                                >
                                    Delete
                                </button>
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

            {/* Footer */}
            <footer className="border-t border-white/10 pt-6 text-center text-xs text-slate-600">
                FrameForge © 2026. Your creative workspace.
            </footer>
        </div>
    );
}

// makes the Dashboard component available to other files
export default Dashboard;