/*
    TaskModal.tsx

    Purpose:
    Provides a form for creating and editing FrameForge tasks.

    Responsibilities:
    - Collect task information from the user.
    - Pre-fill the form when an existing task is being edited.
    - Allow the user to associate the task with a project and one of its production stages.
    - Let the user assign the task to one of the project's members.
    - Let the user choose the tasks this one depends on, without creating a loop.
    - Set the task's description, priority, status, start date, and due date.
    - Send the completed task information back to App.tsx.

    How It Works:
    - The project dropdown uses 'projects.map' to generate one option per project.
    - New tasks start with 'Medium' priority and 'Not Started' status, assigned to the signed-in user.
    - An existing task's project can't be changed, because its links belong to that project.
    - Tasks that already wait on this task are shown but can't be chosen as its dependencies.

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
    type ProjectMember,
    type Stage,
    type Task,
} from "../data/projects";

// imports the hook that reads the signed-in user
import { useCurrentUser } from "../data/user";

// imports the helper that finds a project's stages in pipeline order
import { getProjectStages } from "../utils/stages";

// imports the helper that finds every task waiting on a task
import { getAllDependents } from "../utils/dependencies";

// imports the helper that sorts tasks with unfinished ones first
import { sortUnfinishedFirst } from "../utils/tasks";

// imports the helper that returns today's date
import { getTodayISO } from "../utils/dates";

// defines the information this component receives from App.tsx
interface TaskModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the completed task information back to App.tsx
    onSave: (task: Omit<Task, "id" | "revision">) => void;

    // provides the available projects for the dropdown menu
    projects: Project[];

    // provides every production stage, so the chosen project's stages can be listed
    stages: Stage[];

    // provides every task, so the chosen project's tasks can be offered as dependencies
    tasks: Task[];

    // provides every project member, so the chosen project's members can be offered as assignees
    members: ProjectMember[];

    // existing task being edited (undefined when creating a new task)
    initialTask?: Task;
}

// defines the TaskModal component
function TaskModal({
    onClose,
    onSave,
    projects,
    stages,
    tasks,
    members,
    initialTask,
}: TaskModalProps) {
    // reads the signed-in user, who new tasks are assigned to
    const currentUser = useCurrentUser();

    // stores the task information currently entered into the form
    const [title, setTitle] = useState(initialTask?.title ?? "");

    const [description, setDescription] = useState(initialTask?.description ?? "");

    const [projectId, setProjectId] = useState(initialTask?.projectId ?? projects[0]?.id ?? "");

    // stores the chosen stage's ID ("" means no stage, since a dropdown's value must be text)
    const [stageId, setStageId] = useState(initialTask?.stageId ?? "");

    // finds the chosen project's stages, in pipeline order, for the stage dropdown
    const projectStages = getProjectStages(stages, projectId);

    // stores the assignee's user ID ("" means nobody); new tasks start with the signed-in user
    const [assigneeId, setAssigneeId] = useState(
        initialTask ? (initialTask.assigneeId ?? "") : (currentUser?.id ?? ""),
    );

    // finds the chosen project's members, sorted by name, for the assignee dropdown
    const projectMembers = members
        .filter((member) => member.projectId === projectId)
        .sort((memberA, memberB) => memberA.name.localeCompare(memberB.name));

    // stores the IDs of the tasks this task depends on
    const [dependsOn, setDependsOn] = useState<string[]>(initialTask?.dependsOn ?? []);

    // finds the IDs of the tasks that already wait on this task (choosing one would create a loop)
    // a new task has no ID yet, so nothing can be waiting on it
    const loopTaskIds = initialTask ? getAllDependents(initialTask, tasks).map((task) => task.id) : [];

    // finds the other tasks in the chosen project, unfinished first, to offer as dependencies
    const dependencyOptions = sortUnfinishedFirst(
        tasks.filter((task) => task.projectId === projectId && task.id !== initialTask?.id),
    );

    // adds a task to the dependencies, or removes it if it was already chosen
    function toggleDependency(taskId: string) {
        setDependsOn((currentIds) =>
            currentIds.includes(taskId)
                ? currentIds.filter((id) => id !== taskId)
                : [...currentIds, taskId],
        );
    }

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
            // saves the chosen member, or null when "Unassigned" is selected
            assigneeId: assigneeId || null,
            // saves the tasks chosen in the "Depends On" checklist
            dependsOn,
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

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5">
            {/* Task Form */}
            <form
                onSubmit={handleSubmit}
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#191A25] p-5 shadow-2xl sm:p-7"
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
                            // changes the project and clears the stage, since both belong to one project
                            setProjectId(event.target.value);
                            setStageId("");
                            setDependsOn([]);
                            // the signed-in user belongs to every project they can choose
                            setAssigneeId(currentUser?.id ?? "");
                        }}
                        required
                        disabled={projects.length === 0 || initialTask !== undefined}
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

                    {/* explains why the project can't be changed while editing */}
                    {initialTask && (
                        <p className="mt-2 text-xs text-slate-500">
                            A task stays in the project it was created in.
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

                {/* Assignee */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Assigned To
                    </label>

                    <select
                        value={assigneeId}
                        onChange={(event) => setAssigneeId(event.target.value)}
                        disabled={projectMembers.length === 0}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 disabled:opacity-50"
                    >
                        <option value="">Unassigned</option>

                        {projectMembers.map((member) => (
                            <option key={member.userId} value={member.userId}>
                                {member.userId === currentUser?.id
                                    ? `${member.name} (you)`
                                    : member.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Task Dependencies */}
                <fieldset className="mb-5">
                    <legend className="mb-1 text-sm font-medium text-slate-300">Depends On</legend>

                    <p className="mb-2 text-xs text-slate-500">
                        Tasks that must be completed before this one can start.
                    </p>

                    {dependencyOptions.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-slate-500">
                            This project has no other tasks to depend on.
                        </p>
                    ) : (
                        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-[#11121A] p-2">
                            {/* generates one checkbox for each task in the project */}
                            {dependencyOptions.map((task) => {
                                // checks whether choosing this task would create a loop
                                const createsLoop = loopTaskIds.includes(task.id);

                                return (
                                    <label
                                        key={task.id}
                                        className={`flex items-center gap-3 rounded-lg px-2 py-2 text-sm ${
                                            createsLoop
                                                ? "cursor-not-allowed opacity-50"
                                                : "cursor-pointer hover:bg-white/5"
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={dependsOn.includes(task.id)}
                                            onChange={() => toggleDependency(task.id)}
                                            disabled={createsLoop}
                                            className="h-4 w-4 shrink-0 accent-violet-500"
                                        />

                                        <span className="min-w-0 flex-1 truncate text-slate-200">
                                            {task.title}
                                        </span>

                                        {/* explains why a task can't be chosen, or shows its status */}
                                        <span className="shrink-0 text-xs text-slate-500">
                                            {createsLoop ? "Waits on this task" : task.status}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    )}

                    {/* displays how many tasks are chosen */}
                    {dependsOn.length > 0 && (
                        <p className="mt-2 text-xs text-slate-500">
                            {dependsOn.length} {dependsOn.length === 1 ? "task" : "tasks"} selected
                        </p>
                    )}
                </fieldset>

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
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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