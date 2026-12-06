/*
    ProjectDetails.tsx

    Purpose:
    Displays the dedicated overview page for an individual project.

    Responsibilities:
    - Display the selected project's information.
    - Calculate and display project progress.
    - Display project task statistics.
    - Display tasks associated with the selected project.
    - Provide navigation back to the dashboard.
*/

// imports React's useState hook for storing the selected task
import { useState } from "react";

// imports icons from the Lucide React library
import { ArrowLeft, CalendarDays, CheckCircle2, Circle, Clock3, ListTodo } from "lucide-react";

// imports the task details page
import TaskDetails from "./TaskDetails";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the task helper functions
import { countTasksByStatus, getCompletionPercentage } from "../utils/tasks";

// imports the shared statistic card
import StatCard from "../components/StatCard";

// imports the shared status and priority badges
import { PriorityBadge, StatusBadge } from "../components/Badges";

// imports the Project and Task types
import type { Project, Task } from "../data/projects";

// defines the information this component receives from App.tsx
interface ProjectDetailsProps {
    project: Project;
    tasks: Task[];
    onBack: () => void;
    onEditTask: (task: Task) => void;
    onDeleteTask: (task: Task) => void;
}

// defines the ProjectDetails component
function ProjectDetails({ project, tasks, onBack, onEditTask, onDeleteTask }: ProjectDetailsProps) {
    // stores the ID of the task currently being viewed
    const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

    // retrieves the selected task from this project's current tasks
    // only the ID is stored, so the details page always shows the latest version of the task
    const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;

    // calculates the project's task statistics
    const completedTasks = countTasksByStatus(tasks, "Completed");
    const inProgressTasks = countTasksByStatus(tasks, "In Progress");
    const progress = getCompletionPercentage(tasks);

    // displays the selected task's details page
    if (selectedTask) {
        return (
            <TaskDetails
                task={selectedTask}
                project={project}
                onBack={() => setSelectedTaskId(null)}
                onEdit={() => onEditTask(selectedTask)}
                onDelete={() => onDeleteTask(selectedTask)}
            />
        );
    }

    return (
        // main container for the project details page
        <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
            {/* PAGE HEADER: Navigation and Project Information */}
            <section>
                {/* Return to Dashboard Button */}
                <button
                    onClick={onBack}
                    className="mb-6 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Dashboard
                </button>

                {/* Project Heading */}
                <div className="flex items-start justify-between">
                    <div>
                        <p className="mb-2 text-sm text-violet-400">{project.category}</p>

                        <h2 className="text-3xl font-bold tracking-tight">{project.name}</h2>

                        <p className="mt-2 text-sm text-slate-400">{project.description}</p>
                    </div>

                    {/* Project Status */}
                    <StatusBadge status={project.status} />
                </div>
            </section>

            {/* PROJECT OVERVIEW: Statistics and Progress */}
            <section className="grid grid-cols-3 gap-5">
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
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* generates a row for each project task */}
                    {tasks.map((task) => (
                        <button
                            key={task.id}
                            onClick={() => setSelectedTaskId(task.id)}
                            className="group grid w-full grid-cols-[1fr_100px_150px] items-center gap-5 border-b border-white/5 px-6 py-5 text-left transition last:border-0 hover:bg-white/5"
                        >
                            {/* Task Information */}
                            <div className="flex items-center gap-3">
                                {task.status === "Completed" ? (
                                    <CheckCircle2 size={18} className="text-green-400" />
                                ) : (
                                    <Circle size={18} className="text-slate-500" />
                                )}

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
                        </button>
                    ))}

                    {/* displays a message when the project has no tasks */}
                    {tasks.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            No tasks have been added to this project yet.
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}

// makes the ProjectDetails component available to other files
export default ProjectDetails;
