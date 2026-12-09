/*
    api.ts

    Purpose:
    Talks to the FrameForge server.

    Responsibilities:
    - Load all of FrameForge's data from the server.
    - Save changes to projects, stages, and tasks.
    - Turn a failed request into an error the app can show.
*/

// imports the type describing all of FrameForge's data
import type { FrameForgeData, Project, Stage, Task, TaskStatus } from "./projects";

// describes where loading the data is up to
export type LoadStatus = "loading" | "ready" | "error";

// asks the server for all of FrameForge's data
export async function fetchData(): Promise<FrameForgeData> {
    // sends the request; Vite passes anything starting with /api on to the server
    const response = await fetch("/api/data");

    // fetch only fails by itself when the server can't be reached at all,
    // so an error reply (like 500) has to be checked for here
    if (!response.ok) {
        throw new Error(`The server replied with status ${response.status}.`);
    }

    // reads the reply's JSON text back into objects
    return response.json();
}

// sends a change to the server, and throws an error if the server couldn't save it
async function sendChange(
    method: "POST" | "PUT" | "PATCH" | "DELETE",
    url: string,
    body?: unknown,
): Promise<void> {
    const response = await fetch(url, {
        method,

        // tells the server the body is JSON (only when there is a body)
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },

        // turns the data into JSON text, the only form a request can carry it in
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
        throw new Error(`The server replied with status ${response.status}.`);
    }
}

// saves a new project together with its template stages
export function createProject(project: Project, stages: Stage[]) {
    return sendChange("POST", "/api/projects", { project, stages });
}

// saves a project's edited details
export function updateProject(project: Project) {
    return sendChange("PUT", `/api/projects/${project.id}`, project);
}

// deletes a project and everything in it
export function deleteProject(projectId: string) {
    return sendChange("DELETE", `/api/projects/${projectId}`);
}

// saves a new stage
export function createStage(stage: Stage) {
    return sendChange("POST", "/api/stages", stage);
}

// saves a stage's edited name and description
export function updateStage(stage: Stage) {
    return sendChange("PUT", `/api/stages/${stage.id}`, stage);
}

// saves new pipeline positions for reordered stages
export function saveStagePositions(positions: Pick<Stage, "id" | "order">[]) {
    return sendChange("PATCH", "/api/stages/positions", { positions });
}

// deletes a stage (its tasks and assets move to Unassigned)
export function deleteStage(stageId: string) {
    return sendChange("DELETE", `/api/stages/${stageId}`);
}

// saves a new task
export function createTask(task: Task) {
    return sendChange("POST", "/api/tasks", task);
}

// saves a task's edited details and dependencies
export function updateTask(task: Task) {
    return sendChange("PUT", `/api/tasks/${task.id}`, task);
}

// saves a task's new status
export function updateTaskStatus(taskId: string, status: TaskStatus) {
    return sendChange("PATCH", `/api/tasks/${taskId}`, { status });
}

// deletes a task (its dependencies, asset links, and comments go with it)
export function deleteTask(taskId: string) {
    return sendChange("DELETE", `/api/tasks/${taskId}`);
}