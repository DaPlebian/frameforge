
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

import { useState } from "react";

// imports icons from the Lucide React library
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Circle,
    Clock3,
    ListTodo,
} from "lucide-react";

import TaskDetails from "./TaskDetails";

// imports the Project and Task types
import type { Project, Task } from "../data/projects";

// describes the information this component needs
interface ProjectDetailsProps {
    project: Project;
    tasks: Task[];
    onBack: () => void;
}

// main Project Details component
function ProjectDetails({
    project,
    tasks,
    onBack,
}: ProjectDetailsProps) {

    // stores the task currently selected by the user
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);

    // calculates the number of completed tasks
    const completedTasks = tasks.filter(
        (task) => task.status === "Completed"
    ).length;

    // calculates the project's completion percentage
    const progress = tasks.length === 0
        ? 0
        : Math.round((completedTasks / tasks.length) * 100);

    // calculates the number of tasks currently in progress
    const inProgressTasks = tasks.filter(
        (task) => task.status === "In Progress"
    ).length;

    // displays the selected task's details page
    if (selectedTask) {
        return (
            <TaskDetails
                task = {selectedTask}
                project = {project}
                onClose = {() => setSelectedTask(null)}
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
                    onClick = {onBack}
                    className = "mb-6 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size = {18} />
                    Back to Dashboard
                </button>

                {/* Project Heading */}
                <div className = "flex items-start justify-between">

                    <div>
                        <p className = "mb-2 text-sm text-violet-400">
                            {project.category}
                        </p>

                        <h2 className = "text-3xl font-bold tracking-tight">
                            {project.name}
                        </h2>

                        <p className = "mt-2 text-sm text-slate-400">
                            {project.description}
                        </p>
                    </div>

                    {/* Project Status */}
                    <span className = "rounded-full bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-400">
                        {project.status}
                    </span>

                </div>
            </section>

            {/* PROJECT OVERVIEW: Statistics and Progress */}
            <section className = "grid grid-cols-3 gap-5">

                {/* Total Tasks */}
                <div className = "rounded-2xl border border-white/10 bg-[#191A25] p-6">
                    <div className = "mb-4 flex items-center gap-3 text-slate-400">
                        <ListTodo size = {20} />
                        <span className = "text-sm">Total Tasks</span>
                    </div>

                    <p className = "text-3xl font-bold">
                        {tasks.length}
                    </p>
                </div>

                {/* Completed Tasks */}
                <div className = "rounded-2xl border border-white/10 bg-[#191A25] p-6">
                    <div className = "mb-4 flex items-center gap-3 text-slate-400">
                        <CheckCircle2 size = {20} />
                        <span className = "text-sm">Completed Tasks</span>
                    </div>

                    <p className = "text-3xl font-bold">
                        {completedTasks}
                    </p>
                </div>

                {/* In-Progress Tasks */}
                <div className = "rounded-2xl border border-white/10 bg-[#191A25] p-6">
                    <div className = "mb-4 flex items-center gap-3 text-slate-400">
                        <Clock3 size = {20} />
                        <span className = "text-sm">In Progress</span>
                    </div>

                    <p className = "text-3xl font-bold">
                        {inProgressTasks}
                    </p>
                </div>

            </section>

            {/* PROJECT PROGRESS */}
            <section className = "rounded-2xl border border-white/10 bg-[#191A25] p-6">

                <div className = "mb-3 flex items-center justify-between">
                    <h3 className = "text-lg font-semibold">
                        Project Progress
                    </h3>

                    <span className = "text-lg font-semibold text-violet-300">
                        {progress}%
                    </span>
                </div>

                {/* Progress Bar */}
                <div className = "h-3 overflow-hidden rounded-full bg-white/10">
                    <div
                        className = "h-full rounded-full bg-violet-500 transition-all"
                        style = {{ width: `${progress}%` }}
                    />
                </div>

                {/* Project Deadline */}
                <div className = "mt-5 flex items-center gap-2 text-sm text-slate-400">
                    <CalendarDays size = {16} />
                    Deadline: {project.deadline}
                </div>

            </section>

            {/* PROJECT TASKS: Displays Tasks Associated With This Project */}
            <section>

                {/* Section Heading */}
                <div className = "mb-5">
                    <h3 className = "text-xl font-semibold">
                        Project Tasks
                    </h3>

                    <p className = "mt-1 text-sm text-slate-500">
                        Tasks currently associated with this project.
                    </p>
                </div>

                {/* Task List Container */}
                <div className = "overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">

                    {/* Generates a row for each project task */}
                    {tasks.map((task) => (

                        <div
                            key = {task.id}
                            onClick ={() => setSelectedTask(task)}
                            className = "grid grid-cols-[1fr_100px_120px] items-center gap-5 border-b border-white/5 px-6 py-5 last:border-0"
                        >

                            {/* Task Information */}
                            <div className = "flex items-center gap-3">

                                {task.status === "Completed" ? (
                                    <CheckCircle2
                                        size = {18}
                                        className = "text-green-400"
                                    />
                                ) : (
                                    <Circle
                                        size = {18}
                                        className = "text-slate-500"
                                    />
                                )}

                                <div>
                                    <p className = "text-sm font-medium text-slate-200">
                                        {task.title}
                                    </p>

                                    <p className = "mt-1 text-xs text-slate-500">
                                        Due {task.dueDate}
                                    </p>
                                </div>

                            </div>

                            {/* Task Priority */}
                            <span className = {`text-sm font-medium ${
                                task.priority === "High"
                                    ? "text-red-400"
                                    : task.priority === "Medium"
                                        ? "text-yellow-400"
                                        : "text-slate-400"
                            }`}>
                                {task.priority}
                            </span>

                            {/* Task Status */}
                            <span className = {`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-medium ${
                                task.status === "Completed"
                                    ? "bg-green-500/10 text-green-400"
                                    : task.status === "In Progress"
                                        ? "bg-blue-500/10 text-blue-400"
                                        : "bg-slate-500/10 text-slate-400"
                            }`}>
                                {task.status}
                            </span>

                        </div>

                    ))}

                    {/* Empty State */}
                    {tasks.length === 0 && (
                        <div className = "px-6 py-10 text-center text-sm text-slate-500">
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