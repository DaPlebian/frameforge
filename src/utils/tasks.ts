/*
    tasks.ts

    Purpose:
    Provides helper functions for calculating task information.

    Responsibilities:
    - Count tasks with a particular status.
    - Calculate completion percentages.
    - Find the name of the project a task belongs to.
*/

// imports the Project and Task types
import type { Project, Task, TaskStatus } from "../data/projects";

// counts how many tasks have the given status
export function countTasksByStatus(tasks: Task[], status: TaskStatus): number {
    return tasks.filter((task) => task.status === status).length;
}

// calculates the percentage of tasks that are completed (0 when there are no tasks)
export function getCompletionPercentage(tasks: Task[]): number {
    if (tasks.length === 0) return 0;

    return Math.round((countTasksByStatus(tasks, "Completed") / tasks.length) * 100);
}

// finds the name of the project a task belongs to
export function getTaskProjectName(task: Task, projects: Project[]): string {
    return projects.find((project) => project.id === task.projectId)?.name ?? "Unknown Project";
}
