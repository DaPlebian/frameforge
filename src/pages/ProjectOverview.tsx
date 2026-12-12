/*
    ProjectOverview.tsx

    Purpose:
    Displays the Overview tab of a project's page.

    Responsibilities:
    - Calculate and display the project's task statistics and progress.
    - Display the project's start date and deadline.
    - Display the tasks associated with the project.
    - Display the project's most recent activity.

    How It Works:
    - ProjectDetails.tsx finds the project and shares it through its '<Outlet />'.
    - 'useOutletContext' reads that shared information, so this tab needs no props.
*/

// imports the router tools for links and reading the information shared by the project page
import { Link, useOutletContext } from "react-router";

// imports icons from the Lucide React library
import { CalendarDays, CheckCircle2, Clock3, ListTodo } from "lucide-react";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the task helper functions
import { countTasksByStatus, getCompletionPercentage } from "../utils/tasks";

// imports the shared statistic card
import StatCard from "../components/StatCard";

// imports the shared status, priority badges, and the task state icon
import { PriorityBadge, StatusBadge, TaskStateIcon } from "../components/Badges";

// imports the helper that checks whether a task is blocked
import { isTaskBlocked } from "../utils/dependencies";

// imports the activity history list
import ActivityFeed from "../components/ActivityFeed";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the ProjectOverview component
function ProjectOverview() {
    // reads the project, its tasks, and its activity history from the project page
    const { project, tasks, activities } = useOutletContext<ProjectOutletContext>();

    // calculates the project's task statistics
    const completedTasks = countTasksByStatus(tasks, "Completed");
    const inProgressTasks = countTasksByStatus(tasks, "In Progress");
    const progress = getCompletionPercentage(tasks);

    return (
        // container for the overview tab
        <div className="space-y-9">
            {/* PROJECT OVERVIEW: Statistics and Progress */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {/* Total Task Statistic */}
                <StatCard
                    title="Total Tasks"
                    value={tasks.length}
                    description="In this project"
                    icon={<ListTodo size={20} />}
                    color="blue"
                />

                {/* Completed Task Statistic */}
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
            </section>

            {/* PROJECT PROGRESS: Completion Percentage and Dates */}
            <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Project Progress</h3>

                    <span className="text-lg font-semibold text-violet-300">{progress}%</span>
                </div>

                {/* Progress Bar */}
                <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                {/* Project Dates */}
                <div className="mt-5 flex items-center gap-6 text-sm text-slate-400">
                    <span className="flex items-center gap-2">
                        <CalendarDays size={16} />
                        Start: {formatDate(project.startDate)}
                    </span>

                    <span className="flex items-center gap-2">
                        <CalendarDays size={16} />
                        Deadline: {formatDate(project.deadline)}
                    </span>
                </div>
            </section>

            {/* PROJECT TASKS: Displays Tasks Associated With This Project */}
            <section>
                {/* Section Heading */}
                <div className="mb-5">
                    <h3 className="text-xl font-semibold">Project Tasks</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Tasks currently associated with this project.
                    </p>
                </div>

                {/* Task List Container */}
                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* generates a row for each project task */}
                    {tasks.map((task) => (
                        <Link
                            key={task.id}
                            to={`/projects/${project.id}/tasks/${task.id}`}
                            className="group grid min-w-[520px] grid-cols-[1fr_100px_150px] items-center gap-5 border-b border-white/5 px-6 py-5 transition last:border-0 hover:bg-white/5"
                        >
                            {/* Task Information */}
                            <div className="flex items-center gap-3">
                                <TaskStateIcon
                                    status={task.status}
                                    blocked={isTaskBlocked(task, tasks)}
                                    size={18}
                                />

                                <div>
                                    <p className="text-sm font-medium text-slate-200 transition group-hover:text-violet-300">
                                        {task.title}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                        Due {formatDate(task.dueDate)}
                                    </p>
                                </div>
                            </div>

                            {/* Task Priority */}
                            <PriorityBadge priority={task.priority} />

                            {/* Task Status */}
                            <StatusBadge status={task.status} />
                        </Link>
                    ))}

                    {/* displays a message when the project has no tasks */}
                    {tasks.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            No tasks have been added to this project yet.
                        </div>
                    )}
                </div>
            </section>

            {/* RECENT ACTIVITY: The Latest Changes in This Project */}
            <section>
                {/* Section Heading */}
                <div className="mb-5">
                    <h3 className="text-xl font-semibold">Recent Activity</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        The latest changes to this project.
                    </p>
                </div>

                {/* the 10 newest entries (no project names needed: they're all from this project) */}
                <ActivityFeed activities={activities.slice(0, 10)} />
            </section>
        </div>
    );
}

// makes the ProjectOverview component available to other files
export default ProjectOverview;