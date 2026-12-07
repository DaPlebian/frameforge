/*
    TaskModal.tsx

    Purpose:
    Provides a form for creating and editing FrameForge tasks.

    Responsibilities:
    - Collect task information from the user.
    - Pre-fill the form when an existing task is being edited.
    - Allow the user to associate the task with a project and one of its production stages.
    - Set the task's description, priority, status, start date, and due date.
    - Send the completed task information back to App.tsx.

    How It Works:
    - The project dropdown uses 'projects.map' to generate one option per project.
    - New tasks start with 'Medium' priority and 'Not Started' status.

    This component does not directly modify the task list.
    App.tsx is responsible for adding or updating the task.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports the Project, Stage, and Task interfaces and the lists of statuses and priorities
import {
    TASK_PRIORITIES,
    TASK_STATUSES,
    type Project,
    type Stage,
    type Task,
} from "../data/projects";

// imports the helper that finds a project's stages in pipeline order
import { getProjectStages } from "../utils/stages";

// imports the helper that returns today's date
import { getTodayISO } from "../utils/dates";

// defines the information this component receives from App.tsx
interface TaskModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the completed task information back to App.tsx
    onSave: (task: Omit<Task, "id">) => void;

    // provides the available projects for the dropdown menu
    projects: Project[];

    // provides every production stage, so the chosen project's stages can be listed
    stages: Stage[];

    // existing task being edited (undefined when creating a new task)
    initialTask?: Task;
}

// defines the TaskModal component
function TaskModal({ onClose, onSave, projects, stages, initialTask }: TaskModalProps) {
    // stores the task information currently entered into the form
    const [title, setTitle] = useState(initialTask?.title ?? "");

    const [description, setDescription] = useState(initialTask?.description ?? "");

    const [projectId, setProjectId] = useState(initialTask?.projectId ?? projects[0]?.id ?? "");

    // stores the chosen stage's ID ("" means no stage, since a dropdown's value must be text)
    const [stageId, setStageId] = useState(initialTask?.stageId ?? "");

    // finds the chosen project's stages, in pipeline order, for the stage dropdown
    const projectStages = getProjectStages(stages, projectId);

    const [priority, setPriority] = useState<Task["priority"]>(initialTask?.priority ?? "Medium");

    const [status, setStatus] = useState<Task["status"]>(initialTask?.status ?? "Not Started");

    // stores the start date, which defaults to today for new tasks
    const [startDate, setStartDate] = useState(initialTask?.startDate ?? getTodayISO());

    // stores the due date in "YYYY-MM-DD" format, which the date input uses directly
    const [dueDate, setDueDate] = useState(initialTask?.dueDate ?? "");

    // checks whether the due date comes before the start date
    // "YYYY-MM-DD" dates can be compared directly as text
    const datesInvalid = startDate !== "" && dueDate !== "" && dueDate < startDate;

    // handles the form when the user submits it
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        // makes sure the task has a title and an associated project
        if (!title.trim() || projects.length === 0 || datesInvalid) return;

        // sends the completed task information back to App.tsx
        onSave({
            title: title.trim(),
            description: description.trim(),
            projectId,
            // saves the chosen stage, or null when "No stage" is selected
            stageId: stageId || null,
            // keeps the task's dependencies, unless it moved to a different project
            // (Phase 12.2 replaces this with a checklist for choosing item)
            dependsOn:
                initialTask && initialTask.projectId === projectId ? initialTask.dependsOn : [],
            priority,
            status,
            startDate,
            dueDate,
        });
    }

    return (
        /*
            Modal Background:
            Covers the screen and places the form in the center.
        */

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5">
            {/* Task Form */}
            <form
                onSubmit={handleSubmit}
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#191A25] p-7 shadow-2xl"
            >
                {/* Modal Heading */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white">
                            {initialTask ? "Edit Task" : "New Task"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            {initialTask
                                ? "Update your task information."
                                : "Add a task to one of your creative projects."}
                        </p>
                    </div>

                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-3 py-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                {/* Task Title */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Task Title
                    </label>

                    <input
                        type="text"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Enter task title..."
                        required
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Task Description */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Description
                    </label>

                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Describe the task (optional)..."
                        rows={3}
                        className="w-full resize-none rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Associated Project */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Associated Project
                    </label>

                    <select
                        value={projectId}
                        onChange={(event) => {
                            // changes the project and clears the stage, since stages belong to one project
                            setProjectId(event.target.value);
                            setStageId("");
                        }}
                        required
                        disabled={projects.length === 0}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 disabled:opacity-50"
                    >
                        {projects.length === 0 ? (
                            <option value="">No projects available</option>
                        ) : (
                            projects.map((project) => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))
                        )}
                    </select>

                    {projects.length === 0 && (
                        <p className="mt-2 text-xs text-red-400">
                            Create a project before adding a task.
                        </p>
                    )}
                </div>

                {/* Production Stage */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Production Stage
                    </label>

                    <select
                        value={stageId}
                        onChange={(event) => setStageId(event.target.value)}
                        disabled={projectStages.length === 0}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 disabled:opacity-50"
                    >
                        <option value="">No stage</option>

                        {projectStages.map((stage, index) => (
                            <option key={stage.id} value={stage.id}>
                                {index + 1}. {stage.name}
                            </option>
                        ))}
                    </select>

                    {/* displays a message when the chosen project has no stages */}
                    {projects.length > 0 && projectStages.length === 0 && (
                        <p className="mt-2 text-xs text-slate-500">
                            This project doesn't have any stages yet.
                        </p>
                    )}
                </div>

                {/* Task Priority */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Priority
                    </label>

                    <select
                        value={priority}
                        onChange={(event) => setPriority(event.target.value as Task["priority"])}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        {TASK_PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>
                                {priority}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Task Status */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">Status</label>

                    <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value as Task["status"])}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        {TASK_STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Task Dates */}
                <div className="mb-7">
                    <div className="grid grid-cols-2 gap-4">
                        {/* Start Date */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Start Date
                            </label>

                            <input
                                type="date"
                                value={startDate}
                                onChange={(event) => setStartDate(event.target.value)}
                                required
                                className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                            />
                        </div>

                        {/* Due Date */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Due Date
                            </label>

                            <input
                                type="date"
                                value={dueDate}
                                min={startDate}
                                onChange={(event) => setDueDate(event.target.value)}
                                required
                                className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                            />
                        </div>
                    </div>

                    {/* displays a message when the due date is before the start date */}
                    {datesInvalid && (
                        <p className="mt-2 text-xs text-red-400">
                            The due date can't be before the start date.
                        </p>
                    )}
                </div>

                {/* Form Action Buttons */}
                <div className="flex justify-end gap-3">
                    {/* Cancel Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
                    >
                        Cancel
                    </button>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={projects.length === 0 || datesInvalid}
                        className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {initialTask ? "Save Changes" : "Create Task"}
                    </button>
                </div>
            </form>
        </div>
    );
}

// makes the TaskModal component available to other files
export default TaskModal;
