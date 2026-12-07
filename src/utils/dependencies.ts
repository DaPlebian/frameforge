/*
    dependencies.ts

    Purpose:
    Provides helper functions for working with task dependencies.

    Responsibilities:
    - Find the tasks a task depends on, and the tasks that depend on it.
    - Find which of a task's dependencies are still unfinished.
    - Check whether a task is blocked.

    Note:
    A task only stores the IDs of the tasks it depends on ('dependsOn').
    The tasks the depend on it are always found by searching, so the two can never disagree.
*/

// imports the Task type
import type { Task } from "../data/projects";

// finds the tasks a task depends on (the ones that must be completed before it)
export function getDependencies(task: Task, tasks: Task[]): Task[] {
    return tasks.filter((item) => task.dependsOn.includes(item.id));
}

// finds the tasks that depend on a task (the ones waiting for it to be completed)
export function getDependents(task: Task, tasks: Task[]): Task[] {
    return tasks.filter((item) => item.dependsOn.includes(task.id));
}

// finds the dependencies of a task that are not completed yet
export function getBlockingTasks(task: Task, tasks: Task[]): Task[] {
    return getDependencies(task, tasks).filter((item) => item.status !== "Completed");
}

// checks whether a task is still waiting on any unfinished tasks
export function isTaskBlocked(task: Task, tasks: Task[]): boolean {
    return getBlockingTasks(task, tasks).length > 0;
}