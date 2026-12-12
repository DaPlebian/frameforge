/*
    ProjectBoard.tsx

    Purpose:
    Displays the Board tab of a project's page: a Kanban board of the project's tasks.

    Responsibilities:
    - Display one column for each task status, in workflow order.
    - Display each task as a card showing its stage, priority, and due date.
    - Highlight tasks that are overdue.
    - Let the user change a task's status by dragging its card to another column.
    - Support dragging with the keyboard and describe each drag to screen readers.
    - Let the user show only the tasks in one stage.
    - Mark blocked tasks, and ask before moving one out of Not Started.

    How It Works:
    - The columns come from TASK_STATUSES, so a new status would get its own column automatically.
    - Dragging a card into another column changes the task's status.
    - While dragging, a floating copy of the card follows the pointer.
*/

// imports React's useState hook
import { useState } from "react";

// imports the router tools for links and reading the information shared by the project page
import { Link, useOutletContext } from "react-router";

// imports the drag-and-drop tools from dnd-kit
import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
    type DragStartEvent,
    type KeyboardCoordinateGetter,
    type ScreenReaderInstructions,
    type UniqueIdentifier,
} from "@dnd-kit/core";

// imports icons from the Lucide React library
import { CalendarDays } from "lucide-react";

// imports the shared priority and blocked badges
import { BlockedBadge, PriorityBadge } from "../components/Badges";

// imports the warning dialog shown before moving a blocked task
import WarningDialog from "../components/WarningDialog";

// imports the dependency helper functions
import { getBlockingTasks, isTaskBlocked } from "../utils/dependencies";

// imports the date helper functions
import { formatDate, getTodayISO } from "../utils/dates";

// imports the task helper functions
import { getTaskStageName, sortUnfinishedFirst } from "../utils/tasks";

// imports the list of task statuses, the role comparison helper, and the Stage, Task, and TaskStatus types
import { hasRole, TASK_STATUSES, type Stage, type Task, type TaskStatus } from "../data/projects";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// maps every task status to the color of the dot beside its column heading
// the colors match the status badges
const columnDotStyles: Record<TaskStatus, string> = {
    "Not Started": "bg-slate-400",
    "In Progress": "bg-blue-400",
    "Under Review": "bg-violet-400",
    "Revision Required": "bg-orange-400",
    Completed: "bg-green-400",
};

// moves a card picked up with the keyboard one whole column left or right
// (dnd-kit's default moves it 25 pixels per key press, which takes many presses per column)
const boardKeyboardCoordinates: KeyboardCoordinateGetter = (
    event,
    { currentCoordinates, context },
) => {
    // only the Left and Right arrow keys move a card between columns
    if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return undefined;

    // 'collisionRect' is the card's current position and size on the page
    const { collisionRect, droppableRects } = context;
    if (!collisionRect) return undefined;

    // one column is the card's width, plus the column padding on both sides (2 × 12px)
    // and the gap between columns (16px)
    const step = collisionRect.width + 40;
    const distance = event.code === "ArrowRight" ? step : -step;

    // stays put when the move would take the card past the first or last column
    const newLeft = collisionRect.left + distance;
    const landsInColumn = [...droppableRects.values()].some(
        (rect) => newLeft >= rect.left && newLeft <= rect.right,
    );
    if (!landsInColumn) return undefined;

    // moves the card sideways by one column
    return { ...currentCoordinates, x: currentCoordinates.x + distance };
};

// defines the information the card content receives
interface TaskCardContentProps {
    task: Task;
    stages: Stage[];

    // whether the task is waiting on unfinished tasks
    blocked: boolean;
}

