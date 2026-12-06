/*
    ProjectBoard.tsx

    Purpose:
    Displays the Board tab of a project's page: a Kanban board of the project's tasks.

    Responsibilities:
    - Display one column for each task status, in workflow order.
    - Display each task as a card showing its stage, priority, and due date.
    - Highlight tasks that are overdue.
    - Let the user change a task's status by dragging its card to another column.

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
    PointerSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragStartEvent,
} from "@dnd-kit/core";

// imports icons from the Lucide React library
import { CalendarDays } from "lucide-react";

// imports the shared priority badge
import { PriorityBadge } from "../components/Badges";

// imports the date helper functions
import { formatDate, getTodayISO } from "../utils/dates";

// imports the task helper functions
import { getTaskStageName, sortUnfinishedFirst } from "../utils/tasks";

// imports the list of task statuses and the Stage, Task, and TaskStatus types
import { TASK_STATUSES, type Stage, type Task, type TaskStatus } from "../data/projects";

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

// defines the information the card content receives
interface TaskCardContentProps {
    task: Task;
    stages: Stage[];
}

// defines what a task card shows, shared by the real card and the floating card while dragging
function TaskCardContent({ task, stages }: TaskCardContentProps) {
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
}

// defines a single task card on the board, which can be dragged to another column
function BoardCard({ task, stages, projectId }: BoardCardProps) {
    // makes the card draggable, using the task's ID to identify it
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });

    return (
        <Link
            ref={setNodeRef}
            {...attributes}
            {...listeners}
            to={`/projects/${projectId}/tasks/${task.id}`}
            // stops the browser's own link dragging, so dnd-kit can handle the drag instead
            draggable={false}
            className={`group block cursor-grab touch-none rounded-xl border border-white/10 bg-[#191A25] p-4 transition hover:border-violet-500/40 ${
                isDragging ? "opacity-40" : ""
            }`}
        >
            <TaskCardContent task={task} stages={stages} />
        </Link>
    );
}

// defines the information a board column receives
interface BoardColumnProps {
    status: TaskStatus;
    tasks: Task[];
    stages: Stage[];
    projectId: string;
}

// defines a single status column on the board
function BoardColumn({ status, tasks, stages, projectId }: BoardColumnProps) {
    // makes the column a drop area, using its status to identify it
    const { setNodeRef } = useDroppable({ id: status });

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
                className="min-h-40 flex-1 space-y-3 rounded-2xl border border-white/5 bg-white/[0.02] p-3"
            >
                {/* generates one card for each task in this column */}
                {tasks.map((task) => (
                    <BoardCard key={task.id} task={task} stages={stages} projectId={projectId} />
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
    const { project, stages, tasks } = useOutletContext<ProjectOutletContext>();

    // stores the ID of the task currently being dragged (null when nothing is being dragged)
    const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

    // finds the task being dragged, for the floating card
    const activeTask = tasks.find((task) => task.id === activeTaskId);

    // starts a drag only after the pointer moves 5 pixels, so a normal click still opens the task
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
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

        // only saves a change when the card actually moved to a different column
        const task = tasks.find((item) => item.id === taskId);
        if (task && task.status !== newStatus) {
            onChangeTaskStatus(taskId, newStatus);
        }
    }

    // groups the tasks into one column for each status, earliest due date first
    const columns = TASK_STATUSES.map((status) => ({
        status,
        tasks: sortUnfinishedFirst(tasks.filter((task) => task.status === status)),
    }));

    return (
        // container for the board tab
        <section>
            {/* Section Heading */}
            <div className="mb-5">
                <h3 className="text-xl font-semibold">Task Board</h3>

                <p className="mt-1 text-sm text-slate-500">
                    This project's tasks, grouped by status.
                </p>
            </div>

            {/* Drag-and-Drop Area: tracks cards being dragged between the columns */}
            <DndContext
                sensors={sensors}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveTaskId(null)}
            >
                {/* Board Columns */}
                <div className="grid grid-cols-5 items-stretch gap-4">
                    {columns.map((column) => (
                        <BoardColumn
                            key={column.status}
                            status={column.status}
                            tasks={column.tasks}
                            stages={stages}
                            projectId={project.id}
                        />
                    ))}
                </div>

                {/* Floating Card: follows the pointer while a card is being dragged */}
                <DragOverlay>
                    {activeTask && (
                        <div className="rotate-2 cursor-grabbing rounded-xl border border-violet-500/60 bg-[#191A25] p-4 shadow-2xl shadow-black/50">
                            <TaskCardContent task={activeTask} stages={stages} />
                        </div>
                    )}
                </DragOverlay>
            </DndContext>
        </section>
    );
}

// makes the ProjectBoard component available to other files
export default ProjectBoard;