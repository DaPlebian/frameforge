/*
    analytics.ts

    Purpose:
    Prepares a project's data for the charts on its Analytics tab.

    Responsibilities:
    - Count a project's tasks in each status.
    - Calculate how complete each production stage is.
    - Count a project's assets in each status.
    - Count each member's unfinished tasks, to show who has the most work.

    Note:
    Every chart row is worked out from data FrameForge already stores,
    so nothing new is saved.
*/

// imports the lists of statuses, in workflow order
import { ASSET_STATUSES, TASK_STATUSES } from "../data/projects";

// imports the Asset, ProjectMember, Stage, and Task types
import type { Asset, ProjectMember, Stage, Task } from "../data/projects";

// imports the task helper functions
import { countTasksByStatus, getCompletionPercentage } from "./tasks";

// imports the helper that finds a stage's tasks
import { getStageTasks } from "./stages";

// describes one bar on a chart: its label, its length, and the text shown when hovering over it
export interface ChartRow {
    label: string;
    value: number;
    tooltip: string;
}

// writes a count with its word, adding an "s" unless there is exactly one (e.g. "1 task", "3 tasks")
function countLabel(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// counts the tasks in each status, in workflow order
export function getTaskStatusRows(tasks: Task[]): ChartRow[] {
    return TASK_STATUSES.map((status) => {
        const count = countTasksByStatus(tasks, status);

        return { label: status, value: count, tooltip: countLabel(count, "task") };
    });
}

// describes how complete a group of tasks is, as a percentage
function getProgressRow(label: string, tasks: Task[]): ChartRow {
    const completed = countTasksByStatus(tasks, "Completed");

    return {
        label,
        value: getCompletionPercentage(tasks),
        tooltip:
            tasks.length === 0
                ? "No tasks yet"
                : `${completed} of ${countLabel(tasks.length, "task")} completed`,
    };
}

// calculates how complete each stage is, in pipeline order
// tasks without a stage get their own "Unassigned" row at the end, when there are any
export function getStageProgressRows(stages: Stage[], tasks: Task[]): ChartRow[] {
    const stageRows = stages.map((stage) =>
        getProgressRow(stage.name, getStageTasks(tasks, stage.id)),
    );

    const unassignedTasks = tasks.filter((task) => task.stageId === null);

    return unassignedTasks.length > 0
        ? [...stageRows, getProgressRow("Unassigned", unassignedTasks)]
        : stageRows;
}

// counts the assets in each status, in workflow order
export function getAssetStatusRows(assets: Asset[]): ChartRow[] {
    return ASSET_STATUSES.map((status) => {
        const count = assets.filter((asset) => asset.status === status).length;

        return { label: status, value: count, tooltip: countLabel(count, "asset") };
    });
}

// describes how much unfinished work a group of tasks holds
function getWorkloadRow(label: string, tasks: Task[]): ChartRow {
    const completed = countTasksByStatus(tasks, "Completed");
    const unfinished = tasks.length - completed;

    return {
        label,
        value: unfinished,
        tooltip: `${countLabel(unfinished, "unfinished task")}, ${completed} completed`,
    };
}

// counts each member's unfinished tasks, with members sorted by name
// tasks nobody is assigned to get their own "Unassigned" row at the end, when there are any
export function getWorkloadRows(members: ProjectMember[], tasks: Task[]): ChartRow[] {
    const memberRows = [...members]
        .sort((memberA, memberB) => memberA.name.localeCompare(memberB.name))
        .map((member) =>
            getWorkloadRow(
                member.name,
                tasks.filter((task) => task.assigneeId === member.userId),
            ),
        );

    const unassignedTasks = tasks.filter((task) => task.assigneeId === null);

    return unassignedTasks.length > 0
        ? [...memberRows, getWorkloadRow("Unassigned", unassignedTasks)]
        : memberRows;
}