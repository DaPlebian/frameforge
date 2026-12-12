/*
    Dashboard.tsx

    Purpose:
    Displays the FrameForge dashboard: an overview of all projects and tasks.

    Responsibilities:
    - Calculate and display workspace statistics.
    - Display project cards and their progress.
    - Display the newest projects and the nearest upcoming deadlines.
    - Display the most recent activity across all projects.
    - Link to the full projects and tasks pages.
*/

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import {
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    Clock3,
    FolderKanban,
    ListTodo,
    Plus,
    TriangleAlert,
} from "lucide-react";

// imports the Activity, Project, and Task types
import type { Activity, Project, ProjectMember, Task } from "../data/projects";

// imports the activity history list
import ActivityFeed from "../components/ActivityFeed";

// imports the date helper functions
import { addDays, formatDate, getTodayISO } from "../utils/dates";

// imports the task helper functions
import { countTasksByStatus, getTaskProjectName } from "../utils/tasks";

// imports the shared statistic card
import StatCard from "../components/StatCard";

// imports the shared priority badge
import { PriorityBadge } from "../components/Badges";

// imports the project card
import ProjectCard from "../components/ProjectCard";

// imports the hook that reads the signed-in user, and the helper that finds their role
import { useCurrentUser } from "../data/user";
import { findProjectRole } from "../utils/roles";

// imports the helper that finds a person's first name
import { getFirstName } from "../utils/users";

// defines the information this component receives from App.tsx
interface DashboardProps {
    userName: string;
    projects: Project[];
    members: ProjectMember[];
    tasks: Task[];
    activities: Activity[];
    onNewProject: () => void;
    onEditProject: (project: Project) => void;
    onDeleteProject: (project: Project) => void;
}

// defines the Dashboard component
function Dashboard({
    userName,
    projects,
    members,
    tasks,
    activities,
    onNewProject,
    onEditProject,
    onDeleteProject,
}: DashboardProps) {
    // reads the signed-in user, to find their role on each project
    const currentUser = useCurrentUser();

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

    return (
        // main container for the dashboard page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* Welcome Message and Page Introduction */}
            <section className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="mb-2 text-sm text-violet-400">{todayHeading}</p>

                    <h2 className="text-3xl font-bold tracking-tight">
                        Welcome back, {getFirstName(userName)}!
                    </h2>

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
            <section className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-6">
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
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h3 className="text-xl font-semibold">Recent Projects</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Keep track of your creative work.
                        </p>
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
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {recentProjects.map((project) => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            tasks={tasks.filter((task) => task.projectId === project.id)}
                            role={findProjectRole(members, project.id, currentUser?.id) ?? "viewer"}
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
                {/* Section Heading and Link to All Tasks */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h3 className="text-xl font-semibold">Upcoming Deadlines</h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Keep an eye on the tasks that need your attention.
                        </p>
                    </div>

                    <Link
                        to="/tasks"
                        className="flex items-center gap-1 text-sm text-violet-400 transition hover:text-violet-300"
                    >
                        View all tasks
                        <ArrowUpRight size={16} />
                    </Link>
                </div>

                {/* Upcoming Deadlines Container */}
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* generates a row for each upcoming task, showing the 5 nearest deadlines */}
                    {sortedUpcomingTasks.slice(0, 5).map((task) => (
                        <Link
                            key={task.id}
                            to={`/projects/${task.projectId}/tasks/${task.id}`}
                            className="group flex items-center justify-between gap-5 border-b border-white/5 px-6 py-5 transition last:border-0 hover:bg-white/5"
                        >
                            {/* Task Information */}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-200 transition group-hover:text-violet-300">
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
                        </Link>
                    ))}

                    {/* displays a message when there are no upcoming deadlines */}
                    {sortedUpcomingTasks.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            No upcoming deadlines. You're all caught up!
                        </div>
                    )}
                </div>
            </section>

            {/* RECENT ACTIVITY: The Latest Changes Across All Projects */}
            <section>
                {/* Section Heading */}
                <div className="mb-5">
                    <h3 className="text-xl font-semibold">Recent Activity</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        The latest changes across your projects.
                    </p>
                </div>

                {/* the 8 newest entries, each with its project's name */}
                <ActivityFeed activities={activities.slice(0, 8)} projects={projects} />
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