/*
    tasks.ts

    Purpose:
    The API routes that save tasks.

    Responsibilities:
    - Create a task together with its dependencies.
    - Update a task, replacing its dependencies.
    - Change a task's status.
    - Delete a task (the database removes its links and comments).
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the database connection pool, the transaction helper, and the connection type
import { pool, withTransaction } from "../db.ts";
import type { PoolClient } from "pg";

// imports the data types shared with the front end
import type { Task, TaskStatus } from "../../../src/data/projects.ts";

// groups the task routes; index.ts places them under /api/tasks
export const taskRoutes = Router();

// saves the tasks a task waits on, one row per dependency
async function insertDependencies(client: PoolClient, taskId: string, dependsOn: string[]) {
    for (const dependsOnId of dependsOn) {
        await client.query(
            "INSERT INTO task_dependencies (task_id, depends_on_id) VALUES ($1, $2)",
            [taskId, dependsOnId],
        );
    }
}

// POST /api/tasks: creates a task and its dependencies, in one transaction
taskRoutes.post("/", async (request, response) => {
    const task: Task = request.body;

    await withTransaction(async (client) => {
        await client.query(
            `INSERT INTO tasks (id, project_id, stage_id, title, description, priority, status,
                                start_date, due_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
                task.id,
                task.projectId,
                task.stageId,
                task.title,
                task.description,
                task.priority,
                task.status,
                task.startDate,
                task.dueDate,
            ],
        );

        await insertDependencies(client, task.id, task.dependsOn);
    });

    response.sendStatus(201);
});

// PUT /api/tasks/:id: replaces a task's details and dependencies, in one transaction
taskRoutes.put("/:id", async (request, response) => {
    const task: Task = request.body;
    const taskId = request.params.id;

    // becomes false if no task has this ID
    const found = await withTransaction(async (client) => {
        const result = await client.query(
            `UPDATE tasks
             SET stage_id = $2, title = $3, description = $4, priority = $5, status = $6,
                 start_date = $7, due_date = $8
             WHERE id = $1`,
            [
                taskId,
                task.stageId,
                task.title,
                task.description,
                task.priority,
                task.status,
                task.startDate,
                task.dueDate,
            ],
        );

        if (result.rowCount === 0) return false;

        // replaces the old dependencies with the new list
        await client.query("DELETE FROM task_dependencies WHERE task_id = $1", [taskId]);
        await insertDependencies(client, taskId, task.dependsOn);

        return true;
    });

    if (!found) {
        response.status(404).json({ error: "Task not found." });
        return;
    }

    response.sendStatus(204);
});

// PATCH /api/tasks/:id: changes only a task's status (used by the Board tab)
taskRoutes.patch("/:id", async (request, response) => {
    const { status }: { status: TaskStatus } = request.body;

    const result = await pool.query("UPDATE tasks SET status = $2 WHERE id = $1", [
        request.params.id,
        status,
    ]);

    if (result.rowCount === 0) {
        response.status(404).json({ error: "Task not found." });
        return;
    }

    response.sendStatus(204);
});

// DELETE /api/tasks/:id: deletes a task; ON DELETE CASCADE removes its dependencies,
// asset links, and comments
taskRoutes.delete("/:id", async (request, response) => {
    const result = await pool.query("DELETE FROM tasks WHERE id = $1", [request.params.id]);

    if (result.rowCount === 0) {
        response.status(404).json({ error: "Task not found." });
        return;
    }

    response.sendStatus(204);
});