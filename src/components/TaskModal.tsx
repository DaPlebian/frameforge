/*
    TaskModal.tsx

    Purpose:
    Provides a form for creating new FrameForge tasks.

    Responsibilities:
    - Collect task information from the user.
    - Allow the user to associate a task with a project.
    - Set task priority and status.
    - Format the task due date.
    - Send the completed task information back to App.tsx.

    This component does not directly modify the task list.
    App.tsx is responsible for adding the new task.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports the Task and Project interfaces
import type { Task, Project } from "../data/projects";

// defines the information this component receives from App.tsx
interface TaskModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the completed task information back to App.tsx
    onSave: (task: Omit<Task, "id">) => void;

    // provides the available projects for the dropdown menu
    projects: Project[];

    /*
       When creating a task, it won't be provided, so the form start emppty.
       When editing a task, we'll pass the selected task, so the form starts with 
       its existing information
    */

    initialTask?: Task;
}

// defines the task creation component
function TaskModal({
    onClose,
    onSave,
    projects,
    initialTask,
}: TaskModalProps) {

    // stores the task information currently entered into the form
    const [title, setTitle] = useState(
        initialTask?.title ?? ""
    );

    const [projectId, setProjectId] = useState(
        initialTask?.projectId ?? projects[0]?.id ?? 0
    );

    const [priority, setPriority] = useState<Task["priority"]>(
        initialTask?.priority ?? "Medium");

    const [status, setStatus] = useState<Task["status"]>(
        initialTask?.status ?? "To Do");

    const [dueDate, setDueDate] = useState(() => {
        if (initialTask) {
            // converts the displayed date back into an input-compatible date
            const currentYear = new Date().getFullYear();
            const parsedDate = new Date(
                `${initialTask.dueDate} ${currentYear}`
            );

            if (!isNaN(parsedDate.getTime())) {
                return [
                    parsedDate.getFullYear(),
                    String(parsedDate.getMonth() + 1).padStart(2, "0"),
                    String(parsedDate.getDate()).padStart(2, "0"),
                ].join("-");
            }
        }

        return "";
    });

    // converts the date input into a readable format
    function formatDueDate(date: string): string {
        const [year, month, day] = date.split("-").map(Number);

        // creates a local date to avoid timezone-related date changes
        const formattedDate = new Date(year, month - 1, day);

        return formattedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
        });
    }

    // handles the form when the user submits it
    function handleSubmit(event: FormEvent<HTMLFormElement>) {

        // prevents the browser from refreshing the page
        event.preventDefault();

        // makes sure the task has a title and an associated project
        if (!title.trim() || projects.length === 0) return;

        // sends the completed task information back to App.tsx
        onSave({
            title: title.trim(),
            projectId: projectId,
            priority: priority,
            status: status,
            dueDate: formatDueDate(dueDate),
        });
    }

    return (
        /*
            Modal Background:
            Covers the screen and places the creation form in the center.
        */

        <div className = "fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5">

            {/* Task Creation Form */}
            <form
                onSubmit = {handleSubmit}
                className = "w-full max-w-lg rounded-2xl border border-white/10 bg-[#191A25] p-7 shadow-2xl"
            >

                {/* Modal Heading */}
                <div className = "mb-6 flex items-center justify-between">
                    <div>
                        <h2 className = "text-2xl font-bold text-white">
                            {initialTask ? "Edit Task" : "New Task"}
                        </h2>

                        <p className = "mt-1 text-sm text-slate-400">
                            Add a task to one of your creative projects.
                        </p>
                    </div>

                    {/* Close Button */}
                    <button
                        type = "button"
                        onClick = {onClose}
                        className = "rounded-lg px-3 py-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                {/* Task Title */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Task Title
                    </label>

                    <input
                        type = "text"
                        value = {title}
                        onChange = {(event) => setTitle(event.target.value)}
                        placeholder = "Enter task title..."
                        required
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Associated Project */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Associated Project
                    </label>

                    <select
                        value = {projectId}
                        onChange = {(event) => setProjectId(Number(event.target.value))}
                        required
                        disabled = {projects.length === 0}
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 disabled:opacity-50"
                    >
                        {projects.length === 0 ? (
                            <option value = {0}>No projects available</option>
                        ) : (
                            projects.map((project) => (
                                <option key = {project.id} value = {project.id}>
                                    {project.name}
                                </option>
                            ))
                        )}
                    </select>

                    {projects.length === 0 && (
                        <p className = "mt-2 text-xs text-red-400">
                            Create a project before adding a task.
                        </p>
                    )}
                </div>

                {/* Task Priority */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Priority
                    </label>

                    <select
                        value = {priority}
                        onChange = {(event) => setPriority(event.target.value as Task["priority"])}
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        <option value = "Low">Low</option>
                        <option value = "Medium">Medium</option>
                        <option value = "High">High</option>
                    </select>
                </div>

                {/* Task Status */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Status
                    </label>

                    <select
                        value = {status}
                        onChange = {(event) => setStatus(event.target.value as Task["status"])}
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        <option value = "To Do">To Do</option>
                        <option value = "In Progress">In Progress</option>
                        <option value = "Completed">Completed</option>
                    </select>
                </div>

                {/* Task Due Date */}
                <div className = "mb-7">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Due Date
                    </label>

                    <input
                        type = "date"
                        value = {dueDate}
                        onChange = {(event) => setDueDate(event.target.value)}
                        required
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Form Action Buttons */}
                <div className = "flex justify-end gap-3">

                    {/* Cancel Button */}
                    <button
                        type = "button"
                        onClick = {onClose}
                        className = "rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
                    >
                        Cancel
                    </button>

                    {/* Submit Button */}
                    <button
                        type = "submit"
                        disabled = {projects.length === 0}
                        className = "rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {initialTask ? "Save Changes" : "Create Task"}
                    </button>

                </div>
            </form>
        </div>
    );
}

export default TaskModal;

/*
    ***HOW IT WORKS***
    - Project Dropdown: Uses 'projects.map' to automatically generate an optoin for
      every available project.

    - Numeric Project ID: 'Number(event.target.value)' converts the dropdown's
      selected value into a number, keeping it compatible with the 'Task' interface.
    
    - Default Values: New tasks begin with 'Medium' priority and 'To Do' status.

    - Date Formatting: Converts the HTML date intput into the same abbreviated
      month / day format used by the sample tasks.

    - Parent Communication: 'onSave()' sends the information back to 'App.tsx', where
      the task will actually be added.
*/