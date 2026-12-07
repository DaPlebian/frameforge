/*
    ProjectPipeline.tsx

    Purpose:
    Displays the Pipeline tab of a project's page.

    Responsibilities:
    - Display the project's stages as a connected pipeline, colored by status.
    - Display a card for each stage with its progress and its tasks.
    - Display the project's tasks that are not in any stage.
    - Let the user add, edit, reorder, and delete stages.

    How It Works:
    - Each stage's status and progress are worked out from its tasks, never saved.
    - Tasks are listed with unfinished work first.
*/

// imports React's useState hook
import { useState } from "react";

// imports the router tools for links and reading the information shared by the project page
import { Link, useOutletContext } from "react-router";

// imports icons from the Lucide React library
import {
    Check,
    ChevronLeft,
    ChevronRight,
    Pencil,
    Plus,
    Trash2,
    type LucideIcon,
} from "lucide-react";

// imports the stage modal used for adding and editing stages
import StageModal from "../components/StageModal";

// imports the shared delete confirmation dialog
import ConfirmDialog from "../components/ConfirmDialog";

// imports the shared status badge and the task state icon
import { StatusBadge, TaskStateIcon } from "../components/Badges";

// imports the helper the checks whether a task is blocked
import { isTaskBlocked } from "../utils/dependencies";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the task helper functions
import { countTasksByStatus, getCompletionPercentage, sortUnfinishedFirst } from "../utils/tasks";

// imports the stage helper functions and the StageStatus type
import { getStageStatus, getStageTasks, type StageStatus } from "../utils/stages";

// imports the Stage, StageDetails, and Task types
import type { Stage, StageDetails, Task } from "../data/projects";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// maps every stage status to the colors of its circle in the pipeline
const nodeStyles: Record<StageStatus, string> = {
    "Not Started": "border-white/15 bg-[#191A25] text-slate-500",
    "In Progress": "border-violet-500 bg-[#191A25] text-violet-300",
    Completed: "border-green-500 bg-green-500 text-white",
};

// maps every stage status to the color the connecting line starts with when leaving that stage
const lineStartStyles: Record<StageStatus, string> = {
    "Not Started": "from-white/15",
    "In Progress": "from-violet-500",
    Completed: "from-green-500",
};

// maps every stage status to the color the connecting line ends with when reaching that stage
const lineEndStyles: Record<StageStatus, string> = {
    "Not Started": "to-white/15",
    "In Progress": "to-violet-500",
    Completed: "to-green-500",
};

// defines the information the stage task list receives
interface StageTaskListProps {
    tasks: Task[];
    projectId: string;

    // the IDs of the project's blocked tasks
    blockedTaskIds: Set<string>;
}

