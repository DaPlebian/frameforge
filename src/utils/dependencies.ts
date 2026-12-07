/*
    dependencies.ts

    Purpose:
    Provides helper functions for working with task dependencies.

    Responsibilities:
    - Find the tasks a task depends on, and the tasks that depend on it.
    - Find which of a task's dependencies are still unfinished.
    - Check whether a task is blocked.
    - Find every task that waits on a task, directly or through other tasks (to prevent loops).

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

// checks whether a task is blocked: not completed yet, and still waiting on unfinished tasks
export function isTaskBlocked(task: Task, tasks: Task[]): boolean {
    return task.status !== "Completed" && getBlockingTasks(task, tasks).length > 0;
}

// finds every task that waits on a task, directly or through other tasks
// e.g. if B depends on this task and A depends on B, both A and B are returned
export function getAllDependents(task: Task, tasks: Task[]): Task[] {
    // the IDs of the waiting tasks found so far
    const found = new Set<string>();

    // the IDs whose own waiting tasks still need to be looked for, starting with this task
    let toCheck = [task.id];

    // keeps looking one step further until no new waiting tasks turn up
    while (toCheck.length > 0) {
        // finds the tasks, not already found, that wait directly on any task being checked
        const next = tasks.filter(
            (item) => !found.has(item.id) && item.dependsOn.some((id) => toCheck.includes(id)),
        );

        // records them, then looks for the tasks waiting on them
        next.forEach((item) => found.add(item.id));
        toCheck = next.map((item) => item.id);
    }

    return tasks.filter((item) => found.has(item.id));
}