// defines what a task card shows, shared by the real card and the floating card while dragging
function TaskCardContent({ task, stages, blocked }: TaskCardContentProps) {
    // checks whether the task is past its due date and not yet completed
    const overdue = task.dueDate < getTodayISO() && task.status !== "Completed";

    return (
        <>
            {/* Task Title (at most 2 lines) */}
            <p className="line-clamp-2 text-sm font-medium text-slate-200 transition group-hover:text-violet-300">
                {task.title}
            </p>

            {/* Task Stage */}
            <p className="mt-1 truncate text-xs text-slate-500">{getTaskStageName(task, stages)}</p>

            {/* Blocked Label: only shown while the task waits on unfinished tasks */}
            {blocked && (
                <div className="mt-2">
                    <BlockedBadge />
                </div>
            )}

            {/* Task Priority and Due Date */}
            <div className="mt-3 flex items-center justify-between gap-2">
                <PriorityBadge priority={task.priority} />

                <span
                    className={`flex items-center gap-1 text-xs ${
                        overdue ? "text-red-400" : "text-slate-500"
                    }`}
                >
                    <CalendarDays size={13} />
                    {formatDate(task.dueDate)}
                </span>
            </div>
        </>
    );
}

// defines the information a board card receives
interface BoardCardProps {
    task: Task;
    stages: Stage[];
    projectId: string;
    blocked: boolean;

    // false for Viewers, who can open the card but not drag it
    canMove: boolean;
}

// defines a single task card on the board, which can be dragged to another column
function BoardCard({ task, stages, projectId, blocked, canMove }: BoardCardProps) {
    // makes the card draggable, using the task's ID to identify it ('disabled' turns dragging off)
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: task.id,
        disabled: !canMove,
    });

    return (
        <Link
            ref={setNodeRef}
            // adds the drag handlers and screen-reader details only for users who can drag
            {...(canMove ? attributes : {})}
            {...(canMove ? listeners : {})}
            to={`/projects/${projectId}/tasks/${task.id}`}
            // stops the browser's own link dragging, so dnd-kit can handle the drag instead
            draggable={false}
            className={`group block ${canMove ? "cursor-grab touch-manipulation" : ""} rounded-xl border border-white/10 bg-[#191A25] p-4 outline-none transition hover:border-violet-500/40 focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/30 ${
                isDragging ? "opacity-40" : ""
            }`}
        >
            <TaskCardContent task={task} stages={stages} blocked={blocked} />
        </Link>
    );
}

// defines the information a board column receives
interface BoardColumnProps {
    status: TaskStatus;
    tasks: Task[];
    stages: Stage[];
    projectId: string;

    // the IDs of the project's blocked tasks
    blockedTaskIds: Set<string>;

    // whether the user can drag cards (Contributor or higher)
    canMove: boolean;
}

// defines a single status column on the board
function BoardColumn({
    status,
    tasks,
    stages,
    projectId,
    blockedTaskIds,
    canMove,
}: BoardColumnProps) {
    // makes the column a drop area, using its status to identify it
    // 'isOver' is true while a dragged card is above this column
    const { setNodeRef, isOver } = useDroppable({ id: status });

    return (
        <div className="flex flex-col">
            {/* Column Heading */}
            <div className="mb-3 flex items-center gap-2 px-1">
                <span className={`h-2 w-2 rounded-full ${columnDotStyles[status]}`} />

                <h4 className="text-sm font-medium text-slate-300">{status}</h4>

                {/* Task Count */}
                <span className="ml-auto rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400">
                    {tasks.length}
                </span>
            </div>

            {/* Column Body: the area cards can be dropped into */}
             <div
                ref={setNodeRef}
                className={`min-h-40 flex-1 space-y-3 rounded-2xl border p-3 transition ${
                    isOver ? "border-violet-500/50 bg-violet-500/5" : "border-white/5 bg-white/[0.02]"
                }`}
            >
                {/* generates one card for each task in this column */}
                {tasks.map((task) => (
                    <BoardCard
                        key={task.id}
                        task={task}
                        stages={stages}
                        projectId={projectId}
                        blocked={blockedTaskIds.has(task.id)}
                        canMove={canMove}
                    />
                ))}

                {/* displays a placeholder when the column is empty */}
                {tasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-slate-600">
                        No tasks
                    </div>
                )}
            </div>
        </div>
    );
}