// defines a compact list of tasks, where each task links to its details page
function StageTaskList({ tasks, projectId, blockedTaskIds }: StageTaskListProps) {
    // displays a message when there are no tasks to list
    if (tasks.length === 0) {
        return <p className="py-4 text-center text-xs text-slate-500">No tasks in this stage yet.</p>;
    }

    return (
        <ul className="space-y-1">
            {tasks.map((task) => (
                <li key={task.id}>
                    <Link
                        to={`/projects/${projectId}/tasks/${task.id}`}
                        className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/5"
                    >
                        {/* Task Completion Icon: completed, blocked, or open */}
                        <TaskStateIcon
                            status={task.status}
                            blocked={blockedTaskIds.has(task.id)}
                            size={16}
                        />

                        {/* Task Title (crossed out when completed) */}
                        <span
                            className={`min-w-0 flex-1 truncate text-sm transition group-hover:text-violet-300 ${
                                task.status === "Completed"
                                    ? "text-slate-500 line-through"
                                    : "text-slate-200"
                            }`}
                        >
                            {task.title}
                        </span>

                        {/* Task Due Date */}
                        <span className="shrink-0 text-xs text-slate-500">
                            {formatDate(task.dueDate)}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

// defines the information a stage action button needs
interface StageActionButtonProps {
    label: string;
    icon: LucideIcon;
    onClick: () => void;
    disabled?: boolean;

    // shows a red hover color for actions that delete something
    danger?: boolean;
}

// defines a small icon button used on the stage cards
function StageActionButton({
    label,
    icon: Icon,
    onClick,
    disabled = false,
    danger = false,
}: StageActionButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            title={label}
            className={`rounded-lg p-1.5 text-slate-500 transition disabled:cursor-not-allowed disabled:opacity-30 ${
                danger
                    ? "enabled:hover:bg-red-500/10 enabled:hover:text-red-400"
                    : "enabled:hover:bg-white/5 enabled:hover:text-white"
            }`}
        >
            <Icon size={15} />
        </button>
    );
}

// defines the information this component receives from App.tsx
// (the project, its stages, and its tasks come from the project page instead)
interface ProjectPipelineProps {
    onAddStage: (projectId: string, details: StageDetails) => void;
    onUpdateStage: (stageId: string, details: StageDetails) => void;
    onMoveStage: (stageId: string, direction: -1 | 1) => void;
    onDeleteStage: (stageId: string) => void;
}

// defines the ProjectPipeline component
function ProjectPipeline({
    onAddStage,
    onUpdateStage,
    onMoveStage,
    onDeleteStage,
}: ProjectPipelineProps) {
    // reads the project, its stages (in pipeline order), and its tasks from the project page
    const { project, stages, tasks } = useOutletContext<ProjectOutletContext>();

    // tracks whether the stage modal is currently visible
    const [showStageModal, setShowStageModal] = useState(false);

    // stores the stage currently being edited (null when adding a stage)
    const [editingStage, setEditingStage] = useState<Stage | null>(null);

    // stores the stage selected for deletion
    const [deletingStage, setDeletingStage] = useState<Stage | null>(null);

    // opens the stage modal to add a new stage
    function handleNewStage() {
        setEditingStage(null);
        setShowStageModal(true);
    }

    // opens the stage modal to edit the given stage
    function handleEditStage(stage: Stage) {
        setEditingStage(stage);
        setShowStageModal(true);
    }

    // closes the stage modal and clears the editing selection
    function closeStageModal() {
        setShowStageModal(false);
        setEditingStage(null);
    }

    // adds the new stage, or updates the stage being edited
    function handleSaveStage(details: StageDetails) {
        if (editingStage) {
            onUpdateStage(editingStage.id, details);
        } else {
            onAddStage(project.id, details);
        }

        closeStageModal();
    }

    // deletes the stage selected for deletion and closes the dialog
    function handleConfirmDeleteStage() {
        if (!deletingStage) return;

        onDeleteStage(deletingStage.id);
        setDeletingStage(null);
    }

    // describes what will happen to the tasks of the stage selected for deletion
    const deletingStageTaskCount = deletingStage
        ? getStageTasks(tasks, deletingStage.id).length
        : 0;

    const deleteStageDetails =
        deletingStageTaskCount === 0
            ? "This stage has no tasks."
            : `Its ${deletingStageTaskCount} ${deletingStageTaskCount === 1 ? "task" : "tasks"} will move to Unassigned.`;

    // works out everything the page needs to know about each stage, once
    const stageSummaries = stages.map((stage) => {
        const stageTasks = sortUnfinishedFirst(getStageTasks(tasks, stage.id));

        return {
            stage,
            tasks: stageTasks,
            status: getStageStatus(stageTasks),
            completed: countTasksByStatus(stageTasks, "Completed"),
            progress: getCompletionPercentage(stageTasks),
        };
    });

    // counts the stages that are completed
    const completedStages = stageSummaries.filter(
        (summary) => summary.status === "Completed",
    ).length;

    // finds the tasks that are not in any of this project's stages
    const unassignedTasks = sortUnfinishedFirst(
        tasks.filter((task) => !stages.some((stage) => stage.id === task.stageId)),
    );

    // finds the IDs of the project's blocked tasks, using of its tasks
    // (a task's dependencies can be in other stages than its own)
    const blockedTaskIds = new Set(
        tasks.filter((task) => isTaskBlocked(task, tasks)).map((task) => task.id),
    );

    return (
        // container for the pipeline tab
        <div className="space-y-9">
            {/* PIPELINE OVERVIEW: The Stages as a Connected Pipeline */}
            <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                {/* Section Heading */}
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-semibold">Production Pipeline</h3>

                        <p className="mt-1 text-sm text-slate-500">
                            The stages this project moves through, in order.
                        </p>
                    </div>

                    {/* Stage Count */}
                    {stages.length > 0 && (
                        <span className="text-sm text-slate-400">
                            {completedStages} of {stages.length} stages complete
                        </span>
                    )}
                </div>

                {/* Pipeline Stages */}
                {stages.length > 0 ? (
                    <ol className="flex overflow-x-auto pb-2">
                        {stageSummaries.map(({ stage, status, progress }, index) => (
                            <li
                                key={stage.id}
                                className="relative flex min-w-24 flex-1 flex-col items-center text-center"
                            >
                                {/* Connecting Line: joins this stage to the one before it */}
                                {/* fades from the previous stage's color to this stage's color */}
                                {index > 0 && (
                                    <div
                                        className={`absolute right-[calc(50%+1.25rem)] top-5 h-0.5 w-[calc(100%-2.5rem)] bg-linear-to-r ${
                                            lineStartStyles[stageSummaries[index - 1].status]
                                        } ${lineEndStyles[status]}`}
                                    />
                                )}

                                {/* Stage Circle: a check mark when completed, otherwise its number */}
                                <div
                                    className={`relative flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-semibold ${nodeStyles[status]}`}
                                >
                                    {status === "Completed" ? <Check size={18} /> : index + 1}
                                </div>

                                {/* Stage Name and Progress */}
                                <p className="mt-3 px-1 text-xs font-medium text-slate-200">
                                    {stage.name}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">{progress}%</p>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-sm text-slate-500">
                        This project doesn't have any stages yet. Use Add Stage below to build its pipeline.
                    </p>
                )}
            </section>

            {/* STAGE CARDS: Each Stage's Progress and Tasks */}
            <section>
                {/* Section Heading and Add Stage Button */}
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-semibold">Stages</h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Each stage's tasks, with unfinished work listed first.
                        </p>
                    </div>

                    {/* Add Stage Button */}
                    <button
                        type="button"
                        onClick={handleNewStage}
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
                    >
                        <Plus size={16} />
                        Add Stage
                    </button>
                </div>

                {/* Stage Card Grid */}
                <div className="grid grid-cols-3 items-start gap-5">
                    {/* generates one card for each stage */}
                    {stageSummaries.map(({ stage, tasks: stageTasks, status, completed, progress }, index) => (
                        <article
                            key={stage.id}
                            className="rounded-2xl border border-white/10 bg-[#191A25] p-5"
                        >
                            {/* Stage Number and Actions */}
                            <div className="mb-1 flex items-center justify-between gap-3">
                                <p className="text-xs text-violet-400">Stage {index + 1}</p>

                                {/* Stage Actions */}
                                <div className="flex items-center">
                                    <StageActionButton
                                        label="Move stage earlier"
                                        icon={ChevronLeft}
                                        onClick={() => onMoveStage(stage.id, -1)}
                                        disabled={index === 0}
                                    />

                                    <StageActionButton
                                        label="Move stage later"
                                        icon={ChevronRight}
                                        onClick={() => onMoveStage(stage.id, 1)}
                                        disabled={index === stages.length - 1}
                                    />

                                    <StageActionButton
                                        label="Edit stage"
                                        icon={Pencil}
                                        onClick={() => handleEditStage(stage)}
                                    />

                                    <StageActionButton
                                        label="Delete stage"
                                        icon={Trash2}
                                        onClick={() => setDeletingStage(stage)}
                                        danger
                                    />
                                </div>
                            </div>

                            {/* Stage Name and Status */}
                            <div className="mb-3 flex items-start justify-between gap-3">
                                <h4 className="min-w-0 truncate font-semibold text-white">
                                    {stage.name}
                                </h4>

                                <StatusBadge status={status} className="shrink-0" />
                            </div>

                            {/* Stage Description (only shown when the stage has one) */}
                            {stage.description && (
                                <p className="mb-4 text-xs text-slate-400">{stage.description}</p>
                            )}

                            {/* Stage Progress */}
                            <div className="mb-4">
                                <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                                    <span>
                                        {completed} of {stageTasks.length} tasks complete
                                    </span>

                                    <span>{progress}%</span>
                                </div>

                                {/* Progress Bar */}
                                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                                    <div
                                        className="h-full rounded-full bg-violet-500 transition-all"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>

                            {/* Stage Tasks */}
                            <div className="border-t border-white/5 pt-3">
                                <StageTaskList
                                    tasks={stageTasks}
                                    projectId={project.id}
                                    blockedTaskIds={blockedTaskIds}
                                />
                            </div>
                        </article>
                    ))}

                    {/* Unassigned Card: only shown when some tasks are not in a stage */}
                    {unassignedTasks.length > 0 && (
                        <article className="rounded-2xl border border-dashed border-white/15 p-5">
                            {/* Unassigned Heading */}
                            <div className="mb-3">
                                <p className="text-xs text-slate-500">Not in a stage</p>

                                <h4 className="mt-1 font-semibold text-white">Unassigned</h4>
                            </div>

                            <p className="mb-4 text-xs text-slate-400">
                                Edit a task to place it in one of this project's stages.
                            </p>

                            {/* Unassigned Tasks */}
                            <div className="border-t border-white/5 pt-3">
                                <StageTaskList
                                    tasks={unassignedTasks}
                                    projectId={project.id}
                                    blockedTaskIds={blockedTaskIds}
                                />
                            </div>
                        </article>
                    )}
                </div>
            </section>

            {/* displays the stage modal when adding or editing a stage */}
            {showStageModal && (
                <StageModal
                    onClose={closeStageModal}
                    onSave={handleSaveStage}
                    initialStage={editingStage}
                />
            )}

            {/* Delete Stage Confirmation Dialog */}
            {deletingStage && (
                <ConfirmDialog
                    title="Delete Stage?"
                    itemName={deletingStage.name}
                    details={deleteStageDetails}
                    confirmLabel="Delete Stage"
                    onConfirm={handleConfirmDeleteStage}
                    onCancel={() => setDeletingStage(null)}
                />
            )}
        </div>
    );
}

// makes the ProjectPipeline component available to other files
export default ProjectPipeline;