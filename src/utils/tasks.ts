/*
    tasks.ts

    Purpose:
    Provides helper functions for calculating task information.

    Responsibilities:
    - Count tasks with a particular status.
    - Calculate completion percentages.
    - Find the name of the project a task belongs to.
    - Find the name of the stage a task belongs to.
    - Sort tasks so unfinished work comes first.
*/

// imports the Project, Stage, Task, and TaskStatus types
import type { Project, Stage, Task, TaskStatus } from "../data/projects";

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

// finds the name of the stage a task belongs to ("No Stage" when it has none)
export function getTaskStageName(task: Task, stages: Stage[]): string {
    return stages.find((stage) => stage.id === task.stageId)?.name ?? "No Stage";
}

// sorts tasks so unfinished ones come first, then by due date (earliest first)
export function sortUnfinishedFirst(tasks: Task[]): Task[] {
    return [...tasks].sort((taskA, taskB) => {
        const taskADone = taskA.status === "Completed";
        const taskBDone = taskB.status === "Completed";

        // when only one of the two is completed, the completed one goes last
        if (taskADone !== taskBDone) {
            return taskADone ? 1 : -1;
        }

        // otherwise, the earlier due date goes first
        return taskA.dueDate.localeCompare(taskB.dueDate);
    });
}