// defines the information this component receives from App.tsx
// (the project, its stages, and its tasks come from the project page instead)
interface ProjectBoardProps {
    onChangeTaskStatus: (taskId: string, status: TaskStatus) => void;
}

// defines the ProjectBoard component
function ProjectBoard({ onChangeTaskStatus }: ProjectBoardProps) {
    // reads the project, its stages, and its tasks from the project page
    const { project, stages, tasks, role } = useOutletContext<ProjectOutletContext>();

    // only Contributors and higher can drag cards to change a task's status
    const canMove = hasRole(role, "contributor");

    // stores the ID of the task currently being dragged (null when nothing is being dragged)
    const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

    // finds the task being dragged, for the floating card
    const activeTask = tasks.find((task) => task.id === activeTaskId);

    // finds the IDs of the project's blocked tasks, using all of its tasks (not just the filtered ones)
    const blockedTaskIds = new Set(
        tasks.filter((task) => isTaskBlocked(task, tasks)).map((task) => task.id),
    );

    // stores a move waiting for the user to confirm it (null when nothing is waiting)
    const [pendingMove, setPendingMove] = useState<{ task: Task; status: TaskStatus } | null>(
        null,
    );

    // checks whether a move should be confirmed first:
    // a blocked task shouldn't leave Not Started until the tasks it depends on are finished
    function needsBlockedWarning(task: Task, newStatus: TaskStatus): boolean {
        return blockedTaskIds.has(task.id) && newStatus !== "Not Started";
    }

    // the mouse sensor starts a drag only after moving 5 pixels, so a click still opens the task
    // the touch sensor starts a drag only after holding a card for a quarter of a second,
    // so swiping across the cards still scrolls the page on a phone
    // the keyboard sensor lets a focused card be picked up with Space and moved with the arrow keys
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
        useSensor(KeyboardSensor, {
            // only Space picks a card up, so Enter can still open the task
            // Space or Enter drops it, and Escape cancels
            keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
            coordinateGetter: boardKeyboardCoordinates,
        }),
    );

    // remembers which task was picked up
    function handleDragStart(event: DragStartEvent) {
        setActiveTaskId(String(event.active.id));
    }

    // changes the task's status when its card is dropped in a different column
    function handleDragEnd(event: DragEndEvent) {
        setActiveTaskId(null);

        // 'over' is null when the card was dropped outside every column
        const { active, over } = event;
        if (!over) return;

        // the card's ID is its task's ID, and the column's ID is its status
        const taskId = String(active.id);
        const newStatus = over.id as TaskStatus;

        // stops when the card didn't actually move to a different column
        const task = tasks.find((item) => item.id === taskId);
        if (!task || task.status === newStatus) return;

        // asks first before moving a blocked task forward
        if (needsBlockedWarning(task, newStatus)) {
            setPendingMove({ task, status: newStatus });
            return;
        }

        onChangeTaskStatus(taskId, newStatus);
    }

    // moves the waiting task after the user confirms, then closes the dialog
    function handleConfirmMove() {
        if (!pendingMove) return;

        onChangeTaskStatus(pendingMove.task.id, pendingMove.status);
        setPendingMove(null);
    }

    // stores the chosen stage filter: "all", "none" (tasks without a stage), or a stage's ID
    const [stageFilter, setStageFilter] = useState("all");

    // keeps only the tasks that match the stage filter
    const visibleTasks = tasks.filter((task) => {
        if (stageFilter === "all") return true;
        if (stageFilter === "none") return task.stageId === null;
        return task.stageId === stageFilter;
    });

    // groups the visible tasks into one column for each status, earliest due date first
    const columns = TASK_STATUSES.map((status) => ({
        status,
        tasks: sortUnfinishedFirst(visibleTasks.filter((task) => task.status === status)),
    }));

    // finds a task's title from its ID, for the screen-reader messages
    function getTaskTitle(taskId: UniqueIdentifier): string {
        return tasks.find((task) => task.id === taskId)?.title ?? "Task";
    }

    // the messages screen readers announce during each part of a drag
    // (the column IDs are their statuses, so 'over.id' is the column's name)
    const announcements: Announcements = {
        onDragStart: ({ active }) => `Picked up ${getTaskTitle(active.id)}.`,

        onDragOver: ({ active, over }) =>
            over
                ? `${getTaskTitle(active.id)} is over the ${over.id} column.`
                : `${getTaskTitle(active.id)} is not over a column.`,

        onDragEnd: ({ active, over }) => {
            if (!over) {
                return `${getTaskTitle(active.id)} was dropped outside the board. Its status did not change.`;
            }

            // a blocked task waits for the user to confirm the move
            const task = tasks.find((item) => item.id === active.id);
            const newStatus = over.id as TaskStatus;

            if (task && task.status !== newStatus && needsBlockedWarning(task, newStatus)) {
                return `${task.title} is blocked by unfinished tasks. Confirm whether to move it to ${newStatus}.`;
            }

            return `${getTaskTitle(active.id)} was moved to ${over.id}.`;
        },

        onDragCancel: ({ active }) =>
            `Moving ${getTaskTitle(active.id)} was cancelled. Its status did not change.`,
    };

    // the instructions screen readers give when a card is focused
    const screenReaderInstructions: ScreenReaderInstructions = {
        draggable:
            "Press Enter to open this task. To change its status, press Space to pick it up, use the Left and Right arrow keys to choose a column, then press Space to drop it, or Escape to cancel.",
    };

    return (
        // container for the board tab
        <section>
            {/* Section Heading and Stage Filter */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h3 className="text-xl font-semibold">Task Board</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        This project's tasks, grouped by status.
                        {canMove && " Drag a card to change its status."}
                    </p>
                </div>

                {/* Stage Filter */}
                <select
                    value={stageFilter}
                    onChange={(event) => setStageFilter(event.target.value)}
                    aria-label="Filter tasks by stage"
                    className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                >
                    <option value="all">All stages</option>

                    {stages.map((stage, index) => (
                        <option key={stage.id} value={stage.id}>
                            {index + 1}. {stage.name}
                        </option>
                    ))}

                    <option value="none">No stage</option>
                </select>
            </div>

            {/* Drag-and-Drop Area: tracks cards being dragged between the columns */}
            <DndContext
                sensors={sensors}
                accessibility={{ announcements, screenReaderInstructions }}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveTaskId(null)}
            >
                {/* Board Columns */}
                {/* scrolls sideways when the five columns don't fit */}
                <div className="grid grid-cols-[repeat(5,minmax(170px,1fr))] items-stretch gap-4 overflow-x-auto pb-2">
                    {columns.map((column) => (
                        <BoardColumn
                            key={column.status}
                            status={column.status}
                            tasks={column.tasks}
                            stages={stages}
                            projectId={project.id}
                            blockedTaskIds={blockedTaskIds}
                            canMove={canMove}
                        />
                    ))}
                </div>

                {/* Floating Card: follows the pointer while a card is being dragged */}
                <DragOverlay>
                    {activeTask && (
                        <div className="rotate-2 cursor-grabbing rounded-xl border border-violet-500/60 bg-[#191A25] p-4 shadow-2xl shadow-black/50">
                            <TaskCardContent
                                task={activeTask}
                                stages={stages}
                                blocked={blockedTaskIds.has(activeTask.id)}
                            />
                        </div>
                    )}
                </DragOverlay>
            </DndContext>

            {/* Blocked Task Warning: asks before a blocked task leaves Not Started */}
            {pendingMove && (
                <WarningDialog
                    title="Start a Blocked Task?"
                    message={`"${pendingMove.task.title}" is waiting on ${getBlockingTasks(pendingMove.task, tasks)
                        .map((item) => item.title)
                        .join(", ")}. Move it to ${pendingMove.status} anyway?`}
                    confirmLabel="Move Anyway"
                    onConfirm={handleConfirmMove}
                    onCancel={() => setPendingMove(null)}
                />
            )}
        </section>
    );
}

// makes the ProjectBoard component available to other files
export default ProjectBoard;