/*
    tasks.ts

    Purpose:
    The API routes that save tasks.

    Responsibilities:
    - Create a task together with its dependencies.
    - Update a task, replacing its dependencies.
    - Change a task's status.
    - Make sure a task is only assigned to a member of its project.
    - Delete a task (the database removes its links and comments).
    - Record every change in the activity history.
    - Check the user's role on the project before every change.
*/

// imports the tool for grouping related routes
import { Router } from "express";

// imports the transaction helper and the connection type
import { withTransaction } from "../db.ts";
import type { PoolClient } from "pg";

// imports the function that records activity entries
import { recordActivity } from "../activity.ts";

// imports the functions that check the user's role before a change
import { getProjectRole, requireItemRole, requireProjectRole } from "../permissions.ts";

// imports the error that sends a chosen status and message
import { HttpError } from "../errors.ts";

// imports the data type shared with the front end
import type { TaskStatus } from "../../../src/data/projects.ts";

// imports the functions that check the data the app sends
import { readTask, readTaskStatus } from "../validation.ts";

// imports the check that refuses changes made from an out-of-date copy
import { checkRevision } from "../revisions.ts";

// imports the helpers that create notifications
import { notify } from "../notifications.ts";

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

// makes sure a task's assignee belongs to the task's project (null means nobody is assigned)
async function checkAssignee(client: PoolClient, projectId: string, assigneeId: string | null) {
    if (assigneeId === null) return;

    const role = await getProjectRole(client, projectId, assigneeId);

    if (role === null) {
        throw new HttpError(400, "A task can only be assigned to a member of its project.");
    }
}

// POST /api/tasks: creates a task and its dependencies, and sends back the activity entry
taskRoutes.post("/", async (request, response) => {
    const task = readTask(request.body);

    const activity = await withTransaction(async (client) => {
        await requireProjectRole(client, task.projectId, response.locals.user, "contributor");
        await checkAssignee(client, task.projectId, task.assigneeId);

        await client.query(
            `INSERT INTO tasks (id, project_id, stage_id, assignee_id, title, description,
                                priority, status, start_date, due_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
                task.id,
                task.projectId,
                task.stageId,
                task.assigneeId,
                task.title,
                task.description,
                task.priority,
                task.status,
                task.startDate,
                task.dueDate,
            ],
        );

        await insertDependencies(client, task.id, task.dependsOn);

        // tells the assignee about their new task
        await notify(client, task.assigneeId, response.locals.user, {
            projectId: task.projectId,
            kind: "assigned",
            targetType: "task",
            targetId: task.id,
            message: `${response.locals.user.name} assigned you "${task.title}".`,
        });

        return recordActivity(
            client,
            response.locals.user,
            task.projectId,
            "created task",
            task.title,
        );
    });

    response.status(201).json(activity);
});

// PUT /api/tasks/:id: replaces a task's details and dependencies, and sends back the activity entry
taskRoutes.put("/:id", async (request, response) => {
    const task = readTask(request.body);
    const taskId = request.params.id;

    // becomes null if no task has this ID
    const activity = await withTransaction(async (client) => {
        await requireItemRole(client, "tasks", taskId, response.locals.user, "contributor");
        await checkRevision(client, "tasks", taskId, task.revision);

        // reads the task as it was, to tell a status change apart from any other edit
        const before = await client.query<{
            projectId: string;
            status: TaskStatus;
            assigneeId: string | null;
        }>(
            `SELECT project_id AS "projectId", status, assignee_id AS "assigneeId"
             FROM tasks WHERE id = $1`,
            [taskId],
        );

        const oldTask = before.rows[0];
        if (!oldTask) return null;

        await checkAssignee(client, oldTask.projectId, task.assigneeId);

        await client.query(
            `UPDATE tasks
             SET stage_id = $2, assignee_id = $3, title = $4, description = $5, priority = $6,
                 status = $7, start_date = $8, due_date = $9, revision = revision + 1
             WHERE id = $1`,
            [
                taskId,
                task.stageId,
                task.assigneeId,
                task.title,
                task.description,
                task.priority,
                task.status,
                task.startDate,
                task.dueDate,
            ],
        );

        // replaces the old dependencies with the new list
        await client.query("DELETE FROM task_dependencies WHERE task_id = $1", [taskId]);
        await insertDependencies(client, taskId, task.dependsOn);

        // tells the assignee: about a new assignment, or about a change to their task
        const user = response.locals.user;
        const isNewAssignee = task.assigneeId !== oldTask.assigneeId;
        const isMove = task.status !== oldTask.status;

        await notify(client, task.assigneeId, user, {
            projectId: oldTask.projectId,
            kind: isNewAssignee ? "assigned" : "task_updated",
            targetType: "task",
            targetId: taskId,
            message: isNewAssignee
                ? `${user.name} assigned you "${task.title}".`
                : isMove
                  ? `${user.name} moved "${task.title}" to ${task.status}.`
                  : `${user.name} updated "${task.title}".`,
        });

        // records a status change as a move, and any other change as an update
        if (task.status !== oldTask.status) {
            return recordActivity(
                client,
                response.locals.user,
                oldTask.projectId,
                "moved",
                task.title,
                `to ${task.status}`,
            );
        }

        return recordActivity(
            client,
            response.locals.user,
            oldTask.projectId,
            "updated task",
            task.title,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Task not found." });
        return;
    }

    response.json(activity);
});

// PATCH /api/tasks/:id: changes only a task's status (used by the Board tab)
// (the revision isn't checked: dropping a card always means "this status now")
taskRoutes.patch("/:id", async (request, response) => {
    const status = readTaskStatus(request.body);

    const activity = await withTransaction(async (client) => {
        await requireItemRole(
            client,
            "tasks",
            request.params.id,
            response.locals.user,
            "contributor",
        );

        const result = await client.query<{
            projectId: string;
            title: string;
            assigneeId: string | null;
        }>(
            `UPDATE tasks SET status = $2, revision = revision + 1 WHERE id = $1
             RETURNING project_id AS "projectId", title, assignee_id AS "assigneeId"`,
            [request.params.id, status],
        );

        const moved = result.rows[0];
        if (!moved) return null;

        // tells the assignee their task was moved
        await notify(client, moved.assigneeId, response.locals.user, {
            projectId: moved.projectId,
            kind: "task_updated",
            targetType: "task",
            targetId: request.params.id,
            message: `${response.locals.user.name} moved "${moved.title}" to ${status}.`,
        });

        return recordActivity(
            client,
            response.locals.user,
            moved.projectId,
            "moved",
            moved.title,
            `to ${status}`,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Task not found." });
        return;
    }

    response.json(activity);
});

// DELETE /api/tasks/:id: deletes a task, and sends back the activity entry
// ON DELETE CASCADE removes its dependencies, asset links, and comments
taskRoutes.delete("/:id", async (request, response) => {
    const activity = await withTransaction(async (client) => {
        await requireItemRole(
            client,
            "tasks",
            request.params.id,
            response.locals.user,
            "contributor",
        );

        const result = await client.query<{ projectId: string; title: string }>(
            `DELETE FROM tasks WHERE id = $1
             RETURNING project_id AS "projectId", title`,
            [request.params.id],
        );

        const deleted = result.rows[0];
        if (!deleted) return null;

        return recordActivity(
            client,
            response.locals.user,
            deleted.projectId,
            "deleted task",
            deleted.title,
        );
    });

    if (!activity) {
        response.status(404).json({ error: "Task not found." });
        return;
    }

    response.json(activity);
});