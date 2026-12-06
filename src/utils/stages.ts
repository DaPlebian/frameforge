/*
    stages.ts

    Purpose:
    Provides helper functions for working with production stages.

    Responsibilities:
    - Find a project's stages in pipeline order.
*/

// imports the Stage type
import type { Stage } from "../data/projects";

// finds the stages that belong to a project, sorted into pipeline order
export function getProjectStages(stages: Stage[], projectId: string): Stage[] {
    return stages
        .filter((stage) => stage.projectId === projectId)
        .sort((stageA, stageB) => stageA.order - stageB.order);
}