/*
    stages.ts

    Purpose:
    Provides helper functions for working with production stages.

    Responsibilities:
    - Find a project's stages in pipeline order.
    - Find the tasks that belong to a stage.
    - Work out a stage's status from its tasks.
*/

// imports the Stage and Task types
import type { Stage, Task } from "../data/projects";

// defines the possible stage statuses
// a stage's status is never saved: it is always worked out from its tasks
export type StageStatus = "Not Started" | "In Progress" | "Completed";

// finds the stages that belong to a project, sorted into pipeline order
export function getProjectStages(stages: Stage[], projectId: string): Stage[] {
    return stages
        .filter((stage) => stage.projectId === projectId)
        .sort((stageA, stageB) => stageA.order - stageB.order);
}

// finds the tasks that belong to a stage
export function getStageTasks(tasks: Task[], stageId: string): Task[] {
    return tasks.filter((task) => task.stageId === stageId);
}

// works out a stage's status from its tasks:
// - Completed: the stage has tasks, and every one of them is completed
// - Not Started: the stage has no tasks, or none of its tasks have been started
// - In Progress: anything in between
export function getStageStatus(stageTasks: Task[]): StageStatus {
    if (stageTasks.length > 0 && stageTasks.every((task) => task.status === "Completed")) {
        return "Completed";
    }

    if (stageTasks.every((task) => task.status === "Not Started")) {
        return "Not Started";
    }

    return "In Progress";
}